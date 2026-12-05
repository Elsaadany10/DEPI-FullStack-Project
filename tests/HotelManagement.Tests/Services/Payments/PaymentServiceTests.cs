using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Payments;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Payments;
using HotelManagement.Tests.TestHelpers;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Tests.Services.Payments;

public class PaymentServiceTests
{
    private static readonly CurrentUser StaffCaller = new(2, "sara@nileview.example", Roles.Receptionist);

    private static (PaymentService Service, AppDbContext Db, FakeClock Clock) CreateSut()
    {
        var db = TestDb.CreateInMemoryContext();
        var clock = new FakeClock();
        var service = new PaymentService(db, clock);
        return (service, db, clock);
    }

    private static async Task<Reservation> SeedReservationAsync(
        AppDbContext db,
        ReservationStatus status = ReservationStatus.CheckedIn,
        decimal totalPrice = 3600m)
    {
        db.Users.Add(TestData.CreateUser(id: 2, fullName: "Sara Youssef", email: "sara@nileview.example", role: UserRole.Receptionist));
        var reservation = new Reservation
        {
            Id = 15,
            ReservationCode = "HTL-7K3Q9X",
            GuestUserId = 7,
            RoomId = 5,
            CheckInDate = new DateOnly(2026, 11, 20),
            CheckOutDate = new DateOnly(2026, 11, 23),
            NumberOfGuests = 2,
            NightlyRate = 1200m,
            TotalPrice = totalPrice,
            Status = status,
            CreatedAt = new DateTime(2026, 11, 15, 10, 0, 0)
        };
        db.Reservations.Add(reservation);
        await db.SaveChangesAsync();
        return reservation;
    }

    // TC-PAY-01*
    [Fact]
    public async Task AddAsync_ValidPartialPayment_SavesPaymentWithStaffIdAndReducesBalance()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedReservationAsync(db, ReservationStatus.CheckedIn, totalPrice: 3600m);

        // Act
        var payment = await service.AddAsync(15, new CreatePaymentRequest
        {
            Amount = 1000m,
            Method = "Cash",
            Notes = "Deposit"
        }, StaffCaller);

        var list = await service.GetByReservationAsync(15);

