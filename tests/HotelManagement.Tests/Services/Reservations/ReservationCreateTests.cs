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

public class ReservationCreateTests
{
    private static readonly DateOnly Today = new(2026, 11, 23);
    private static readonly CurrentUser GuestCaller = new(7, "mona@example.com", Roles.Guest);

    private static (ReservationService Service, AppDbContext Db, FakeClock Clock) CreateSut(string? dbName = null)
    {
        var db = TestDb.CreateInMemoryContext(dbName);
        var clock = new FakeClock(today: Today, now: Today.ToDateTime(new TimeOnly(10, 0)));
        return (new ReservationService(db, clock), db, clock);
    }

    private static async Task SeedRoomTypeWithRoomsAsync(
        AppDbContext db,
        int roomTypeId = 1,
        decimal price = 1200m,
        int maxGuests = 2,
        bool isActive = true,
        params (int Id, string Number, RoomStatus Status)[] rooms)
    {
        db.Users.Add(TestData.CreateUser(id: 7, fullName: "Mona Adel", email: "mona@example.com", role: UserRole.Guest));
        db.RoomTypes.Add(TestData.CreateRoomType(id: roomTypeId, name: "Double Room", pricePerNight: price, maxGuests: maxGuests, isActive: isActive));
        foreach (var (id, number, status) in rooms)
        {
            db.Rooms.Add(TestData.CreateRoom(id: id, roomNumber: number, roomTypeId: roomTypeId, status: status));
        }
        await db.SaveChangesAsync();
    }

