using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Users;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Users;
using HotelManagement.Tests.TestHelpers;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Tests.Services.Users;

public class UserServiceTests
{
    private static readonly CurrentUser AdminCaller = new(1, "admin@nileview.example", Roles.Admin);

    private static (UserService Service, AppDbContext Db) CreateSut()
    {
        var db = TestDb.CreateInMemoryContext();
        var clock = new FakeClock();
        var hasher = new PasswordHasher<User>();
        var service = new UserService(db, clock, hasher);
        return (service, db);
    }

    // TC-USR-01*
    [Fact]
    public async Task CreateStaffAsync_ReceptionistRole_SavesUserWithHashAndRole()
    {
        // Arrange
        var (service, db) = CreateSut();
        var request = new CreateStaffRequest
        {
            FullName = "Sara Youssef",
            Email = "sara@nileview.example",
            Password = "Hotel#12345",
            Phone = "0100 000 0002",
            Role = UserRole.Receptionist
        };

        // Act
        var result = await service.CreateStaffAsync(request);

        // Assert
        var saved = await db.Users.SingleAsync();
        Assert.Equal(UserRole.Receptionist, result.Role);
        Assert.Equal(UserRole.Receptionist, saved.Role);
        Assert.NotEqual("Hotel#12345", saved.PasswordHash);
    }

    // TC-USR-02*
    [Fact]
    public async Task CreateStaffAsync_AdminRole_SavesAdminUser()
    {
        // Arrange
        var (service, _) = CreateSut();
        var request = new CreateStaffRequest
        {
            FullName = "Second Admin",
            Email = "admin2@nileview.example",
            Password = "Hotel#12345",
            Role = UserRole.Admin
        };

        // Act
        var result = await service.CreateStaffAsync(request);

        // Assert
        Assert.Equal(UserRole.Admin, result.Role);
    }

