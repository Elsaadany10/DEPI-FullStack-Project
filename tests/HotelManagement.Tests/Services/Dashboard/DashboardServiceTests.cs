using HotelManagement.Api.Data;
using HotelManagement.Api.Data.Seed;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Services.Dashboard;
using HotelManagement.Tests.TestHelpers;
using Microsoft.AspNetCore.Identity;

namespace HotelManagement.Tests.Services.Dashboard;

public class DashboardServiceTests
{
    private static readonly DateOnly Today = new(2026, 11, 23);

    private static (DashboardService Service, AppDbContext Db, FakeClock Clock) CreateSut()
    {
        var db = TestDb.CreateInMemoryContext();
        var clock = new FakeClock(today: Today, now: Today.ToDateTime(new TimeOnly(14, 0)));
        return (new DashboardService(db, clock), db, clock);
    }

    private static Reservation BuildReservation(
        int id,
        int roomId,
        DateOnly checkIn,
        DateOnly checkOut,
        ReservationStatus status)
    {
        return new Reservation
        {
            Id = id,
            ReservationCode = $"HTL-TST{id:D3}",
            GuestUserId = 1,
            RoomId = roomId,
            CheckInDate = checkIn,
            CheckOutDate = checkOut,
            NumberOfGuests = 1,
            NightlyRate = 1000m,
            TotalPrice = 1000m,
            Status = status,
            CreatedAt = Today.ToDateTime(TimeOnly.MinValue)
        };
    }

