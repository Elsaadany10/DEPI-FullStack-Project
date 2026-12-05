using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Rooms;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Services.Rooms;
using HotelManagement.Tests.TestHelpers;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Tests.Services.Rooms;

public class RoomServiceTests
{
    private static readonly DateOnly Today = new(2026, 11, 23);

    private static (RoomService Service, AppDbContext Db) CreateSut()
    {
        var db = TestDb.CreateInMemoryContext();
        var clock = new FakeClock(today: Today);
        return (new RoomService(db, clock), db);
    }

    // TC-ROOM-01*
    [Fact]
    public async Task CreateAsync_ValidRoom_SavesAndReturnsRoomDto()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, name: "Double Room"));
        await db.SaveChangesAsync();

        // Act
        var result = await service.CreateAsync(new RoomRequest
        {
            RoomNumber = "205",
            Floor = 2,
            RoomTypeId = 1,
            Status = "Available",
            Notes = "Near elevator"
        });

        // Assert
        var saved = await db.Rooms.SingleAsync();
        Assert.Equal("205", saved.RoomNumber);
        Assert.Equal("Double Room", result.RoomTypeName);
        Assert.Equal(RoomStatus.Available, result.Status);
    }

    // TC-ROOM-02*
    [Fact]
    public async Task CreateAsync_DuplicateRoomNumber_ThrowsConflictException()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1));
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ConflictException>(() => service.CreateAsync(new RoomRequest
        {
            RoomNumber = "101",
            Floor = 1,
            RoomTypeId = 1,
            Status = "Available"
        }));
    }

    // TC-ROOM-03*
    [Fact]
    public async Task CreateAsync_UnknownRoomTypeId_ThrowsValidationExceptionOnRoomTypeId()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(new RoomRequest
        {
            RoomNumber = "101",
            Floor = 1,
            RoomTypeId = 999,
            Status = "Available"
        }));
        Assert.NotNull(ex.Errors);
        Assert.True(ex.Errors!.ContainsKey("roomTypeId"));
    }

    // TC-ROOM-04*
    [Fact]
    public async Task CreateAsync_InvalidStatusText_ThrowsValidationException()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        await db.SaveChangesAsync();

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(new RoomRequest
        {
            RoomNumber = "101",
            Floor = 1,
            RoomTypeId = 1,
            Status = "OutOfOrder"
        }));
        Assert.NotNull(ex.Errors);
        Assert.True(ex.Errors!.ContainsKey("status"));
    }

    // TC-ROOM-05*
    [Fact]
    public async Task UpdateAsync_ValidRequest_UpdatesRoom()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.AddRange(
            TestData.CreateRoomType(id: 1, name: "Single"),
            TestData.CreateRoomType(id: 2, name: "Double"));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "101", floor: 1, roomTypeId: 1));
        await db.SaveChangesAsync();

        // Act
        var result = await service.UpdateAsync(1, new RoomRequest
        {
            RoomNumber = "101A",
            Floor = 1,
            RoomTypeId = 2,
            Status = "Maintenance",
            Notes = "Paint touchup"
        });

        // Assert
        Assert.Equal("101A", result.RoomNumber);
        Assert.Equal("Double", result.RoomTypeName);
        Assert.Equal(RoomStatus.Maintenance, result.Status);
    }

    // TC-ROOM-06*
    [Fact]
    public async Task UpdateAsync_NonExistentId_ThrowsNotFoundException()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.UpdateAsync(999, new RoomRequest
        {
            RoomNumber = "999",
            Floor = 1,
            RoomTypeId = 1,
            Status = "Available"
        }));
    }

    // TC-ROOM-07*
    [Fact]
    public async Task UpdateAsync_SetMaintenanceWithActiveReservationEndingAfterToday_ThrowsConflictException()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1));
        db.Reservations.Add(new Reservation
        {
            Id = 1,
            ReservationCode = "HTL-RES234",
            GuestUserId = 1,
            RoomId = 1,
            CheckInDate = Today,
            CheckOutDate = Today.AddDays(2),
            NumberOfGuests = 1,
            NightlyRate = 1000m,
            TotalPrice = 2000m,
            Status = ReservationStatus.Confirmed,
            CreatedAt = Today.ToDateTime(TimeOnly.MinValue)
        });
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ConflictException>(() => service.UpdateAsync(1, new RoomRequest
        {
            RoomNumber = "101",
            Floor = 1,
            RoomTypeId = 1,
            Status = "Maintenance"
        }));
    }

    // TC-ROOM-08*
    [Fact]
    public async Task UpdateAsync_SetMaintenanceWhenOnlyCancelledOrCheckedOutExist_Succeeds()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1));
        db.Reservations.AddRange(
            new Reservation
            {
                Id = 1,
                ReservationCode = "HTL-CAN234",
                GuestUserId = 1,
                RoomId = 1,
                CheckInDate = Today.AddDays(1),
                CheckOutDate = Today.AddDays(3),
                NumberOfGuests = 1,
                NightlyRate = 1000m,
                TotalPrice = 2000m,
                Status = ReservationStatus.Cancelled,
                CreatedAt = Today.ToDateTime(TimeOnly.MinValue)
            },
            new Reservation
            {
                Id = 2,
                ReservationCode = "HTL-OUT234",
                GuestUserId = 1,
                RoomId = 1,
                CheckInDate = Today.AddDays(-3),
                CheckOutDate = Today.AddDays(-1),
                NumberOfGuests = 1,
                NightlyRate = 1000m,
                TotalPrice = 2000m,
                Status = ReservationStatus.CheckedOut,
                CreatedAt = Today.AddDays(-5).ToDateTime(TimeOnly.MinValue)
            });
        await db.SaveChangesAsync();

        // Act
        var result = await service.UpdateAsync(1, new RoomRequest
        {
            RoomNumber = "101",
            Floor = 1,
            RoomTypeId = 1,
            Status = "Maintenance"
        });

        // Assert
        Assert.Equal(RoomStatus.Maintenance, result.Status);
    }

    // TC-ROOM-09*
    [Fact]
    public async Task DeleteAsync_RoomWithNoReservations_RemovesRoom()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1));
        await db.SaveChangesAsync();

        // Act
        await service.DeleteAsync(1);

        // Assert
        Assert.Empty(await db.Rooms.ToListAsync());
    }

    // TC-ROOM-10*
    [Fact]
    public async Task DeleteAsync_RoomWithCancelledReservation_ThrowsConflictException()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1));
        db.Reservations.Add(new Reservation
        {
            Id = 1,
            ReservationCode = "HTL-CAN999",
            GuestUserId = 1,
            RoomId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(2),
            NumberOfGuests = 1,
            NightlyRate = 1000m,
            TotalPrice = 1000m,
            Status = ReservationStatus.Cancelled,
            CreatedAt = Today.ToDateTime(TimeOnly.MinValue)
        });
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ConflictException>(() => service.DeleteAsync(1));
    }

    // TC-ROOM-11*
    [Fact]
    public async Task DeleteAsync_NonExistentId_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.DeleteAsync(999));
    }

    // TC-ROOM-12*
    [Fact]
    public async Task ListAsync_FilterByRoomTypeAndStatus_ReturnsMatchingRooms()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.AddRange(
            TestData.CreateRoomType(id: 1, name: "Single"),
            TestData.CreateRoomType(id: 2, name: "Double"));
        db.Rooms.AddRange(
            TestData.CreateRoom(id: 1, roomNumber: "101", roomTypeId: 1, status: RoomStatus.Available),
            TestData.CreateRoom(id: 2, roomNumber: "102", roomTypeId: 2, status: RoomStatus.Available),
            TestData.CreateRoom(id: 3, roomNumber: "103", roomTypeId: 2, status: RoomStatus.Maintenance));
        await db.SaveChangesAsync();

        // Act
        var result = await service.ListAsync(roomTypeId: 2, status: RoomStatus.Available);

        // Assert
        var room = Assert.Single(result);
        Assert.Equal("102", room.RoomNumber);
    }

    // TC-ROOM-13*
    [Fact]
    public async Task GetByIdAsync_MissingRoom_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.GetByIdAsync(999));
    }
}
