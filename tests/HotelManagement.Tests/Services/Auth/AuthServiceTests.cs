using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Auth;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Auth;
using HotelManagement.Tests.TestHelpers;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Moq;

namespace HotelManagement.Tests.Services.Auth;

public class AuthServiceTests
{
    private static (AuthService Service, AppDbContext Db, Mock<ITokenService> TokenMock, PasswordHasher<User> Hasher) CreateSut()
    {
        var db = TestDb.CreateInMemoryContext();
        var tokenMock = new Mock<ITokenService>();
        tokenMock.Setup(t => t.CreateToken(It.IsAny<User>())).Returns("fake-jwt-token");
        var clock = new FakeClock();
        var hasher = new PasswordHasher<User>();
        var service = new AuthService(db, tokenMock.Object, clock, hasher);
        return (service, db, tokenMock, hasher);
    }

    // TC-AUTH-01*
    [Fact]
    public async Task RegisterAsync_ValidData_CreatesGuestHashesPasswordAndReturnsToken()
    {
        // Arrange
        var (service, db, tokenMock, _) = CreateSut();
        var request = new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "mona@example.com",
            Password = "Hotel#12345",
            Phone = "0100 000 0005"
        };

        // Act
        var result = await service.RegisterAsync(request);

        // Assert
        var saved = await db.Users.SingleAsync();
        Assert.Equal("fake-jwt-token", result.Token);
        Assert.Equal("mona@example.com", result.User.Email);
        Assert.NotEqual("Hotel#12345", saved.PasswordHash);
        Assert.False(string.IsNullOrWhiteSpace(saved.PasswordHash));
        tokenMock.Verify(t => t.CreateToken(It.Is<User>(u => u.Email == "mona@example.com")), Times.Once);
    }

    // TC-AUTH-02*
    [Fact]
    public async Task RegisterAsync_ValidData_AlwaysAssignsGuestRole()
    {
        // Arrange
        var (service, db, _, _) = CreateSut();
        var request = new RegisterRequest
        {
            FullName = "Guest User",
            Email = "guest@example.com",
            Password = "Hotel#12345"
        };

        // Act
        var result = await service.RegisterAsync(request);

        // Assert
        var saved = await db.Users.SingleAsync();
        Assert.Equal(UserRole.Guest, result.User.Role);
        Assert.Equal(UserRole.Guest, saved.Role);
    }

    // TC-AUTH-03*
    [Fact]
    public async Task RegisterAsync_ExistingEmailDifferentCase_ThrowsConflictException()
    {
        // Arrange
        var (service, db, _, hasher) = CreateSut();
        var existing = TestData.CreateUser(email: "mona@example.com");
        existing.PasswordHash = hasher.HashPassword(existing, "Hotel#12345");
        db.Users.Add(existing);
        await db.SaveChangesAsync();

        var request = new RegisterRequest
        {
            FullName = "Mona Two",
            Email = "MONA@EXAMPLE.COM",
            Password = "Hotel#12345"
        };

        // Act & Assert
        await Assert.ThrowsAsync<ConflictException>(() => service.RegisterAsync(request));
    }

    // TC-AUTH-04*
    [Fact]
    public async Task RegisterAsync_EmailWithSpacesAndCapitals_SavesTrimmedLowerCase()
    {
        // Arrange
        var (service, db, _, _) = CreateSut();
        var request = new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "  Mona.Adel@Example.COM  ",
            Password = "Hotel#12345"
        };

        // Act
        var result = await service.RegisterAsync(request);

        // Assert
        var saved = await db.Users.SingleAsync();
        Assert.Equal("mona.adel@example.com", saved.Email);
        Assert.Equal("mona.adel@example.com", result.User.Email);
    }

    // TC-AUTH-05*
    [Fact]
    public async Task RegisterAsync_PasswordWithoutDigit_ThrowsValidationException()
    {
        // Arrange
        var (service, _, _, _) = CreateSut();
        var request = new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "mona@example.com",
            Password = "OnlyLettersHere"
        };

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => service.RegisterAsync(request));
        Assert.NotNull(ex.Errors);
        Assert.True(ex.Errors!.ContainsKey("password"));
    }

    // TC-AUTH-06*
    [Fact]
    public async Task RegisterAsync_PasswordShorterThan8Chars_ThrowsValidationException()
    {
        // Arrange
        var (service, _, _, _) = CreateSut();
        var request = new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "mona@example.com",
            Password = "Abc123"
        };

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => service.RegisterAsync(request));
        Assert.NotNull(ex.Errors);
        Assert.True(ex.Errors!.ContainsKey("password"));
    }

    // TC-AUTH-07*
    [Fact]
    public async Task LoginAsync_CorrectEmailAndPassword_ReturnsTokenFromTokenService()
    {
        // Arrange
        var (service, db, tokenMock, hasher) = CreateSut();
        var user = TestData.CreateUser(id: 5, email: "mona@example.com", role: UserRole.Guest);
        user.PasswordHash = hasher.HashPassword(user, "Hotel#12345");
        db.Users.Add(user);
        await db.SaveChangesAsync();

        // Act
        var result = await service.LoginAsync(new LoginRequest
        {
            Email = "mona@example.com",
            Password = "Hotel#12345"
        });

        // Assert
        Assert.Equal("fake-jwt-token", result.Token);
        Assert.Equal(5, result.User.Id);
        tokenMock.Verify(t => t.CreateToken(It.Is<User>(u => u.Id == 5)), Times.Once);
    }

    // TC-AUTH-08* & TC-AUTH-09*
    [Fact]
    public async Task LoginAsync_WrongPassword_ThrowsUnauthorizedWithSameMessageAsUnknownEmail()
    {
        // Arrange
        var (service, db, _, hasher) = CreateSut();
        var user = TestData.CreateUser(email: "mona@example.com");
        user.PasswordHash = hasher.HashPassword(user, "Hotel#12345");
        db.Users.Add(user);
        await db.SaveChangesAsync();

        // Act
        var wrongPassEx = await Assert.ThrowsAsync<UnauthorizedException>(() =>
            service.LoginAsync(new LoginRequest { Email = "mona@example.com", Password = "WrongPassword1" }));

        var unknownEmailEx = await Assert.ThrowsAsync<UnauthorizedException>(() =>
            service.LoginAsync(new LoginRequest { Email = "nobody@example.com", Password = "WrongPassword1" }));

        // Assert
        Assert.Equal(unknownEmailEx.Message, wrongPassEx.Message);
    }

    // TC-AUTH-09*
    [Fact]
    public async Task LoginAsync_UnknownEmail_ThrowsUnauthorizedException()
    {
        // Arrange
        var (service, _, _, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            service.LoginAsync(new LoginRequest { Email = "missing@example.com", Password = "Hotel#12345" }));
    }

    // TC-AUTH-10*
    [Fact]
    public async Task LoginAsync_DeactivatedUserWithCorrectPassword_ThrowsForbiddenException()
    {
        // Arrange
        var (service, db, _, hasher) = CreateSut();
        var user = TestData.CreateUser(email: "inactive@example.com", isActive: false);
        user.PasswordHash = hasher.HashPassword(user, "Hotel#12345");
        db.Users.Add(user);
        await db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            service.LoginAsync(new LoginRequest { Email = "inactive@example.com", Password = "Hotel#12345" }));
    }

    // TC-AUTH-11*
    [Fact]
    public async Task LoginAsync_EmailInDifferentLetterCase_Succeeds()
    {
        // Arrange
        var (service, db, _, hasher) = CreateSut();
        var user = TestData.CreateUser(email: "mona@example.com");
        user.PasswordHash = hasher.HashPassword(user, "Hotel#12345");
        db.Users.Add(user);
        await db.SaveChangesAsync();

        // Act
        var result = await service.LoginAsync(new LoginRequest
        {
            Email = "  MONA@EXAMPLE.COM ",
            Password = "Hotel#12345"
        });

        // Assert
        Assert.Equal("mona@example.com", result.User.Email);
        Assert.Equal("fake-jwt-token", result.Token);
    }

    // TC-AUTH-12*
    [Fact]
    public async Task GetMeAsync_ExistingUserId_ReturnsUserDtoWithoutPasswordData()
    {
        // Arrange
        var (service, db, _, _) = CreateSut();
        var user = TestData.CreateUser(id: 7, fullName: "Mona Adel", email: "mona@example.com", role: UserRole.Guest);
        db.Users.Add(user);
        await db.SaveChangesAsync();

        // Act
        var result = await service.GetMeAsync(7);

        // Assert
        Assert.Equal(7, result.Id);
        Assert.Equal("Mona Adel", result.FullName);
        Assert.Equal("mona@example.com", result.Email);
        Assert.Null(typeof(HotelManagement.Api.Dtos.Users.UserDto).GetProperty("PasswordHash"));
    }

    // TC-AUTH-13*
    [Fact]
    public async Task GetMeAsync_NonExistentUserId_ThrowsNotFoundException()
    {
        // Arrange
        var (service, _, _, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => service.GetMeAsync(999));
    }
}
