using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Reservations;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Reservations;
using HotelManagement.Tests.TestHelpers;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Tests.Services.Reservations;

public class ReservationCancelTests
{
    private static readonly DateOnly Today = new(2026, 11, 23);
    private static readonly CurrentUser Guest1 = new(1, "mona@example.com", Roles.Guest);
    private static readonly CurrentUser Guest2 = new(2, "karim@example.com", Roles.Guest);
    private static readonly CurrentUser StaffCaller = new(3, "sara@nileview.example", Roles.Receptionist);

    private static (ReservationService Service, AppDbContext Db) CreateSut()
    {
        var db = TestDb.CreateInMemoryContext();
        var clock = new FakeClock(today: Today);
        return (new ReservationService(db, clock), db);
    }

    private static async Task SeedReservationAsync(
        AppDbContext db,
        int guestId = 1,
        DateOnly? checkInDate = null,
        ReservationStatus status = ReservationStatus.Confirmed,
        decimal? paymentAmount = null)
    {
        var checkIn = checkInDate ?? Today.AddDays(2);
        db.Users.AddRange(
            TestData.CreateUser(id: 1, fullName: "Mona Adel", email: "mona@example.com", role: UserRole.Guest),
            TestData.CreateUser(id: 2, fullName: "Karim Fathy", email: "karim@example.com", role: UserRole.Guest),
            TestData.CreateUser(id: 3, fullName: "Sara Youssef", email: "sara@nileview.example", role: UserRole.Receptionist));
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, name: "Double Room", pricePerNight: 1200m));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "103", roomTypeId: 1));
        db.Reservations.Add(new Reservation
        {
            Id = 1,
            ReservationCode = "HTL-CAN234",
            GuestUserId = guestId,
            RoomId = 1,
            CheckInDate = checkIn,
            CheckOutDate = checkIn.AddDays(2),
            NumberOfGuests = 2,
            NightlyRate = 1200m,
            TotalPrice = 2400m,
            Status = status,
            CreatedAt = Today.AddDays(-2).ToDateTime(TimeOnly.MinValue)
        });

        if (paymentAmount.HasValue)
        {
            db.Payments.Add(new Payment
            {
                Id = 1,
                ReservationId = 1,
                Amount = paymentAmount.Value,
                Method = PaymentMethod.Cash,
                PaidAt = Today.AddDays(-1).ToDateTime(TimeOnly.MinValue),
                RecordedByUserId = 3
            });
        }

        await db.SaveChangesAsync();
    }

    // TC-RX-01*
    [Fact]
    public async Task CancelAsync_GuestCancelsOwnConfirmedBeforeCheckIn_SetsCancelled()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, guestId: 1, checkInDate: Today.AddDays(1), status: ReservationStatus.Confirmed);

        // Act
        var result = await service.CancelAsync(1, Guest1);

        // Assert
        Assert.Equal(ReservationStatus.Cancelled, result.Status);
    }

    // TC-RX-02*
    [Fact]
    public async Task CancelAsync_GuestCancelsConfirmedOnCheckInDate_SetsCancelledAndFreesRoom()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, guestId: 1, checkInDate: Today, status: ReservationStatus.Confirmed);

        // Act
        var result = await service.CancelAsync(1, Guest1);
        var rebooked = await service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today,
            CheckOutDate = Today.AddDays(2),
            NumberOfGuests = 2
        }, Guest2);

        // Assert
        Assert.Equal(ReservationStatus.Cancelled, result.Status);
        Assert.Equal("103", rebooked.Room.RoomNumber);
    }

    [Fact]
    public async Task CancelAsync_GuestCancelsAfterCheckInDatePassed_ThrowsValidationException()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, guestId: 1, checkInDate: Today.AddDays(-1), status: ReservationStatus.Confirmed);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CancelAsync(1, Guest1));
    }

    // TC-RX-03*
    [Fact]
    public async Task CancelAsync_GuestCancelsAnotherGuestReservation_ThrowsForbiddenException()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, guestId: 1, checkInDate: Today.AddDays(2), status: ReservationStatus.Confirmed);

        // Act & Assert
        await Assert.ThrowsAsync<ForbiddenException>(() => service.CancelAsync(1, Guest2));
    }

    // TC-RX-04*
    [Fact]
    public async Task CancelAsync_GuestCancelsCheckedInReservation_ThrowsValidationException()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, guestId: 1, checkInDate: Today.AddDays(2), status: ReservationStatus.CheckedIn);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CancelAsync(1, Guest1));
    }

    // TC-RX-05*
    [Fact]
    public async Task CancelAsync_AlreadyCancelledReservation_ThrowsValidationException()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, guestId: 1, checkInDate: Today.AddDays(2), status: ReservationStatus.Cancelled);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CancelAsync(1, StaffCaller));
    }

    // TC-RX-06*
    [Fact]
    public async Task CancelAsync_StaffCancelsAnyConfirmedReservation_SetsCancelled()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, guestId: 1, checkInDate: Today.AddDays(2), status: ReservationStatus.Confirmed);

        // Act
        var result = await service.CancelAsync(1, StaffCaller);

        // Assert
        Assert.Equal(ReservationStatus.Cancelled, result.Status);
    }

    // TC-RX-07*
    [Fact]
    public async Task CancelAsync_StaffCancelsConfirmedOnCheckInDate_SetsCancelled()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, guestId: 1, checkInDate: Today, status: ReservationStatus.Confirmed);

        // Act
        var result = await service.CancelAsync(1, StaffCaller);

        // Assert
        Assert.Equal(ReservationStatus.Cancelled, result.Status);
    }

    // TC-RX-08*
    [Theory]
    [InlineData(ReservationStatus.CheckedIn)]
    [InlineData(ReservationStatus.CheckedOut)]
    public async Task CancelAsync_StaffCancelsCheckedInOrCheckedOut_ThrowsValidationException(ReservationStatus status)
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, guestId: 1, checkInDate: Today, status: status);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CancelAsync(1, StaffCaller));
    }

    // TC-RX-09*
    [Fact]
    public async Task CancelAsync_UnknownId_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.CancelAsync(999, StaffCaller));
    }

    // TC-RX-10*
    [Fact]
    public async Task CancelAsync_AfterCancel_SameRoomCanBeBookedForSameDates()
    {
        // Arrange
        var (service, db) = CreateSut();
        var checkIn = Today.AddDays(2);
        await SeedReservationAsync(db, guestId: 1, checkInDate: checkIn, status: ReservationStatus.Confirmed);

        // Act
        await service.CancelAsync(1, Guest1);
        var rebooked = await service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = checkIn,
            CheckOutDate = checkIn.AddDays(2),
            NumberOfGuests = 2
        }, Guest2);

        // Assert
        Assert.Equal("103", rebooked.Room.RoomNumber);
        Assert.Equal(ReservationStatus.Confirmed, rebooked.Status);
    }

    // TC-RX-11*
    [Fact]
    public async Task CancelAsync_WithExistingPayment_KeepsPaymentsInDatabase()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, guestId: 1, checkInDate: Today.AddDays(2), status: ReservationStatus.Confirmed, paymentAmount: 500m);

        // Act
        var result = await service.CancelAsync(1, Guest1);

        // Assert
        Assert.Equal(ReservationStatus.Cancelled, result.Status);
        var payment = await db.Payments.SingleAsync();
        Assert.Equal(500m, payment.Amount);
    }
}
