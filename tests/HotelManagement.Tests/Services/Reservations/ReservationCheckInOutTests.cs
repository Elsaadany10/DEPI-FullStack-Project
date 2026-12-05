using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Reservations;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Reservations;
using HotelManagement.Tests.TestHelpers;

namespace HotelManagement.Tests.Services.Reservations;

public class ReservationCheckInOutTests
{
    private static readonly DateOnly Today = new(2026, 11, 23);
    private static readonly CurrentUser GuestCaller = new(1, "mona@example.com", Roles.Guest);

    private static (ReservationService Service, AppDbContext Db) CreateSut()
    {
        var db = TestDb.CreateInMemoryContext();
        var clock = new FakeClock(today: Today);
        return (new ReservationService(db, clock), db);
    }

    private static async Task SeedReservationAsync(
        AppDbContext db,
        DateOnly checkInDate,
        DateOnly checkOutDate,
        ReservationStatus status = ReservationStatus.Confirmed)
    {
        db.Users.Add(TestData.CreateUser(id: 1, fullName: "Mona Adel", email: "mona@example.com", role: UserRole.Guest));
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, name: "Double Room", pricePerNight: 1200m));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "103", roomTypeId: 1));
        db.Reservations.Add(new Reservation
        {
            Id = 1,
            ReservationCode = "HTL-CHK234",
            GuestUserId = 1,
            RoomId = 1,
            CheckInDate = checkInDate,
            CheckOutDate = checkOutDate,
            NumberOfGuests = 2,
            NightlyRate = 1200m,
            TotalPrice = (checkOutDate.DayNumber - checkInDate.DayNumber) * 1200m,
            Status = status,
            CreatedAt = checkInDate.AddDays(-2).ToDateTime(TimeOnly.MinValue)
        });
        await db.SaveChangesAsync();
    }

    // TC-RI-01*
    [Fact]
    public async Task CheckInAsync_OnCheckInDate_SetsCheckedIn()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, Today, Today.AddDays(3), ReservationStatus.Confirmed);

        // Act
        var result = await service.CheckInAsync(1);

        // Assert
        Assert.Equal(ReservationStatus.CheckedIn, result.Status);
    }

    // TC-RI-02*
    [Fact]
    public async Task CheckInAsync_AfterCheckInDateBeforeCheckOut_Succeeds()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, Today.AddDays(-1), Today.AddDays(2), ReservationStatus.Confirmed);

        // Act
        var result = await service.CheckInAsync(1);

        // Assert
        Assert.Equal(ReservationStatus.CheckedIn, result.Status);
    }

    // TC-RI-03*
    [Fact]
    public async Task CheckInAsync_BeforeCheckInDate_ThrowsValidationException()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, Today.AddDays(1), Today.AddDays(3), ReservationStatus.Confirmed);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CheckInAsync(1));
    }

    // TC-RI-04*
    [Theory]
    [InlineData(-2, 0)]
    [InlineData(-3, -1)]
    public async Task CheckInAsync_OnOrAfterCheckOutDate_ThrowsValidationException(int checkInOffset, int checkOutOffset)
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, Today.AddDays(checkInOffset), Today.AddDays(checkOutOffset), ReservationStatus.Confirmed);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CheckInAsync(1));
    }

    // TC-RI-05*
    [Fact]
    public async Task CheckInAsync_AlreadyCheckedIn_ThrowsValidationException()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, Today, Today.AddDays(2), ReservationStatus.CheckedIn);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CheckInAsync(1));
    }

    // TC-RI-06*
    [Theory]
    [InlineData(ReservationStatus.Cancelled)]
    [InlineData(ReservationStatus.CheckedOut)]
    public async Task CheckInAsync_CancelledOrCheckedOut_ThrowsValidationException(ReservationStatus status)
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, Today, Today.AddDays(2), status);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CheckInAsync(1));
    }

    // TC-RI-07*
    [Fact]
    public async Task CheckInAsync_UnknownId_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.CheckInAsync(999));
    }

    // TC-RI-08*
    [Fact]
    public async Task CheckOutAsync_FromCheckedIn_SetsCheckedOut()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, Today.AddDays(-2), Today, ReservationStatus.CheckedIn);

        // Act
        var result = await service.CheckOutAsync(1);

        // Assert
        Assert.Equal(ReservationStatus.CheckedOut, result.Status);
    }

    // TC-RI-09*
    [Fact]
    public async Task CheckOutAsync_EarlyCheckOut_FreesRoomForNewBooking()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, Today.AddDays(-1), Today.AddDays(4), ReservationStatus.CheckedIn);

        // Act
        await service.CheckOutAsync(1);
        var nextBooking = await service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today,
            CheckOutDate = Today.AddDays(2),
            NumberOfGuests = 2
        }, GuestCaller);

        // Assert
        Assert.Equal("103", nextBooking.Room.RoomNumber);
    }

    // TC-RI-10*
    [Fact]
    public async Task CheckOutAsync_FromConfirmed_ThrowsValidationException()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, Today, Today.AddDays(2), ReservationStatus.Confirmed);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CheckOutAsync(1));
    }

    // TC-RI-11*
    [Theory]
    [InlineData(ReservationStatus.Cancelled)]
    [InlineData(ReservationStatus.CheckedOut)]
    public async Task CheckOutAsync_CancelledOrAlreadyCheckedOut_ThrowsValidationException(ReservationStatus status)
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, Today.AddDays(-2), Today, status);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CheckOutAsync(1));
    }

    // TC-RI-12*
    [Fact]
    public async Task CheckOutAsync_UnknownId_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.CheckOutAsync(999));
    }

    // TC-RI-13*
    [Fact]
    public async Task CheckOutAsync_WithUnpaidBalance_SucceedsAndKeepsBalance()
    {
        // Arrange
        var (service, db) = CreateSut();
        await SeedReservationAsync(db, Today.AddDays(-2), Today, ReservationStatus.CheckedIn);

        // Act
        var result = await service.CheckOutAsync(1);

        // Assert
        Assert.Equal(ReservationStatus.CheckedOut, result.Status);
        Assert.Equal(2400m, result.TotalPrice);
        Assert.Equal(2400m, result.Balance);
    }
}