    // TC-RC-01*
    [Fact]
    public async Task CreateAsync_ValidBooking_AssignsRoomSavesRateTotalCodeAndConfirmedStatus()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, price: 1200m, maxGuests: 2, isActive: true, rooms: new[] { (1, "201", RoomStatus.Available) });

        // Act
        var result = await service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(4),
            NumberOfGuests = 2,
            Notes = "Late arrival"
        }, GuestCaller);

        // Assert
        Assert.Equal(ReservationStatus.Confirmed, result.Status);
        Assert.Equal(1200m, result.NightlyRate);
        Assert.Equal(3600m, result.TotalPrice);
        Assert.Matches(@"^HTL-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$", result.ReservationCode);
        Assert.Equal(7, result.Guest.Id);
    }

    // TC-RC-02*
    [Fact]
    public async Task CreateAsync_TwoFreeRooms_AssignsLowestRoomNumber()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(
            db,
            rooms: new[] { (1, "202", RoomStatus.Available), (2, "103", RoomStatus.Available) });

        // Act
        var result = await service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(3),
            NumberOfGuests = 2
        }, GuestCaller);

        // Assert
        Assert.Equal("103", result.Room.RoomNumber);
    }

    // TC-RC-03*
    [Fact]
    public async Task CreateAsync_LowestRoomOccupied_AssignsNextFreeRoom()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(
            db,
            rooms: new[] { (1, "103", RoomStatus.Available), (2, "104", RoomStatus.Available) });
        db.Reservations.Add(new Reservation
        {
            Id = 1,
            ReservationCode = "HTL-EX2345",
            GuestUserId = 7,
            RoomId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(4),
            NumberOfGuests = 2,
            NightlyRate = 1200m,
            TotalPrice = 3600m,
            Status = ReservationStatus.Confirmed,
            CreatedAt = Today.ToDateTime(TimeOnly.MinValue)
        });
        await db.SaveChangesAsync();

        // Act
        var result = await service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(2),
            CheckOutDate = Today.AddDays(3),
            NumberOfGuests = 2
        }, GuestCaller);

        // Assert
        Assert.Equal("104", result.Room.RoomNumber);
    }

    // TC-RC-04*
    [Fact]
    public async Task CreateAsync_NoFreeRoom_ThrowsConflictException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, rooms: new[] { (1, "301", RoomStatus.Available) });
        db.Reservations.Add(new Reservation
        {
            Id = 1,
            ReservationCode = "HTL-BK2345",
            GuestUserId = 7,
            RoomId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(4),
            NumberOfGuests = 2,
            NightlyRate = 1200m,
            TotalPrice = 3600m,
            Status = ReservationStatus.Confirmed,
            CreatedAt = Today.ToDateTime(TimeOnly.MinValue)
        });
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ConflictException>(() => service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(2),
            CheckOutDate = Today.AddDays(3),
            NumberOfGuests = 2
        }, GuestCaller));
    }

    // TC-RC-05*
    [Fact]
    public async Task CreateAsync_OnlyRoomInMaintenance_ThrowsConflictException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, rooms: new[] { (1, "302", RoomStatus.Maintenance) });

        // Act & Assert
        await Assert.ThrowsAsync<ConflictException>(() => service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(3),
            NumberOfGuests = 2
        }, GuestCaller));
    }

    // TC-RC-06*
    [Fact]
    public async Task CreateAsync_InactiveRoomType_ThrowsValidationException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, isActive: false, rooms: new[] { (1, "401", RoomStatus.Available) });

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(3),
            NumberOfGuests = 2
        }, GuestCaller));
    }

    // TC-RC-07*
    [Fact]
    public async Task CreateAsync_UnknownRoomTypeId_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 999,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(3),
            NumberOfGuests = 1
        }, GuestCaller));
    }

    // TC-RC-08*
    [Fact]
    public async Task CreateAsync_CheckInInPast_ThrowsValidationException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, rooms: new[] { (1, "101", RoomStatus.Available) });

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(-1),
            CheckOutDate = Today.AddDays(2),
            NumberOfGuests = 1
        }, GuestCaller));
    }

    // TC-RC-09*
    [Fact]
    public async Task CreateAsync_CheckInToday_Succeeds()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, rooms: new[] { (1, "101", RoomStatus.Available) });

        // Act
        var result = await service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today,
            CheckOutDate = Today.AddDays(2),
            NumberOfGuests = 1
        }, GuestCaller);

        // Assert
        Assert.Equal(Today, result.CheckInDate);
    }

    // TC-RC-10*
    [Fact]
    public async Task CreateAsync_CheckOutNotAfterCheckIn_ThrowsValidationException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, rooms: new[] { (1, "101", RoomStatus.Available) });

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(2),
            CheckOutDate = Today.AddDays(2),
            NumberOfGuests = 1
        }, GuestCaller));
    }

    // TC-RC-11*
    [Fact]
    public async Task CreateAsync_ThirtyOneNights_ThrowsValidationException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, rooms: new[] { (1, "101", RoomStatus.Available) });

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today,
            CheckOutDate = Today.AddDays(31),
            NumberOfGuests = 1
        }, GuestCaller));
    }

    // TC-RC-12*
    [Fact]
    public async Task CreateAsync_ThirtyNights_Succeeds()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, rooms: new[] { (1, "101", RoomStatus.Available) });

        // Act
        var result = await service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today,
            CheckOutDate = Today.AddDays(30),
            NumberOfGuests = 1
        }, GuestCaller);

        // Assert
        Assert.Equal(30, result.Nights);
    }

    // TC-RC-13*
    [Fact]
    public async Task CreateAsync_GuestsAboveMaxGuests_ThrowsValidationException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, maxGuests: 2, rooms: new[] { (1, "101", RoomStatus.Available) });

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(3),
            NumberOfGuests = 3
        }, GuestCaller));
        Assert.NotNull(ex.Errors);
        Assert.True(ex.Errors!.ContainsKey("numberOfGuests"));
    }

    // TC-RC-14*
    [Fact]
    public async Task CreateAsync_GuestsEqualToMaxGuests_Succeeds()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, maxGuests: 2, rooms: new[] { (1, "101", RoomStatus.Available) });

        // Act
        var result = await service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(3),
            NumberOfGuests = 2
        }, GuestCaller);

        // Assert
        Assert.Equal(2, result.NumberOfGuests);
    }

    // TC-RC-15*
    [Fact]
    public async Task CreateAsync_GuestsZero_ThrowsValidationException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, rooms: new[] { (1, "101", RoomStatus.Available) });

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(3),
            NumberOfGuests = 0
        }, GuestCaller));
    }

    // TC-RC-16*
    [Fact]
    public async Task CreateAsync_SameRoomNewCheckInEqualsOldCheckOut_AssignsSameRoom()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, rooms: new[] { (1, "103", RoomStatus.Available) });
        db.Reservations.Add(new Reservation
        {
            Id = 1,
            ReservationCode = "HTL-TR2345",
            GuestUserId = 7,
            RoomId = 1,
            CheckInDate = Today,
            CheckOutDate = Today.AddDays(2),
            NumberOfGuests = 2,
            NightlyRate = 1200m,
            TotalPrice = 2400m,
            Status = ReservationStatus.CheckedIn,
            CreatedAt = Today.ToDateTime(TimeOnly.MinValue)
        });
        await db.SaveChangesAsync();

        // Act
        var result = await service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(2),
            CheckOutDate = Today.AddDays(5),
            NumberOfGuests = 2
        }, GuestCaller);

        // Assert
        Assert.Equal("103", result.Room.RoomNumber);
    }

    // TC-RC-17*
    [Fact]
    public async Task CreateAsync_TwoParallelRequestsForLastRoom_OneSucceedsAndOneGetsConflict()
    {
        // Arrange
        var sharedDbName = Guid.NewGuid().ToString();
        var (setupService, setupDb, _) = CreateSut(sharedDbName);
        await SeedRoomTypeWithRoomsAsync(setupDb, rooms: new[] { (1, "301", RoomStatus.Available) });

        var (service1, _, _) = CreateSut(sharedDbName);
        var (service2, _, _) = CreateSut(sharedDbName);

        var request = new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(4),
            NumberOfGuests = 2
        };

        // Act
        var t1 = Task.Run(async () =>
        {
            try
            {
                await service1.CreateAsync(request, GuestCaller);
                return "ok";
            }
            catch (ConflictException)
            {
                return "conflict";
            }
        });

        var t2 = Task.Run(async () =>
        {
            try
            {
                await service2.CreateAsync(request, GuestCaller);
                return "ok";
            }
            catch (ConflictException)
            {
                return "conflict";
            }
        });

        var outcomes = await Task.WhenAll(t1, t2);

        // Assert
        Assert.Single(outcomes, o => o == "ok");
        Assert.Single(outcomes, o => o == "conflict");
        Assert.Single(await setupDb.Reservations.AsNoTracking().ToListAsync());
    }

    // TC-RC-18
    [Fact]
    public async Task CreateAsync_ManyBookingsInARow_GeneratesDistinctReservationCodes()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        var rooms = Enumerable.Range(1, 10)
            .Select(i => (i, $"{100 + i}", RoomStatus.Available))
            .ToArray();
        await SeedRoomTypeWithRoomsAsync(db, rooms: rooms);

        var codes = new HashSet<string>();

        // Act
        for (var i = 0; i < 10; i++)
        {
            var result = await service.CreateAsync(new CreateReservationRequest
            {
                RoomTypeId = 1,
                CheckInDate = Today.AddDays(1),
                CheckOutDate = Today.AddDays(2),
                NumberOfGuests = 1
            }, GuestCaller);
            codes.Add(result.ReservationCode);
        }

        // Assert
        Assert.Equal(10, codes.Count);
    }

    // TC-RC-19*
    [Fact]
    public async Task CreateAsync_AfterFailedBooking_LockIsReleasedAndNextValidBookingWorks()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, rooms: new[] { (1, "101", RoomStatus.Available) });

        // First booking fails with NotFoundException inside the lock
        await Assert.ThrowsAsync<NotFoundException>(() => service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 999,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(2),
            NumberOfGuests = 1
        }, GuestCaller));

        // Act: Next valid booking must acquire and release the lock cleanly
        var result = await service.CreateAsync(new CreateReservationRequest
        {
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(2),
            NumberOfGuests = 1
        }, GuestCaller);

        // Assert
        Assert.Equal("101", result.Room.RoomNumber);
    }

    [Fact]
    public async Task CreateAsync_ReceptionistBooksForGuest_AssignsTargetGuestAndPreservesNotes()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, price: 1200m, maxGuests: 2, rooms: new[] { (1, "201", RoomStatus.Available) });
        var receptionist = new CurrentUser(99, "sara@nileview.example", Roles.Receptionist);

        // Act
        var result = await service.CreateAsync(new CreateReservationRequest
        {
            GuestUserId = 7,
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(3),
            NumberOfGuests = 2,
            Notes = "Early check-in"
        }, receptionist);

        // Assert
        Assert.Equal(ReservationStatus.Confirmed, result.Status);
        Assert.Equal(7, result.Guest.Id);
        Assert.Equal("mona@example.com", result.Guest.Email);
        Assert.Equal("Early check-in", result.Notes);
    }

    [Fact]
    public async Task CreateAsync_GuestSpecifiesAnotherGuestUserId_ThrowsForbiddenException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, rooms: new[] { (1, "201", RoomStatus.Available) });

        // Act & Assert
        await Assert.ThrowsAsync<ForbiddenException>(() => service.CreateAsync(new CreateReservationRequest
        {
            GuestUserId = 999,
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(3),
            NumberOfGuests = 1
        }, GuestCaller));
    }

    [Fact]
    public async Task CreateAsync_StaffBooksForUnknownGuest_ThrowsNotFoundException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, rooms: new[] { (1, "201", RoomStatus.Available) });
        var receptionist = new CurrentUser(99, "sara@nileview.example", Roles.Receptionist);

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.CreateAsync(new CreateReservationRequest
        {
            GuestUserId = 999,
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(3),
            NumberOfGuests = 1
        }, receptionist));
    }

    [Fact]
    public async Task CreateAsync_StaffBooksForInactiveGuest_ThrowsValidationException()
    {
        // Arrange
        var (service, db, _) = CreateSut();
        await SeedRoomTypeWithRoomsAsync(db, rooms: new[] { (1, "201", RoomStatus.Available) });
        db.Users.Add(TestData.CreateUser(id: 88, fullName: "Inactive Guest", email: "inactive@example.com", role: UserRole.Guest, isActive: false));
        await db.SaveChangesAsync();
        var receptionist = new CurrentUser(99, "sara@nileview.example", Roles.Receptionist);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(new CreateReservationRequest
        {
            GuestUserId = 88,
            RoomTypeId = 1,
            CheckInDate = Today.AddDays(1),
            CheckOutDate = Today.AddDays(3),
            NumberOfGuests = 1
        }, receptionist));
    }
}
