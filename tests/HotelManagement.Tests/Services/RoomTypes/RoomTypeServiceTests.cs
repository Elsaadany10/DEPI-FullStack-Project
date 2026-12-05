using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.RoomTypes;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.RoomTypes;
using HotelManagement.Tests.TestHelpers;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Tests.Services.RoomTypes;

public class RoomTypeServiceTests
{
    private static readonly CurrentUser AdminCaller = new(1, "admin@nileview.example", Roles.Admin);
    private static readonly CurrentUser GuestCaller = new(2, "guest@example.com", Roles.Guest);

    private static (RoomTypeService Service, AppDbContext Db) CreateSut()
    {
        var db = TestDb.CreateInMemoryContext();
        return (new RoomTypeService(db), db);
    }

    // TC-RT-01*
    [Fact]
    public async Task CreateAsync_ValidRoomType_SavesAndReturnsWithId()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act
        var result = await service.CreateAsync(new RoomTypeRequest
        {
            Name = "Double Room",
            Description = "Queen bed",
            PricePerNight = 1200m,
            MaxGuests = 2,
            IsActive = true
        });

        // Assert
        Assert.True(result.Id > 0);
        Assert.Equal("Double Room", result.Name);
        Assert.Equal(1200m, result.PricePerNight);
    }

    // TC-RT-02*
    [Fact]
    public async Task CreateAsync_DuplicateNameDifferentCase_ThrowsConflictException()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, name: "Double Room"));
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ConflictException>(() => service.CreateAsync(new RoomTypeRequest
        {
            Name = "double room",
            PricePerNight = 1200m,
            MaxGuests = 2
        }));
    }

    // TC-RT-03*
    [Theory]
    [InlineData(0)]
    [InlineData(-100)]
    public async Task CreateAsync_ZeroOrNegativePrice_ThrowsValidationException(decimal invalidPrice)
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(new RoomTypeRequest
        {
            Name = "Single Room",
            PricePerNight = invalidPrice,
            MaxGuests = 1
        }));
    }

    // TC-RT-04*
    [Fact]
    public async Task CreateAsync_MaxGuestsZero_ThrowsValidationException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(new RoomTypeRequest
        {
            Name = "Single Room",
            PricePerNight = 800m,
            MaxGuests = 0
        }));
    }

    // TC-RT-05*
    [Fact]
    public async Task UpdateAsync_ValidRequest_UpdatesFields()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, name: "Old Name", pricePerNight: 1000m, maxGuests: 2));
        await db.SaveChangesAsync();

        // Act
        var result = await service.UpdateAsync(1, new RoomTypeRequest
        {
            Name = "Updated Name",
            Description = "Refurbished",
            PricePerNight = 1500m,
            MaxGuests = 3,
            IsActive = true
        });

        // Assert
        Assert.Equal("Updated Name", result.Name);
        Assert.Equal(1500m, result.PricePerNight);
        Assert.Equal(3, result.MaxGuests);
    }

    // TC-RT-06*
    [Fact]
    public async Task UpdateAsync_NameUsedByAnotherType_ThrowsConflictException()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.AddRange(
            TestData.CreateRoomType(id: 1, name: "Single Room"),
            TestData.CreateRoomType(id: 2, name: "Double Room"));
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ConflictException>(() => service.UpdateAsync(2, new RoomTypeRequest
        {
            Name = "Single Room",
            PricePerNight = 1200m,
            MaxGuests = 2
        }));
    }

    // TC-RT-07*
    [Fact]
    public async Task UpdateAsync_KeepingOwnName_Succeeds()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, name: "Double Room", pricePerNight: 1200m, maxGuests: 2));
        await db.SaveChangesAsync();

        // Act
        var result = await service.UpdateAsync(1, new RoomTypeRequest
        {
            Name = "Double Room",
            PricePerNight = 1350m,
            MaxGuests = 2,
            IsActive = true
        });

        // Assert
        Assert.Equal(1350m, result.PricePerNight);
    }

    // TC-RT-08*
    [Fact]
    public async Task UpdateAsync_NonExistentId_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.UpdateAsync(999, new RoomTypeRequest
        {
            Name = "Missing",
            PricePerNight = 1000m,
            MaxGuests = 2
        }));
    }

    // TC-RT-09*
    [Fact]
    public async Task DeactivateAsync_ExistingId_SetsIsActiveFalseWithoutDeletingRow()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1, name: "Presidential", isActive: true));
        await db.SaveChangesAsync();

        // Act
        await service.DeactivateAsync(1);

        // Assert
        var saved = await db.RoomTypes.SingleAsync();
        Assert.False(saved.IsActive);
    }

    // TC-RT-10*
    [Fact]
    public async Task DeactivateAsync_NonExistentId_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.DeactivateAsync(999));
    }

    // TC-RT-11*
    [Fact]
    public async Task ListAsync_PublicCaller_ReturnsOnlyActiveRoomTypes()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.AddRange(
            TestData.CreateRoomType(id: 1, name: "Active", isActive: true),
            TestData.CreateRoomType(id: 2, name: "Inactive", isActive: false));
        await db.SaveChangesAsync();

        // Act
        var result = await service.ListAsync(includeInactive: false, currentUser: null);

        // Assert
        var item = Assert.Single(result);
        Assert.Equal("Active", item.Name);
    }

    // TC-RT-12*
    [Fact]
    public async Task ListAsync_AdminWithIncludeInactive_ReturnsAllTypes()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.AddRange(
            TestData.CreateRoomType(id: 1, name: "Active", isActive: true),
            TestData.CreateRoomType(id: 2, name: "Inactive", isActive: false));
        await db.SaveChangesAsync();

        // Act
        var result = await service.ListAsync(includeInactive: true, currentUser: AdminCaller);

        // Assert
        Assert.Equal(2, result.Count);
    }

    // TC-RT-13*
    [Fact]
    public async Task ListAsync_NonAdminWithIncludeInactive_ExcludesInactiveTypes()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.AddRange(
            TestData.CreateRoomType(id: 1, name: "Active", isActive: true),
            TestData.CreateRoomType(id: 2, name: "Inactive", isActive: false));
        await db.SaveChangesAsync();

        // Act
        var result = await service.ListAsync(includeInactive: true, currentUser: GuestCaller);

        // Assert
        var item = Assert.Single(result);
        Assert.Equal("Active", item.Name);
    }

    // TC-RT-14*
    [Fact]
    public async Task GetByIdAsync_InactiveTypeAsNonAdmin_ThrowsNotFoundException()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.RoomTypes.Add(TestData.CreateRoomType(id: 5, name: "Presidential", isActive: false));
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.GetByIdAsync(5, GuestCaller));
    }

    // TC-RT-15*
    [Fact]
    public async Task UpdateAsync_PriceChangedAfterReservationExists_LeavesReservationPricesUnchanged()
    {
        // Arrange
        var (service, db) = CreateSut();
        var roomType = TestData.CreateRoomType(id: 1, name: "Double Room", pricePerNight: 1200m);
        var room = TestData.CreateRoom(id: 1, roomNumber: "103", roomTypeId: 1);
        var guest = TestData.CreateUser(id: 1);
        var reservation = new Reservation
        {
            Id = 1,
            ReservationCode = "HTL-ABC234",
            GuestUserId = 1,
            RoomId = 1,
            CheckInDate = new DateOnly(2026, 12, 1),
            CheckOutDate = new DateOnly(2026, 12, 4),
            NumberOfGuests = 2,
            NightlyRate = 1200m,
            TotalPrice = 3600m,
            Status = ReservationStatus.Confirmed,
            CreatedAt = new DateTime(2026, 11, 20, 10, 0, 0)
        };
        db.RoomTypes.Add(roomType);
        db.Rooms.Add(room);
        db.Users.Add(guest);
        db.Reservations.Add(reservation);
        await db.SaveChangesAsync();

        // Act
        await service.UpdateAsync(1, new RoomTypeRequest
        {
            Name = "Double Room",
            PricePerNight = 1800m,
            MaxGuests = 2,
            IsActive = true
        });

        // Assert
        var savedReservation = await db.Reservations.AsNoTracking().SingleAsync();
        Assert.Equal(1200m, savedReservation.NightlyRate);
        Assert.Equal(3600m, savedReservation.TotalPrice);
    }
}