    // TC-DASH-01*
    [Fact]
    public async Task GetSummaryAsync_ArrivalsToday_CountsOnlyConfirmedWithCheckInToday()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1),
            TestData.CreateRoom(id: 2, roomNumber: "102", roomTypeId: 1),
            TestData.CreateRoom(id: 3, roomNumber: "103", roomTypeId: 1));
        db.Reservations.AddRange(
            BuildReservation(1, 1, Today, Today.AddDays(2), ReservationStatus.Confirmed),
            BuildReservation(2, 2, Today, Today.AddDays(2), ReservationStatus.CheckedIn),
            BuildReservation(3, 3, Today.AddDays(1), Today.AddDays(3), ReservationStatus.Confirmed));
        await db.SaveChangesAsync();

        // Act
        var summary = await service.GetSummaryAsync();

        // Assert
        Assert.Equal(1, summary.ArrivalsToday);
        Assert.Equal(1, summary.UpcomingConfirmed);
    }

    // TC-DASH-02*
    [Fact]
    public async Task GetSummaryAsync_DeparturesToday_CountsOnlyCheckedInWithCheckOutToday()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1),
            TestData.CreateRoom(id: 2, roomNumber: "102", roomTypeId: 1),
            TestData.CreateRoom(id: 3, roomNumber: "103", roomTypeId: 1));
        db.Reservations.AddRange(
            BuildReservation(1, 1, Today.AddDays(-2), Today, ReservationStatus.CheckedIn),
            BuildReservation(2, 2, Today.AddDays(-2), Today, ReservationStatus.CheckedOut),
            BuildReservation(3, 3, Today.AddDays(-1), Today.AddDays(1), ReservationStatus.CheckedIn));
        await db.SaveChangesAsync();

        // Act
        var summary = await service.GetSummaryAsync();

        // Assert
        Assert.Equal(1, summary.DeparturesToday);
    }

    // TC-DASH-03*
    [Fact]
    public async Task GetSummaryAsync_CurrentlyCheckedIn_CountsAllCheckedIn()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1),
            TestData.CreateRoom(id: 2, roomNumber: "102", roomTypeId: 1));
        db.Reservations.AddRange(
            BuildReservation(1, 1, Today.AddDays(-1), Today.AddDays(1), ReservationStatus.CheckedIn),
            BuildReservation(2, 2, Today.AddDays(-1), Today, ReservationStatus.CheckedIn));
        await db.SaveChangesAsync();

        // Act
        var summary = await service.GetSummaryAsync();

        // Assert
        Assert.Equal(2, summary.CurrentlyCheckedIn);
    }

    // TC-DASH-04*
    [Fact]
    public async Task GetSummaryAsync_RoomsOccupiedTonight_CountsRoomsWithBlockingOverlap()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1),
            TestData.CreateRoom(id: 2, roomNumber: "102", roomTypeId: 1),
            TestData.CreateRoom(id: 3, roomNumber: "103", roomTypeId: 1));
        db.Reservations.AddRange(
            BuildReservation(1, 1, Today.AddDays(-1), Today.AddDays(1), ReservationStatus.CheckedIn), // occupies tonight
            BuildReservation(2, 2, Today, Today.AddDays(2), ReservationStatus.Confirmed),            // occupies tonight
            BuildReservation(3, 3, Today.AddDays(-1), Today, ReservationStatus.CheckedIn));          // departs today, free tonight
        await db.SaveChangesAsync();

        // Act
        var summary = await service.GetSummaryAsync();

        // Assert
        Assert.Equal(2, summary.RoomsOccupiedTonight);
    }

    // TC-DASH-05*
    [Fact]
    public async Task GetSummaryAsync_RoomsAvailableTonight_ExcludesMaintenanceInactiveTypesAndOccupiedRooms()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        db.RoomTypes.AddRange(
            TestData.CreateRoomType(id: 1, name: "Active", isActive: true),
            TestData.CreateRoomType(id: 2, name: "Inactive", isActive: false));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1, status: RoomStatus.Available),
            TestData.CreateRoom(id: 2, roomNumber: "102", roomTypeId: 1, status: RoomStatus.Available),
            TestData.CreateRoom(id: 3, roomNumber: "103", roomTypeId: 1, status: RoomStatus.Maintenance),
            TestData.CreateRoom(id: 4, roomNumber: "104", roomTypeId: 2, status: RoomStatus.Available));
        db.Reservations.Add(BuildReservation(1, 1, Today, Today.AddDays(2), ReservationStatus.Confirmed));
        await db.SaveChangesAsync();

        // Act
        var summary = await service.GetSummaryAsync();

        // Assert
        Assert.Equal(4, summary.TotalRooms);
        Assert.Equal(1, summary.RoomsInMaintenance);
        Assert.Equal(1, summary.RoomsOccupiedTonight);
        Assert.Equal(1, summary.RoomsAvailableTonight); // Only room 102
    }

    // TC-DASH-06*
    [Fact]
    public async Task GetSummaryAsync_PaymentsCollectedToday_SumsOnlyPaymentsWithPaidAtToday()
    {
        // Arrange
        var (service, db, clock) = CreateSut();
        db.Payments.AddRange(
            new Payment { Id = 1, ReservationId = 1, Amount = 500m, Method = PaymentMethod.Cash, PaidAt = clock.Now, RecordedByUserId = 1 },
            new Payment { Id = 2, ReservationId = 2, Amount = 750m, Method = PaymentMethod.Card, PaidAt = Today.ToDateTime(new TimeOnly(9, 30)), RecordedByUserId = 1 },
            new Payment { Id = 3, ReservationId = 3, Amount = 999m, Method = PaymentMethod.Card, PaidAt = clock.Now.AddDays(-1), RecordedByUserId = 1 });
        await db.SaveChangesAsync();

        // Act
        var summary = await service.GetSummaryAsync();

        // Assert
        Assert.Equal(1250m, summary.PaymentsCollectedToday);
    }

    // TC-DASH-07*
    [Fact]
    public async Task GetSummaryAsync_EmptyDatabase_ReturnsAllZeroCounts()
    {
        // Arrange
        var (service, _, _) = CreateSut();

        // Act
        var summary = await service.GetSummaryAsync();

        // Assert
        Assert.Equal(Today, summary.Today);
        Assert.Equal(0, summary.TotalRooms);
        Assert.Equal(0, summary.RoomsInMaintenance);
        Assert.Equal(0, summary.RoomsAvailableTonight);
        Assert.Equal(0, summary.RoomsOccupiedTonight);
        Assert.Equal(0, summary.ArrivalsToday);
        Assert.Equal(0, summary.DeparturesToday);
        Assert.Equal(0, summary.CurrentlyCheckedIn);
        Assert.Equal(0, summary.UpcomingConfirmed);
        Assert.Equal(0m, summary.PaymentsCollectedToday);
    }

    // TC-DASH-08*
    [Fact]
    public async Task GetSummaryAsync_CancelledAndCheckedOutReservations_IgnoredInOccupancyAndArrivals()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1),
            TestData.CreateRoom(id: 2, roomNumber: "102", roomTypeId: 1));
        db.Reservations.AddRange(
            BuildReservation(1, 1, Today, Today.AddDays(3), ReservationStatus.Cancelled),
            BuildReservation(2, 2, Today.AddDays(-1), Today.AddDays(2), ReservationStatus.CheckedOut));
        await db.SaveChangesAsync();

        // Act
        var summary = await service.GetSummaryAsync();

        // Assert
        Assert.Equal(0, summary.ArrivalsToday);
        Assert.Equal(0, summary.RoomsOccupiedTonight);
        Assert.Equal(2, summary.RoomsAvailableTonight);
    }

    // T4.05 / T6.06 verification: Seed v1 populates expected counts and non-zero dashboard metrics
    [Fact]
    public async Task SeedDataAsync_EmptyDatabase_PopulatesSpecRowsAndNonZeroDashboardCounts()
    {
        // Arrange
        var (service, db, clock) = CreateSut();
        var hasher = new PasswordHasher<User>();

        // Act
        await DbInitializer.SeedDataAsync(db, clock, hasher);
        var summary = await service.GetSummaryAsync();

        // Assert
        Assert.Equal(9, db.Users.Count());
        Assert.Equal(5, db.RoomTypes.Count());
        Assert.Equal(10, db.Rooms.Count());
        Assert.Equal(10, db.Reservations.Count());
        Assert.Equal(4, db.Payments.Count());
        Assert.Equal(10, summary.TotalRooms);
        Assert.Equal(1, summary.RoomsInMaintenance);
        Assert.Equal(3, summary.RoomsOccupiedTonight);
        Assert.Equal(6, summary.RoomsAvailableTonight);
        Assert.Equal(2, summary.ArrivalsToday);
        Assert.Equal(1, summary.DeparturesToday);
        Assert.Equal(2, summary.CurrentlyCheckedIn);
        Assert.Equal(4, summary.UpcomingConfirmed);
        Assert.Equal(500m, summary.PaymentsCollectedToday);
    }
}