        // Assert
        Assert.Equal(2, payment.RecordedBy.Id);
        Assert.Equal("Sara Youssef", payment.RecordedBy.FullName);
        Assert.Equal(1000m, list.TotalPaid);
        Assert.Equal(2600m, list.Balance);
    }

    // TC-PAY-02*
    [Fact]
    public async Task AddAsync_PaymentEqualToBalance_SucceedsWithZeroBalance()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedReservationAsync(db, ReservationStatus.CheckedIn, totalPrice: 2000m);

        // Act
        await service.AddAsync(15, new CreatePaymentRequest { Amount = 2000m, Method = "Card" }, StaffCaller);
        var list = await service.GetByReservationAsync(15);

        // Assert
        Assert.Equal(2000m, list.TotalPaid);
        Assert.Equal(0m, list.Balance);
    }

    // TC-PAY-03*
    [Fact]
    public async Task AddAsync_PaymentAboveBalance_ThrowsValidationException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedReservationAsync(db, ReservationStatus.CheckedIn, totalPrice: 1500m);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.AddAsync(15, new CreatePaymentRequest { Amount = 1600m, Method = "Cash" }, StaffCaller));
    }

    // TC-PAY-04*
    [Fact]
    public async Task AddAsync_AmountZero_ThrowsValidationException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedReservationAsync(db);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.AddAsync(15, new CreatePaymentRequest { Amount = 0m, Method = "Cash" }, StaffCaller));
    }

    // TC-PAY-05*
    [Fact]
    public async Task AddAsync_NegativeAmount_ThrowsValidationException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedReservationAsync(db);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.AddAsync(15, new CreatePaymentRequest { Amount = -50m, Method = "Cash" }, StaffCaller));
    }

    // TC-PAY-06*
    [Fact]
    public async Task AddAsync_AmountWithThreeDecimals_ThrowsValidationException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedReservationAsync(db);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.AddAsync(15, new CreatePaymentRequest { Amount = 100.123m, Method = "Cash" }, StaffCaller));
    }

    // TC-PAY-07*
    [Fact]
    public async Task AddAsync_CancelledReservation_ThrowsValidationException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedReservationAsync(db, ReservationStatus.Cancelled);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.AddAsync(15, new CreatePaymentRequest { Amount = 100m, Method = "Cash" }, StaffCaller));
    }

    // TC-PAY-08*
    [Fact]
    public async Task AddAsync_CheckedOutReservationWithBalance_Succeeds()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedReservationAsync(db, ReservationStatus.CheckedOut, totalPrice: 1000m);

        // Act
        var payment = await service.AddAsync(15, new CreatePaymentRequest { Amount = 1000m, Method = "Card" }, StaffCaller);

        // Assert
        Assert.Equal(1000m, payment.Amount);
        Assert.Equal(PaymentMethod.Card, payment.Method);
    }

    // TC-PAY-09*
    [Fact]
    public async Task AddAsync_UnknownReservation_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() =>
            service.AddAsync(999, new CreatePaymentRequest { Amount = 100m, Method = "Cash" }, StaffCaller));
    }

    // TC-PAY-10*
    [Fact]
    public async Task AddAsync_InvalidMethodText_ThrowsValidationException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedReservationAsync(db);

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() =>
            service.AddAsync(15, new CreatePaymentRequest { Amount = 100m, Method = "Crypto" }, StaffCaller));
        Assert.NotNull(ex.Errors);
        Assert.True(ex.Errors!.ContainsKey("method"));
    }

    // TC-PAY-11*
    [Fact]
    public async Task AddAsync_TwoPaymentsInARow_BalanceReflectsBoth()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedReservationAsync(db, ReservationStatus.CheckedIn, totalPrice: 3000m);

        // Act
        await service.AddAsync(15, new CreatePaymentRequest { Amount = 1000m, Method = "Cash" }, StaffCaller);
        await service.AddAsync(15, new CreatePaymentRequest { Amount = 1200m, Method = "Card" }, StaffCaller);
        var list = await service.GetByReservationAsync(15);

        // Assert
        Assert.Equal(2, list.Payments.Count);
        Assert.Equal(2200m, list.TotalPaid);
        Assert.Equal(800m, list.Balance);
    }

    // TC-PAY-12*
    [Fact]
    public async Task AddAsync_ConfirmedReservationDeposit_Succeeds()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedReservationAsync(db, ReservationStatus.Confirmed, totalPrice: 1600m);

        // Act
        var result = await service.AddAsync(15, new CreatePaymentRequest
        {
            Amount = 500m,
            Method = "Cash",
            Notes = "Advance deposit"
        }, StaffCaller);

        // Assert
        Assert.Equal(500m, result.Amount);
        Assert.Single(await db.Payments.ToListAsync());
    }

    // TC-PAY-13*
    [Fact]
    public async Task GetByReservationAsync_ExistingReservation_ReturnsPaymentsAndTotals()
    {
        // Arrange
        var (service, db, clock) = CreateSut();
        await SeedReservationAsync(db, ReservationStatus.CheckedIn, totalPrice: 3600m);
        db.Payments.Add(new Payment
        {
            Id = 3,
            ReservationId = 15,
            Amount = 1000m,
            Method = PaymentMethod.Cash,
            PaidAt = clock.Now,
            RecordedByUserId = 2
        });
        await db.SaveChangesAsync();

        // Act
        var result = await service.GetByReservationAsync(15);

        // Assert
        Assert.Equal(15, result.ReservationId);
        Assert.Equal(3600m, result.TotalPrice);
        Assert.Equal(1000m, result.TotalPaid);
        Assert.Equal(2600m, result.Balance);
        Assert.Single(result.Payments);
    }

    // TC-PAY-14*
    [Fact]
    public async Task GetByReservationAsync_UnknownReservation_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.GetByReservationAsync(999));
    }
}
