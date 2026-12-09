using HotelManagement.Api.Common.Exceptions;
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

    // T4.05 / T6.06 verification: Seed populates realistic dynamic demo dataset & dashboard metrics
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
        Assert.All(db.Users, u => Assert.True(u.IsEmailVerified));
        Assert.Equal(5, db.RoomTypes.Count());
        Assert.Equal(10, db.Rooms.Count());
        Assert.Equal(11, db.Reservations.Count());
        Assert.Equal(7, db.Payments.Count());
        Assert.Equal(4, db.DiningReservations.Count());
        Assert.Equal(10, summary.TotalRooms);
        Assert.Equal(1, summary.RoomsInMaintenance);
        Assert.Equal(4, summary.RoomsOccupiedTonight);
        Assert.Equal(5, summary.RoomsAvailableTonight);
        Assert.Equal(2, summary.ArrivalsToday);
        Assert.Equal(1, summary.DeparturesToday);
        Assert.Equal(3, summary.CurrentlyCheckedIn);
        Assert.Equal(3, summary.UpcomingConfirmed);
        Assert.Equal(800m, summary.PaymentsCollectedToday);
        Assert.Equal(2, summary.DiningReservationsSelectedDate);
    }

    [Fact]
    public async Task SeedDataAsync_CalledTwice_IsIdempotentAndDoesNotDuplicateRows()
    {
        // Arrange
        var (_, db, clock) = CreateSut();
        var hasher = new PasswordHasher<User>();

        // Act
        await DbInitializer.SeedDataAsync(db, clock, hasher);
        await DbInitializer.SeedDataAsync(db, clock, hasher);

        // Assert
        Assert.Equal(9, db.Users.Count());
        Assert.Equal(5, db.RoomTypes.Count());
        Assert.Equal(10, db.Rooms.Count());
        Assert.Equal(11, db.Reservations.Count());
        Assert.Equal(7, db.Payments.Count());
        Assert.Equal(4, db.DiningReservations.Count());
    }

    // TC-DASH-09
    [Fact]
    public async Task GetSummaryAsync_PastDate_CountsHistoricalArrivalsDeparturesOccupancyAndPayments()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        var pastDate = Today.AddDays(-5); // 2026-11-18
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, name: "Single Room", pricePerNight: 800m));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1),
            TestData.CreateRoom(id: 2, roomNumber: "102", roomTypeId: 1),
            TestData.CreateRoom(id: 3, roomNumber: "103", roomTypeId: 1));
        db.Reservations.AddRange(
            BuildReservation(1, 1, pastDate, pastDate.AddDays(2), ReservationStatus.CheckedOut),           // arrived & stayed night of pastDate
            BuildReservation(2, 2, pastDate.AddDays(-2), pastDate, ReservationStatus.CheckedOut),          // departed on pastDate (free that night)
            BuildReservation(3, 3, pastDate.AddDays(-1), pastDate.AddDays(3), ReservationStatus.Cancelled)); // cancelled (ignored)
        db.Payments.AddRange(
            new Payment { Id = 1, ReservationId = 1, Amount = 800m, Method = PaymentMethod.Cash, PaidAt = pastDate.ToDateTime(new TimeOnly(15, 0)), RecordedByUserId = 1 },
            new Payment { Id = 2, ReservationId = 1, Amount = 400m, Method = PaymentMethod.Card, PaidAt = Today.ToDateTime(new TimeOnly(11, 0)), RecordedByUserId = 1 });
        db.DiningReservations.AddRange(
            new DiningReservation { Id = 1, ReservationCode = "DIN-P01", VenueId = "al-nile-terrace", VenueName = "Al-Nile Terrace", GuestUserId = 1, GuestName = "Mona", ReservationDate = pastDate, ReservationTime = "20:00", PartySize = 2, Status = DiningReservationStatus.Completed, CreatedAt = pastDate.ToDateTime(TimeOnly.MinValue) },
            new DiningReservation { Id = 2, ReservationCode = "DIN-P02", VenueId = "al-nile-terrace", VenueName = "Al-Nile Terrace", GuestUserId = 1, GuestName = "Mona", ReservationDate = pastDate, ReservationTime = "21:00", PartySize = 2, Status = DiningReservationStatus.Cancelled, CreatedAt = pastDate.ToDateTime(TimeOnly.MinValue) });
        await db.SaveChangesAsync();

        // Act
        var summary = await service.GetSummaryAsync(date: pastDate);

        // Assert
        Assert.Equal(Today, summary.Today);
        Assert.Equal(pastDate, summary.SelectedDate);
        Assert.Equal(1, summary.ArrivalsToday);
        Assert.Equal(1, summary.DeparturesToday);
        Assert.Equal(1, summary.CurrentlyCheckedIn);
        Assert.Equal(1, summary.RoomsOccupiedTonight);
        Assert.Equal(2, summary.RoomsAvailableTonight);
        Assert.Equal(800m, summary.PaymentsCollectedToday);
        Assert.Equal(800m, summary.PeriodRevenue);
        Assert.Equal(1200m, summary.MonthlyRevenue);
        Assert.Equal(1, summary.DiningReservationsSelectedDate);
    }

    // TC-DASH-10
    [Fact]
    public async Task GetSummaryAsync_Last7DaysAndMonthPresets_ComputesPeriodAndMonthlyMetrics()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        db.Payments.AddRange(
            new Payment { Id = 1, ReservationId = 1, Amount = 300m, Method = PaymentMethod.Cash, PaidAt = Today.ToDateTime(new TimeOnly(10, 0)), RecordedByUserId = 1 },
            new Payment { Id = 2, ReservationId = 2, Amount = 700m, Method = PaymentMethod.Card, PaidAt = Today.AddDays(-6).ToDateTime(new TimeOnly(12, 0)), RecordedByUserId = 1 },
            new Payment { Id = 3, ReservationId = 3, Amount = 1500m, Method = PaymentMethod.Card, PaidAt = new DateOnly(Today.Year, Today.Month, 1).ToDateTime(new TimeOnly(9, 0)), RecordedByUserId = 1 },
            new Payment { Id = 4, ReservationId = 4, Amount = 5000m, Method = PaymentMethod.Cash, PaidAt = Today.AddMonths(-1).ToDateTime(new TimeOnly(10, 0)), RecordedByUserId = 1 });
        db.DiningReservations.AddRange(
            new DiningReservation { Id = 1, ReservationCode = "DIN-R01", VenueId = "lotus-rooftop-lounge", VenueName = "Lotus", GuestUserId = 1, GuestName = "A", ReservationDate = Today, ReservationTime = "19:00", PartySize = 2, Status = DiningReservationStatus.Confirmed, CreatedAt = Today.ToDateTime(TimeOnly.MinValue) },
            new DiningReservation { Id = 2, ReservationCode = "DIN-R02", VenueId = "lotus-rooftop-lounge", VenueName = "Lotus", GuestUserId = 1, GuestName = "B", ReservationDate = Today.AddDays(-4), ReservationTime = "20:00", PartySize = 4, Status = DiningReservationStatus.Completed, CreatedAt = Today.ToDateTime(TimeOnly.MinValue) },
            new DiningReservation { Id = 3, ReservationCode = "DIN-R03", VenueId = "lotus-rooftop-lounge", VenueName = "Lotus", GuestUserId = 1, GuestName = "C", ReservationDate = new DateOnly(Today.Year, Today.Month, 2), ReservationTime = "21:00", PartySize = 2, Status = DiningReservationStatus.Completed, CreatedAt = Today.ToDateTime(TimeOnly.MinValue) });
        await db.SaveChangesAsync();

        // Act
        var last7 = await service.GetSummaryAsync(date: Today, range: "last7days");
        var month = await service.GetSummaryAsync(date: Today, range: "month");

        // Assert
        Assert.Equal("last7days", last7.ActiveRange);
        Assert.Equal(Today.AddDays(-6), last7.RangeStart);
        Assert.Equal(Today, last7.RangeEnd);
        Assert.Equal(1000m, last7.PeriodRevenue);
        Assert.Equal(2500m, last7.MonthlyRevenue);
        Assert.Equal(2, last7.DiningReservationsInRange);

        Assert.Equal("month", month.ActiveRange);
        Assert.Equal(new DateOnly(Today.Year, Today.Month, 1), month.RangeStart);
        Assert.Equal(2500m, month.PeriodRevenue);
        Assert.Equal(3, month.DiningReservationsInRange);
    }

    // TC-DASH-11
    [Fact]
    public async Task GetSummaryAsync_AvailableRoomsByType_GroupsActiveRoomTypesAndExcludesOccupiedOrMaintenance()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        db.RoomTypes.AddRange(
            TestData.CreateRoomType(id: 1, name: "Single Room", pricePerNight: 800m, isActive: true),
            TestData.CreateRoomType(id: 2, name: "Deluxe Suite", pricePerNight: 2500m, isActive: true),
            TestData.CreateRoomType(id: 3, name: "Archived Suite", pricePerNight: 5000m, isActive: false));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1, status: RoomStatus.Available),
            TestData.CreateRoom(id: 2, roomNumber: "102", roomTypeId: 1, status: RoomStatus.Maintenance),
            TestData.CreateRoom(id: 3, roomNumber: "301", roomTypeId: 2, status: RoomStatus.Available),
            TestData.CreateRoom(id: 4, roomNumber: "302", roomTypeId: 2, status: RoomStatus.Available),
            TestData.CreateRoom(id: 5, roomNumber: "401", roomTypeId: 3, status: RoomStatus.Available));
        db.Reservations.Add(BuildReservation(1, 3, Today, Today.AddDays(2), ReservationStatus.CheckedIn)); // Room 301 occupied
        await db.SaveChangesAsync();

        // Act
        var summary = await service.GetSummaryAsync();

        // Assert
        Assert.Equal(2, summary.AvailableRoomsByType.Count);
        var single = summary.AvailableRoomsByType[0];
        Assert.Equal("Single Room", single.RoomTypeName);
        Assert.Equal(2, single.TotalRooms);
        Assert.Equal(1, single.AvailableRooms);
        Assert.Equal(1, single.MaintenanceRooms);

        var deluxe = summary.AvailableRoomsByType[1];
        Assert.Equal("Deluxe Suite", deluxe.RoomTypeName);
        Assert.Equal(2, deluxe.TotalRooms);
        Assert.Equal(1, deluxe.AvailableRooms);
        Assert.Equal(1, deluxe.OccupiedRooms);
    }

    // TC-DASH-12
    [Fact]
    public async Task GetSummaryAsync_InvalidRangeOrEndBeforeStart_ThrowsValidationException()
    {
        // Arrange
        var (service, _, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.GetSummaryAsync(range: "invalid-preset"));
        await Assert.ThrowsAsync<ValidationException>(() => service.GetSummaryAsync(from: Today, to: Today.AddDays(-1)));
    }
}
