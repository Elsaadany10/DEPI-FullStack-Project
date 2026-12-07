using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Services.Availability;
using HotelManagement.Tests.TestHelpers;

namespace HotelManagement.Tests.Services.Availability;

public class AvailabilityServiceTests
{
    private static readonly DateOnly Today = new(2026, 11, 23);

    private static (AvailabilityService Service, AppDbContext Db) CreateSut()
    {
        var db = TestDb.CreateInMemoryContext();
        var clock = new FakeClock(today: Today);
        return (new AvailabilityService(db, clock), db);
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
            ReservationCode = $"HTL-AV{id:D4}",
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

    // TC-AV-01*
    [Fact]
    public async Task SearchAsync_ValidSearch_ReturnsActiveTypesFittingGuestsWithNightsAndTotalPrice()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, name: "Double Room", pricePerNight: 1200m, maxGuests: 2, isActive: true));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1),
            TestData.CreateRoom(id: 2, roomNumber: "102", roomTypeId: 1));
        await db.SaveChangesAsync();

        // Act
        var response = await service.SearchAsync(Today.AddDays(1), Today.AddDays(4), 2);

        // Assert
        Assert.Equal(3, response.Nights);
        Assert.Equal(2, response.Guests);
        var result = Assert.Single(response.Results);
        Assert.Equal(2, result.AvailableRooms);
        Assert.Equal(3600m, result.TotalPrice);
    }

    // TC-AV-02*
    [Fact]
    public async Task SearchAsync_TypeWithMaxGuestsBelowGuests_ExcludedFromResults()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.AddRange(
            TestData.CreateRoomType(id: 1, name: "Single", maxGuests: 1, isActive: true),
            TestData.CreateRoomType(id: 2, name: "Double", maxGuests: 2, isActive: true));
        await db.SaveChangesAsync();

        // Act
        var response = await service.SearchAsync(Today.AddDays(1), Today.AddDays(3), 2);

        // Assert
        var item = Assert.Single(response.Results);
        Assert.Equal("Double", item.Name);
    }

    // TC-AV-03*
    [Fact]
    public async Task SearchAsync_InactiveRoomType_ExcludedFromResults()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, name: "Presidential", maxGuests: 4, isActive: false));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "401", roomTypeId: 1));
        await db.SaveChangesAsync();

        // Act
        var response = await service.SearchAsync(Today.AddDays(1), Today.AddDays(3), 2);

        // Assert
        Assert.Empty(response.Results);
    }

    // TC-AV-04*
    [Fact]
    public async Task SearchAsync_RoomInMaintenance_NotCountedAsAvailable()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, name: "Deluxe", maxGuests: 3, isActive: true));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "301", roomTypeId: 1, status: RoomStatus.Available),
            TestData.CreateRoom(id: 2, roomNumber: "302", roomTypeId: 1, status: RoomStatus.Maintenance));
        await db.SaveChangesAsync();

        // Act
        var response = await service.SearchAsync(Today.AddDays(1), Today.AddDays(3), 2);

        // Assert
        var item = Assert.Single(response.Results);
        Assert.Equal(1, item.AvailableRooms);
    }

    // TC-AV-05*
    [Fact]
    public async Task SearchAsync_ConfirmedReservationOverlapping_ReducesAvailableRoomsByOne()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, maxGuests: 2));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1),
            TestData.CreateRoom(id: 2, roomNumber: "102", roomTypeId: 1));
        db.Reservations.Add(BuildReservation(1, 1, Today.AddDays(2), Today.AddDays(5), ReservationStatus.Confirmed));
        await db.SaveChangesAsync();

        // Act
        var response = await service.SearchAsync(Today.AddDays(1), Today.AddDays(4), 2);

        // Assert
        Assert.Equal(1, Assert.Single(response.Results).AvailableRooms);
    }

    // TC-AV-06*
    [Fact]
    public async Task SearchAsync_CheckedInReservationOverlapping_ReducesAvailableRoomsByOne()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, maxGuests: 2));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1),
            TestData.CreateRoom(id: 2, roomNumber: "102", roomTypeId: 1));
        db.Reservations.Add(BuildReservation(1, 1, Today, Today.AddDays(3), ReservationStatus.CheckedIn));
        await db.SaveChangesAsync();

        // Act
        var response = await service.SearchAsync(Today.AddDays(1), Today.AddDays(4), 2);

        // Assert
        Assert.Equal(1, Assert.Single(response.Results).AvailableRooms);
    }

    // TC-AV-07*
    [Fact]
    public async Task SearchAsync_CancelledReservationOverlapping_NotCountedAsBlocking()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, maxGuests: 2));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1));
        db.Reservations.Add(BuildReservation(1, 1, Today.AddDays(1), Today.AddDays(4), ReservationStatus.Cancelled));
        await db.SaveChangesAsync();

        // Act
        var response = await service.SearchAsync(Today.AddDays(1), Today.AddDays(4), 2);

        // Assert
        Assert.Equal(1, Assert.Single(response.Results).AvailableRooms);
    }

    // TC-AV-08*
    [Fact]
    public async Task SearchAsync_CheckedOutReservationOverlapping_NotCountedAsBlocking()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, maxGuests: 2));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1));
        db.Reservations.Add(BuildReservation(1, 1, Today.AddDays(1), Today.AddDays(4), ReservationStatus.CheckedOut));
        await db.SaveChangesAsync();

        // Act
        var response = await service.SearchAsync(Today.AddDays(1), Today.AddDays(4), 2);

        // Assert
        Assert.Equal(1, Assert.Single(response.Results).AvailableRooms);
    }

    // TC-AV-09*
    [Fact]
    public async Task SearchAsync_ExistingCheckOutEqualsSearchedCheckIn_RoomRemainsAvailable()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, maxGuests: 2));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1));
        db.Reservations.Add(BuildReservation(1, 1, Today, Today.AddDays(3), ReservationStatus.Confirmed));
        await db.SaveChangesAsync();

        // Act
        var response = await service.SearchAsync(Today.AddDays(3), Today.AddDays(5), 2);

        // Assert
        Assert.Equal(1, Assert.Single(response.Results).AvailableRooms);
    }

    // TC-AV-10*
    [Fact]
    public async Task SearchAsync_AllRoomsOfTypeBooked_ListsTypeWithAvailableRoomsZero()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, name: "Deluxe", maxGuests: 3));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "301", roomTypeId: 1));
        db.Reservations.Add(BuildReservation(1, 1, Today.AddDays(1), Today.AddDays(4), ReservationStatus.Confirmed));
        await db.SaveChangesAsync();

        // Act
        var response = await service.SearchAsync(Today.AddDays(1), Today.AddDays(4), 2);

        // Assert
        var item = Assert.Single(response.Results);
        Assert.Equal(0, item.AvailableRooms);
    }

    // TC-AV-11*
    [Fact]
    public async Task SearchAsync_CheckInInThePast_ThrowsValidationException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.SearchAsync(Today.AddDays(-1), Today.AddDays(2), 1));
    }

    // TC-AV-12*
    [Theory]
    [InlineData(2, 2)]
    [InlineData(3, 2)]
    public async Task SearchAsync_CheckOutEqualOrBeforeCheckIn_ThrowsValidationException(int checkInOffset, int checkOutOffset)
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.SearchAsync(Today.AddDays(checkInOffset), Today.AddDays(checkOutOffset), 1));
    }

    // TC-AV-13*
    [Fact]
    public async Task SearchAsync_ThirtyOneNights_ThrowsValidationException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.SearchAsync(Today, Today.AddDays(31), 1));
    }

    // TC-AV-14*
    [Fact]
    public async Task SearchAsync_ExactlyThirtyNights_Succeeds()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, pricePerNight: 1000m, maxGuests: 2));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1));
        await db.SaveChangesAsync();

        // Act
        var response = await service.SearchAsync(Today, Today.AddDays(30), 1);

        // Assert
        Assert.Equal(30, response.Nights);
        Assert.Equal(30000m, Assert.Single(response.Results).TotalPrice);
    }

    // TC-AV-15*
    [Theory]
    [InlineData(0)]
    [InlineData(-2)]
    public async Task SearchAsync_GuestsZeroOrNegative_ThrowsValidationException(int invalidGuests)
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.SearchAsync(Today.AddDays(1), Today.AddDays(3), invalidGuests));
    }

    // TC-AV-16*
    [Fact]
    public async Task SearchAsync_GuestsAboveEveryMaxGuests_ReturnsEmptyResultsWithNoError()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, maxGuests: 4));
        await db.SaveChangesAsync();

        // Act
        var response = await service.SearchAsync(Today.AddDays(1), Today.AddDays(3), 8);

        // Assert
        Assert.Empty(response.Results);
    }
}