    // TC-USR-03*
    [Fact]
    public async Task CreateStaffAsync_GuestRole_ThrowsValidationException()
    {
        // Arrange
        var (service, _) = CreateSut();
        var request = new CreateStaffRequest
        {
            FullName = "Not Staff",
            Email = "guest@example.com",
            Password = "Hotel#12345",
            Role = UserRole.Guest
        };

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => service.CreateStaffAsync(request));
        Assert.NotNull(ex.Errors);
        Assert.True(ex.Errors!.ContainsKey("role"));
    }

    // TC-USR-04*
    [Fact]
    public async Task CreateStaffAsync_DuplicateEmail_ThrowsConflictException()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.Add(TestData.CreateUser(email: "sara@nileview.example", role: UserRole.Receptionist));
        await db.SaveChangesAsync();

        var request = new CreateStaffRequest
        {
            FullName = "Sara Duplicate",
            Email = "SARA@NILEVIEW.EXAMPLE",
            Password = "Hotel#12345",
            Role = UserRole.Receptionist
        };

        // Act & Assert
        await Assert.ThrowsAsync<ConflictException>(() => service.CreateStaffAsync(request));
    }

    // TC-USR-05*
    [Fact]
    public async Task CreateStaffAsync_WeakPassword_ThrowsValidationException()
    {
        // Arrange
        var (service, _) = CreateSut();
        var request = new CreateStaffRequest
        {
            FullName = "Omar Khaled",
            Email = "omar@nileview.example",
            Password = "weak",
            Role = UserRole.Receptionist
        };

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CreateStaffAsync(request));
    }

    // TC-USR-06*
    [Fact]
    public async Task UpdateAsync_ValidFullNameAndPhone_UpdatesFieldsAndKeepsEmailUnchanged()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.Add(TestData.CreateUser(id: 2, fullName: "Old Name", email: "sara@nileview.example", role: UserRole.Receptionist));
        await db.SaveChangesAsync();

        // Act
        var result = await service.UpdateAsync(2, new UpdateUserRequest
        {
            FullName = "Sara Updated",
            Phone = "0100 999 8888",
            Role = UserRole.Receptionist,
            IsActive = true
        }, AdminCaller);

        // Assert
        Assert.Equal("Sara Updated", result.FullName);
        Assert.Equal("0100 999 8888", result.Phone);
        Assert.Equal("sara@nileview.example", result.Email);
    }

    // TC-USR-07*
    [Fact]
    public async Task UpdateAsync_PromoteReceptionistToAdmin_ChangesRole()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.Add(TestData.CreateUser(id: 2, email: "sara@nileview.example", role: UserRole.Receptionist));
        await db.SaveChangesAsync();

        // Act
        var result = await service.UpdateAsync(2, new UpdateUserRequest
        {
            FullName = "Sara Youssef",
            Role = UserRole.Admin,
            IsActive = true
        }, AdminCaller);

        // Assert
        Assert.Equal(UserRole.Admin, result.Role);
    }

    // TC-USR-08*
    [Fact]
    public async Task UpdateAsync_NonExistentId_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.UpdateAsync(999, new UpdateUserRequest
        {
            FullName = "Nobody",
            Role = UserRole.Receptionist,
            IsActive = true
        }, AdminCaller));
    }

    // TC-USR-09*
    [Fact]
    public async Task UpdateAsync_AdminDeactivatesSelf_ThrowsValidationException()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.Add(TestData.CreateUser(id: 1, email: "admin@nileview.example", role: UserRole.Admin));
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.UpdateAsync(1, new UpdateUserRequest
        {
            FullName = "Nour Hassan",
            Role = UserRole.Admin,
            IsActive = false
        }, AdminCaller));
    }

    // TC-USR-10*
    [Fact]
    public async Task UpdateAsync_AdminRemovesOwnAdminRole_ThrowsValidationException()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.Add(TestData.CreateUser(id: 1, email: "admin@nileview.example", role: UserRole.Admin));
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.UpdateAsync(1, new UpdateUserRequest
        {
            FullName = "Nour Hassan",
            Role = UserRole.Receptionist,
            IsActive = true
        }, AdminCaller));
    }

    // TC-USR-11*
    [Fact]
    public async Task UpdateAsync_ChangeGuestToStaffRole_ThrowsValidationException()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.Add(TestData.CreateUser(id: 4, email: "mona@example.com", role: UserRole.Guest));
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.UpdateAsync(4, new UpdateUserRequest
        {
            FullName = "Mona Adel",
            Role = UserRole.Receptionist,
            IsActive = true
        }, AdminCaller));
    }

    // TC-USR-12*
    [Fact]
    public async Task UpdateAsync_DeactivateAnotherUser_SetsIsActiveFalse()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.Add(TestData.CreateUser(id: 2, email: "sara@nileview.example", role: UserRole.Receptionist, isActive: true));
        await db.SaveChangesAsync();

        // Act
        var result = await service.UpdateAsync(2, new UpdateUserRequest
        {
            FullName = "Sara Youssef",
            Role = UserRole.Receptionist,
            IsActive = false
        }, AdminCaller);

        // Assert
        Assert.False(result.IsActive);
    }

    // TC-USR-13
    [Fact]
    public async Task UpdateAsync_ReactivateUser_SetsIsActiveTrue()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.Add(TestData.CreateUser(id: 2, email: "sara@nileview.example", role: UserRole.Receptionist, isActive: false));
        await db.SaveChangesAsync();

        // Act
        var result = await service.UpdateAsync(2, new UpdateUserRequest
        {
            FullName = "Sara Youssef",
            Role = UserRole.Receptionist,
            IsActive = true
        }, AdminCaller);

        // Assert
        Assert.True(result.IsActive);
    }

    // TC-USR-14*
    [Fact]
    public async Task ListAsync_FilterByRole_ReturnsOnlyMatchingRole()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.AddRange(
            TestData.CreateUser(id: 1, email: "a@nileview.example", role: UserRole.Admin),
            TestData.CreateUser(id: 2, email: "r@nileview.example", role: UserRole.Receptionist),
            TestData.CreateUser(id: 3, email: "g@example.com", role: UserRole.Guest));
        await db.SaveChangesAsync();

        // Act
        var result = await service.ListAsync(UserRole.Receptionist, null);

        // Assert
        var user = Assert.Single(result);
        Assert.Equal(UserRole.Receptionist, user.Role);
    }

    // TC-USR-15
    [Fact]
    public async Task ListAsync_FilterByIsActive_ReturnsOnlyMatchingUsers()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.AddRange(
            TestData.CreateUser(id: 1, email: "active@example.com", isActive: true),
            TestData.CreateUser(id: 2, email: "inactive@example.com", isActive: false));
        await db.SaveChangesAsync();

        // Act
        var result = await service.ListAsync(null, false);

        // Assert
        var user = Assert.Single(result);
        Assert.Equal("inactive@example.com", user.Email);
    }

    // TC-USR-16
    [Fact]
    public async Task DeleteAsync_GuestWithoutBookingsOrOtps_RemovesUserAndTransientOtps()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.Add(TestData.CreateUser(id: 10, email: "guest@example.com", role: UserRole.Guest));
        db.EmailOtps.Add(new EmailOtp
        {
            UserId = 10,
            Email = "guest@example.com",
            Purpose = OtpPurpose.AccountVerification,
            CodeHash = "hash",
            CodeSalt = "salt",
            CreatedAt = new DateTime(2026, 12, 1, 10, 0, 0),
            ExpiresAt = new DateTime(2026, 12, 1, 10, 15, 0)
        });
        await db.SaveChangesAsync();

        // Act
        await service.DeleteAsync(10, AdminCaller);

        // Assert
        Assert.Empty(await db.Users.ToListAsync());
        Assert.Empty(await db.EmailOtps.ToListAsync());
    }

    // TC-USR-17
    [Fact]
    public async Task DeleteAsync_StaffWithoutAuditRecords_RemovesUser()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.AddRange(
            TestData.CreateUser(id: 1, email: "admin@nileview.example", role: UserRole.Admin),
            TestData.CreateUser(id: 2, email: "sara@nileview.example", role: UserRole.Receptionist));
        await db.SaveChangesAsync();

        // Act
        await service.DeleteAsync(2, AdminCaller);

        // Assert
        var remaining = await db.Users.SingleAsync();
        Assert.Equal(1, remaining.Id);
    }

    // TC-USR-18
    [Fact]
    public async Task DeleteAsync_NonExistentUser_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.DeleteAsync(999, AdminCaller));
    }

    // TC-USR-19
    [Fact]
    public async Task DeleteAsync_AdminDeletesSelf_ThrowsValidationException()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.Add(TestData.CreateUser(id: 1, email: "admin@nileview.example", role: UserRole.Admin));
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.DeleteAsync(1, AdminCaller));
        Assert.Single(await db.Users.ToListAsync());
    }

    // TC-USR-20
    [Fact]
    public async Task DeleteAsync_UserWithHistoricalRoomReservation_ThrowsConflictAndPreservesUser()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.Add(TestData.CreateUser(id: 4, email: "mona@example.com", role: UserRole.Guest));
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomTypeId: 1));
        db.Reservations.Add(new Reservation
        {
            Id = 1,
            ReservationCode = "HTL-HIST01",
            GuestUserId = 4,
            RoomId = 1,
            CheckInDate = new DateOnly(2026, 10, 1),
            CheckOutDate = new DateOnly(2026, 10, 3),
            NumberOfGuests = 1,
            NightlyRate = 1000m,
            TotalPrice = 2000m,
            Status = ReservationStatus.CheckedOut,
            CreatedAt = new DateTime(2026, 10, 1, 12, 0, 0)
        });
        await db.SaveChangesAsync();

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ConflictException>(() => service.DeleteAsync(4, AdminCaller));
        Assert.Contains("room reservations", ex.Message, StringComparison.OrdinalIgnoreCase);
        Assert.Single(await db.Users.ToListAsync());
    }

    // TC-USR-21
    [Fact]
    public async Task DeleteAsync_UserWithDiningReservation_ThrowsConflictAndPreservesUser()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.Add(TestData.CreateUser(id: 4, email: "mona@example.com", role: UserRole.Guest));
        db.DiningReservations.Add(new DiningReservation
        {
            Id = 1,
            ReservationCode = "DIN-HIST01",
            VenueId = "al-nile-terrace",
            VenueName = "Al-Nile Terrace",
            GuestUserId = 4,
            GuestName = "Mona",
            ReservationDate = new DateOnly(2026, 10, 2),
            ReservationTime = "20:00",
            PartySize = 2,
            Status = DiningReservationStatus.Completed,
            CreatedAt = new DateTime(2026, 10, 1, 12, 0, 0)
        });
        await db.SaveChangesAsync();

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ConflictException>(() => service.DeleteAsync(4, AdminCaller));
        Assert.Contains("dining reservations", ex.Message, StringComparison.OrdinalIgnoreCase);
        Assert.Single(await db.Users.ToListAsync());
    }

    // TC-USR-22
    [Fact]
    public async Task DeleteAsync_StaffWithRecordedPayments_ThrowsConflictAndPreservesUser()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.AddRange(
            TestData.CreateUser(id: 2, email: "sara@nileview.example", role: UserRole.Receptionist),
            TestData.CreateUser(id: 4, email: "mona@example.com", role: UserRole.Guest));
        db.RoomTypes.Add(TestData.CreateRoomType(id: 1));
        db.Rooms.Add(TestData.CreateRoom(id: 1, roomTypeId: 1));
        db.Reservations.Add(new Reservation
        {
            Id = 1,
            ReservationCode = "HTL-PAY01",
            GuestUserId = 4,
            RoomId = 1,
            CheckInDate = new DateOnly(2026, 12, 1),
            CheckOutDate = new DateOnly(2026, 12, 2),
            NumberOfGuests = 1,
            NightlyRate = 1000m,
            TotalPrice = 1000m,
            Status = ReservationStatus.CheckedIn,
            CreatedAt = new DateTime(2026, 12, 1, 10, 0, 0)
        });
        db.Payments.Add(new Payment
        {
            Id = 1,
            ReservationId = 1,
            Amount = 500m,
            Method = PaymentMethod.Cash,
            PaidAt = new DateTime(2026, 12, 1, 11, 0, 0),
            RecordedByUserId = 2
        });
        await db.SaveChangesAsync();

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ConflictException>(() => service.DeleteAsync(2, AdminCaller));
        Assert.Contains("payment audit", ex.Message, StringComparison.OrdinalIgnoreCase);
        Assert.NotNull(await db.Users.FirstOrDefaultAsync(u => u.Id == 2));
    }
}
