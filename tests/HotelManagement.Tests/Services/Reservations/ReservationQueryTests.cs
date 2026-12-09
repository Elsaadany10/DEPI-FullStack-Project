using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Reservations;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Reservations;
using HotelManagement.Tests.TestHelpers;

namespace HotelManagement.Tests.Services.Reservations;

public class ReservationQueryTests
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

    private static async Task SeedBaseAsync(AppDbContext db)
    {
        db.Users.AddRange(
            TestData.CreateUser(id: 1, fullName: "Mona Adel", email: "mona@example.com", role: UserRole.Guest),
            TestData.CreateUser(id: 2, fullName: "Karim Fathy", email: "karim@example.com", role: UserRole.Guest),
            TestData.CreateUser(id: 3, fullName: "Sara Youssef", email: "sara@nileview.example", role: UserRole.Receptionist));
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, name: "Double Room", pricePerNight: 1200m));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "103", roomTypeId: 1),
            TestData.CreateRoom(id: 2, roomNumber: "104", roomTypeId: 1));
        await db.SaveChangesAsync();
    }

    private static Reservation BuildReservation(
        int id,
        string code,
        int guestId,
        int roomId,
        DateOnly checkIn,
        DateOnly checkOut,
        ReservationStatus status,
        DateTime createdAt)
    {
        return new Reservation
        {
            Id = id,
            ReservationCode = code,
            GuestUserId = guestId,
            RoomId = roomId,
            CheckInDate = checkIn,
            CheckOutDate = checkOut,
            NumberOfGuests = 2,
            NightlyRate = 1200m,
            TotalPrice = (checkOut.DayNumber - checkIn.DayNumber) * 1200m,
            Status = status,
            CreatedAt = createdAt
        };
    }

    // TC-RQ-01*
    [Fact]
    public async Task GetMyAsync_TwoGuestsInDb_ReturnsOnlyCallerReservations()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedBaseAsync(db);
        db.Reservations.AddRange(
            BuildReservation(1, "HTL-AAA234", 1, 1, Today.AddDays(1), Today.AddDays(3), ReservationStatus.Confirmed, Today.ToDateTime(new TimeOnly(9, 0))),
            BuildReservation(2, "HTL-BBB234", 2, 2, Today.AddDays(2), Today.AddDays(4), ReservationStatus.Confirmed, Today.ToDateTime(new TimeOnly(10, 0))));
        await db.SaveChangesAsync();

        // Act
        var result = await service.GetMyAsync(Guest1.Id);

        // Assert
        var item = Assert.Single(result);
        Assert.Equal("HTL-AAA234", item.ReservationCode);
    }

    [Fact]
    public async Task GetMyAsync_ReservationWithNotes_ReturnsNotesInDto()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedBaseAsync(db);
        var res = BuildReservation(1, "HTL-NOT123", 1, 1, Today.AddDays(1), Today.AddDays(3), ReservationStatus.Confirmed, Today.ToDateTime(new TimeOnly(9, 0)));
        res.Notes = "High floor and extra pillows";
        db.Reservations.Add(res);
        await db.SaveChangesAsync();

        // Act
        var result = await service.GetMyAsync(Guest1.Id);

        // Assert
        var item = Assert.Single(result);
        Assert.Equal("High floor and extra pillows", item.Notes);
    }

    // TC-RQ-02
    [Fact]
    public async Task GetMyAsync_MultipleReservations_ReturnsNewestFirst()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedBaseAsync(db);
        db.Reservations.AddRange(
            BuildReservation(1, "HTL-OLD234", 1, 1, Today.AddDays(1), Today.AddDays(2), ReservationStatus.Confirmed, Today.ToDateTime(new TimeOnly(8, 0))),
            BuildReservation(2, "HTL-NEW234", 1, 2, Today.AddDays(3), Today.AddDays(4), ReservationStatus.Confirmed, Today.ToDateTime(new TimeOnly(12, 0))));
        await db.SaveChangesAsync();

        // Act
        var result = await service.GetMyAsync(Guest1.Id);

        // Assert
        Assert.Equal(2, result.Count);
        Assert.Equal("HTL-NEW234", result[0].ReservationCode);
        Assert.Equal("HTL-OLD234", result[1].ReservationCode);
    }

    // TC-RQ-03*
    [Fact]
    public async Task GetMyAsync_NoReservations_ReturnsEmptyList()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedBaseAsync(db);

        // Act
        var result = await service.GetMyAsync(Guest1.Id);

        // Assert
        Assert.Empty(result);
    }

    // TC-RQ-04*
    [Fact]
    public async Task GetByIdAsync_OwnReservation_ReturnsDtoWithRoomGuestTotals()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedBaseAsync(db);
        db.Reservations.Add(BuildReservation(1, "HTL-OWN234", 1, 1, Today.AddDays(1), Today.AddDays(4), ReservationStatus.Confirmed, Today.ToDateTime(TimeOnly.MinValue)));
        db.Payments.Add(new Payment { Id = 1, ReservationId = 1, Amount = 1000m, Method = PaymentMethod.Cash, PaidAt = Today.ToDateTime(TimeOnly.MinValue), RecordedByUserId = 3 });
        await db.SaveChangesAsync();

        // Act
        var result = await service.GetByIdAsync(1, Guest1);

        // Assert
        Assert.Equal("103", result.Room.RoomNumber);
        Assert.Equal("Mona Adel", result.Guest.FullName);
        Assert.Equal(1000m, result.TotalPaid);
        Assert.Equal(2600m, result.Balance);
    }

    // TC-RQ-05*
    [Fact]
    public async Task GetByIdAsync_AnotherGuestReservation_ThrowsForbiddenException()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedBaseAsync(db);
        db.Reservations.Add(BuildReservation(1, "HTL-OWN234", 1, 1, Today.AddDays(1), Today.AddDays(3), ReservationStatus.Confirmed, Today.ToDateTime(TimeOnly.MinValue)));
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ForbiddenException>(() => service.GetByIdAsync(1, Guest2));
    }

    // TC-RQ-06*
    [Fact]
    public async Task GetByIdAsync_StaffCallerForAnyReservation_ReturnsReservation()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedBaseAsync(db);
        db.Reservations.Add(BuildReservation(1, "HTL-OWN234", 1, 1, Today.AddDays(1), Today.AddDays(3), ReservationStatus.Confirmed, Today.ToDateTime(TimeOnly.MinValue)));
        await db.SaveChangesAsync();

        // Act
        var result = await service.GetByIdAsync(1, StaffCaller);

        // Assert
        Assert.Equal("HTL-OWN234", result.ReservationCode);
    }

    // TC-RQ-07*
    [Fact]
    public async Task GetByIdAsync_UnknownId_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.GetByIdAsync(999, StaffCaller));
    }

    // TC-RQ-08*
    [Fact]
    public async Task ListAllAsync_FilterByStatus_ReturnsOnlyMatchingStatus()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedBaseAsync(db);
        db.Reservations.AddRange(
            BuildReservation(1, "HTL-CNF234", 1, 1, Today.AddDays(1), Today.AddDays(2), ReservationStatus.Confirmed, Today.ToDateTime(TimeOnly.MinValue)),
            BuildReservation(2, "HTL-CHK234", 2, 2, Today, Today.AddDays(2), ReservationStatus.CheckedIn, Today.ToDateTime(TimeOnly.MinValue)));
        await db.SaveChangesAsync();

        // Act
        var result = await service.ListAllAsync(new ReservationFilter { Status = ReservationStatus.CheckedIn });

        // Assert
        var item = Assert.Single(result);
        Assert.Equal("HTL-CHK234", item.ReservationCode);
    }

    // TC-RQ-09*
    [Fact]
    public async Task ListAllAsync_FilterByCheckInRange_ReturnsOnlyInRange()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedBaseAsync(db);
        db.Reservations.AddRange(
            BuildReservation(1, "HTL-IN2345", 1, 1, Today.AddDays(5), Today.AddDays(7), ReservationStatus.Confirmed, Today.ToDateTime(TimeOnly.MinValue)),
            BuildReservation(2, "HTL-OUT234", 2, 2, Today.AddDays(15), Today.AddDays(17), ReservationStatus.Confirmed, Today.ToDateTime(TimeOnly.MinValue)));
        await db.SaveChangesAsync();

        // Act
        var result = await service.ListAllAsync(new ReservationFilter
        {
            CheckInFrom = Today.AddDays(1),
            CheckInTo = Today.AddDays(10)
        });

        // Assert
        var item = Assert.Single(result);
        Assert.Equal("HTL-IN2345", item.ReservationCode);
    }

    // TC-RQ-10*
    [Fact]
    public async Task ListAllAsync_SearchByCode_ReturnsMatch()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedBaseAsync(db);
        db.Reservations.AddRange(
            BuildReservation(1, "HTL-7K3Q9X", 1, 1, Today.AddDays(1), Today.AddDays(2), ReservationStatus.Confirmed, Today.ToDateTime(TimeOnly.MinValue)),
            BuildReservation(2, "HTL-9Z8Y7W", 2, 2, Today.AddDays(1), Today.AddDays(2), ReservationStatus.Confirmed, Today.ToDateTime(TimeOnly.MinValue)));
        await db.SaveChangesAsync();

        // Act
        var result = await service.ListAllAsync(new ReservationFilter { Search = "7k3q9x" });

        // Assert
        Assert.Equal("HTL-7K3Q9X", Assert.Single(result).ReservationCode);
    }

    // TC-RQ-11*
    [Theory]
    [InlineData("mona")]
    [InlineData("karim@example.com")]
    public async Task ListAllAsync_SearchByGuestNameOrEmail_ReturnsMatch(string searchTerm)
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedBaseAsync(db);
        db.Reservations.AddRange(
            BuildReservation(1, "HTL-AAA234", 1, 1, Today.AddDays(1), Today.AddDays(2), ReservationStatus.Confirmed, Today.ToDateTime(TimeOnly.MinValue)),
            BuildReservation(2, "HTL-BBB234", 2, 2, Today.AddDays(1), Today.AddDays(2), ReservationStatus.Confirmed, Today.ToDateTime(TimeOnly.MinValue)));
        await db.SaveChangesAsync();

        // Act
        var result = await service.ListAllAsync(new ReservationFilter { Search = searchTerm });

        // Assert
        Assert.Single(result);
    }

    // TC-RQ-12*
    [Fact]
    public async Task GetByIdAsync_WithTwoPayments_BalanceEqualsTotalMinusPayments()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedBaseAsync(db);
        db.Reservations.Add(BuildReservation(1, "HTL-PAY234", 1, 1, Today.AddDays(1), Today.AddDays(4), ReservationStatus.Confirmed, Today.ToDateTime(TimeOnly.MinValue))); // 3600
        db.Payments.AddRange(
            new Payment { Id = 1, ReservationId = 1, Amount = 1000m, Method = PaymentMethod.Cash, PaidAt = Today.ToDateTime(TimeOnly.MinValue), RecordedByUserId = 3 },
            new Payment { Id = 2, ReservationId = 1, Amount = 600m, Method = PaymentMethod.Card, PaidAt = Today.ToDateTime(TimeOnly.MinValue), RecordedByUserId = 3 });
        await db.SaveChangesAsync();

        // Act
        var result = await service.GetByIdAsync(1, Guest1);

        // Assert
        Assert.Equal(3600m, result.TotalPrice);
        Assert.Equal(1600m, result.TotalPaid);
        Assert.Equal(2000m, result.Balance);
    }

    // TC-RQ-13
    [Fact]
    public async Task ListAllAsync_CheckInToBeforeCheckInFrom_ThrowsValidationException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.ListAllAsync(new ReservationFilter
        {
            CheckInFrom = Today.AddDays(10),
            CheckInTo = Today.AddDays(5)
        }));
    }
}
