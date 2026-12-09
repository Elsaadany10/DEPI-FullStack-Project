using System.Text.RegularExpressions;
using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Auth;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Auth;
using HotelManagement.Api.Services.Email;
using HotelManagement.Tests.TestHelpers;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using Moq;

namespace HotelManagement.Tests.Services.Auth;

public class AuthServiceTests
{
    private sealed class SutBundle
    {
        public required AuthService Service { get; init; }
        public required AppDbContext Db { get; init; }
        public required FakeClock Clock { get; init; }
        public required Mock<ITokenService> TokenMock { get; init; }
        public required Mock<IEmailSender> EmailMock { get; init; }
        public required PasswordHasher<User> Hasher { get; init; }
        public string? LastSentCode { get; set; }
    }

    private static SutBundle CreateSut(bool isDevelopment = true, string? smtpHost = null)
    {
        var db = TestDb.CreateInMemoryContext();
        var tokenMock = new Mock<ITokenService>();
        tokenMock.Setup(t => t.CreateToken(It.IsAny<User>())).Returns("fake-jwt-token");
        var clock = new FakeClock();
        var hasher = new PasswordHasher<User>();

        var emailMock = new Mock<IEmailSender>();
        var bundleRef = new StrongBox<SutBundle>();
        emailMock
            .Setup(e => e.SendAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .Callback<string, string, string, string, CancellationToken>((_, _, _, plainBody, _) =>
            {
                var match = Regex.Match(plainBody, @"\b(\d{6})\b");
                if (match.Success && bundleRef.Value is not null)
                {
                    bundleRef.Value.LastSentCode = match.Groups[1].Value;
                }
            })
            .Returns(Task.CompletedTask);

        var envMock = new Mock<IHostEnvironment>();
        envMock.Setup(e => e.EnvironmentName).Returns(isDevelopment ? Environments.Development : Environments.Production);

        var emailOptions = Options.Create(new EmailSettings { SmtpHost = smtpHost });
        var otpService = new OtpService(db, clock, emailMock.Object, emailOptions, envMock.Object);
        var service = new AuthService(db, tokenMock.Object, clock, hasher, otpService);

        var bundle = new SutBundle
        {
            Service = service,
            Db = db,
            Clock = clock,
            TokenMock = tokenMock,
            EmailMock = emailMock,
            Hasher = hasher
        };
        bundleRef.Value = bundle;
        return bundle;
    }

    private sealed class StrongBox<T> where T : class
    {
        public T? Value { get; set; }
    }

    // TC-AUTH-01*
    [Fact]
    public async Task RegisterAsync_ValidData_CreatesUnverifiedGuestHashesPasswordAndDispatchesOtp()
    {
        // Arrange
        var sut = CreateSut();
        var request = new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "mona@example.com",
            Password = "Hotel#12345",
            Phone = "0100 000 0005"
        };

        // Act
        var result = await sut.Service.RegisterAsync(request);

        // Assert
        var saved = await sut.Db.Users.SingleAsync();
        Assert.True(result.RequiresVerification);
        Assert.False(saved.IsEmailVerified);
        Assert.Equal(string.Empty, result.Token);
        Assert.Equal("mona@example.com", result.User.Email);
        Assert.NotEqual("Hotel#12345", saved.PasswordHash);
        Assert.False(string.IsNullOrWhiteSpace(saved.PasswordHash));
        Assert.NotNull(sut.LastSentCode);
        Assert.Matches(@"^\d{6}$", sut.LastSentCode);
        sut.TokenMock.Verify(t => t.CreateToken(It.IsAny<User>()), Times.Never);
        sut.EmailMock.Verify(
            e => e.SendAsync("mona@example.com", It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Once);
    }

    // TC-AUTH-02*
    [Fact]
    public async Task RegisterAsync_ValidData_AlwaysAssignsGuestRole()
    {
        // Arrange
        var sut = CreateSut();
        var request = new RegisterRequest
        {
            FullName = "Guest User",
            Email = "guest@example.com",
            Password = "Hotel#12345"
        };

        // Act
        var result = await sut.Service.RegisterAsync(request);

        // Assert
        var saved = await sut.Db.Users.SingleAsync();
        Assert.Equal(UserRole.Guest, result.User.Role);
        Assert.Equal(UserRole.Guest, saved.Role);
    }

    // TC-AUTH-03*
    [Fact]
    public async Task RegisterAsync_ExistingEmailDifferentCase_ThrowsConflictException()
    {
        // Arrange
        var sut = CreateSut();
        var existing = TestData.CreateUser(email: "mona@example.com");
        existing.PasswordHash = sut.Hasher.HashPassword(existing, "Hotel#12345");
        sut.Db.Users.Add(existing);
        await sut.Db.SaveChangesAsync();

        var request = new RegisterRequest
        {
            FullName = "Mona Two",
            Email = "MONA@EXAMPLE.COM",
            Password = "Hotel#12345"
        };

        // Act & Assert
        await Assert.ThrowsAsync<ConflictException>(() => sut.Service.RegisterAsync(request));
    }

    // TC-AUTH-04*
    [Fact]
    public async Task RegisterAsync_EmailWithSpacesAndCapitals_SavesTrimmedLowerCase()
    {
        // Arrange
        var sut = CreateSut();
        var request = new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "  Mona.Adel@Example.COM  ",
            Password = "Hotel#12345"
        };

        // Act
        var result = await sut.Service.RegisterAsync(request);

        // Assert
        var saved = await sut.Db.Users.SingleAsync();
        Assert.Equal("mona.adel@example.com", saved.Email);
        Assert.Equal("mona.adel@example.com", result.User.Email);
    }

    // TC-AUTH-05*
    [Fact]
    public async Task RegisterAsync_PasswordWithoutDigit_ThrowsValidationException()
    {
        // Arrange
        var sut = CreateSut();
        var request = new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "mona@example.com",
            Password = "OnlyLettersHere"
        };

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => sut.Service.RegisterAsync(request));
        Assert.NotNull(ex.Errors);
        Assert.True(ex.Errors!.ContainsKey("password"));
    }

    // TC-AUTH-06*
    [Fact]
    public async Task RegisterAsync_PasswordShorterThan8Chars_ThrowsValidationException()
    {
        // Arrange
        var sut = CreateSut();
        var request = new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "mona@example.com",
            Password = "Abc123"
        };

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => sut.Service.RegisterAsync(request));
        Assert.NotNull(ex.Errors);
        Assert.True(ex.Errors!.ContainsKey("password"));
    }

    [Theory]
    [InlineData("42314324")]
    [InlineData("12345")]
    [InlineData("A")]
    [InlineData("Mona 123")]
    [InlineData("@#$%")]
    public async Task RegisterAsync_InvalidFullName_ThrowsValidationException(string invalidName)
    {
        // Arrange
        var sut = CreateSut();
        var request = new RegisterRequest
        {
            FullName = invalidName,
            Email = "mona@example.com",
            Password = "Hotel#12345"
        };

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => sut.Service.RegisterAsync(request));
        Assert.NotNull(ex.Errors);
        Assert.True(ex.Errors!.ContainsKey("fullName"));
    }

    [Theory]
    [InlineData("محمد أحمد")]
    [InlineData("O'Connor-Smith")]
    public async Task RegisterAsync_ArabicAndEnglishValidNames_Succeeds(string validName)
    {
        // Arrange
        var sut = CreateSut();
        var request = new RegisterRequest
        {
            FullName = validName,
            Email = "guest.name@example.com",
            Password = "Hotel#12345"
        };

        // Act
        var result = await sut.Service.RegisterAsync(request);

        // Assert
        Assert.Equal(validName, result.User.FullName);
    }

    [Theory]
    [InlineData("moaf@yahoo")]
    [InlineData("user@localhost")]
    [InlineData("not-an-email")]
    [InlineData("user@domain.c")]
    public async Task RegisterAsync_IncompleteEmailWithoutValidTld_ThrowsValidationException(string invalidEmail)
    {
        // Arrange
        var sut = CreateSut();
        var request = new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = invalidEmail,
            Password = "Hotel#12345"
        };

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => sut.Service.RegisterAsync(request));
        Assert.NotNull(ex.Errors);
        Assert.True(ex.Errors!.ContainsKey("email"));
    }

    [Theory]
    [InlineData("123")]
    [InlineData("-------")]
    [InlineData("abc1234567")]
    public async Task RegisterAsync_InvalidPhoneFormat_ThrowsValidationException(string invalidPhone)
    {
        // Arrange
        var sut = CreateSut();
        var request = new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "mona@example.com",
            Password = "Hotel#12345",
            Phone = invalidPhone
        };

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => sut.Service.RegisterAsync(request));
        Assert.NotNull(ex.Errors);
        Assert.True(ex.Errors!.ContainsKey("phone"));
    }

    [Fact]
    public async Task OtpStorage_NeverStoresPlaintextCodeInDatabase()
    {
        // Arrange
        var sut = CreateSut();
        await sut.Service.RegisterAsync(new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "mona@example.com",
            Password = "Hotel#12345"
        });

        // Assert
        var otp = await sut.Db.EmailOtps.SingleAsync();
        Assert.NotEqual(sut.LastSentCode, otp.CodeHash);
        Assert.DoesNotContain(sut.LastSentCode!, otp.CodeHash);
        Assert.False(string.IsNullOrWhiteSpace(otp.CodeSalt));
        Assert.Equal(OtpPurpose.AccountVerification, otp.Purpose);
    }

    [Fact]
    public async Task VerifyEmailAsync_ValidOtp_MarksVerifiedAndReturnsJwtToken()
    {
        // Arrange
        var sut = CreateSut();
        await sut.Service.RegisterAsync(new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "mona@example.com",
            Password = "Hotel#12345"
        });

        // Act
        var verifyResult = await sut.Service.VerifyEmailAsync(new VerifyEmailRequest
        {
            Email = "mona@example.com",
            Code = sut.LastSentCode!
        });

        // Assert
        var saved = await sut.Db.Users.SingleAsync();
        Assert.True(saved.IsEmailVerified);
        Assert.True(verifyResult.User.IsEmailVerified);
        Assert.False(verifyResult.RequiresVerification);
        Assert.Equal("fake-jwt-token", verifyResult.Token);
        sut.TokenMock.Verify(t => t.CreateToken(It.Is<User>(u => u.Email == "mona@example.com")), Times.Once);
    }

    [Fact]
    public async Task LoginAsync_UnverifiedUser_ThrowsForbiddenException()
    {
        // Arrange
        var sut = CreateSut();
        await sut.Service.RegisterAsync(new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "mona@example.com",
            Password = "Hotel#12345"
        });

        // Act & Assert
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            sut.Service.LoginAsync(new LoginRequest { Email = "mona@example.com", Password = "Hotel#12345" }));
    }

    [Fact]
    public async Task VerifyEmailAsync_ExpiredOtp_ThrowsValidationException()
    {
        // Arrange
        var sut = CreateSut();
        await sut.Service.RegisterAsync(new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "mona@example.com",
            Password = "Hotel#12345"
        });

        // Advance past 10-minute OTP window
        sut.Clock.Now = sut.Clock.Now.AddMinutes(11);

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => sut.Service.VerifyEmailAsync(new VerifyEmailRequest
        {
            Email = "mona@example.com",
            Code = sut.LastSentCode!
        }));
    }

    [Fact]
    public async Task VerifyEmailAsync_WrongCodeExceedingMaxAttempts_LocksOtp()
    {
        // Arrange
        var sut = CreateSut();
        await sut.Service.RegisterAsync(new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "mona@example.com",
            Password = "Hotel#12345"
        });
        var realCode = sut.LastSentCode!;
        var wrongCode = realCode == "000000" ? "111111" : "000000";

        // Act: 5 failed attempts lock the OTP
        for (var i = 0; i < OtpService.DefaultMaxAttempts; i++)
        {
            await Assert.ThrowsAsync<ValidationException>(() => sut.Service.VerifyEmailAsync(new VerifyEmailRequest
            {
                Email = "mona@example.com",
                Code = wrongCode
            }));
        }

        // Assert: even the real code is now rejected because the OTP is consumed/locked
        await Assert.ThrowsAsync<ValidationException>(() => sut.Service.VerifyEmailAsync(new VerifyEmailRequest
        {
            Email = "mona@example.com",
            Code = realCode
        }));
    }

    [Fact]
    public async Task ResendVerificationOtpAsync_InvalidatesOldOtpAndSendsNewCode()
    {
        // Arrange
        var sut = CreateSut();
        await sut.Service.RegisterAsync(new RegisterRequest
        {
            FullName = "Mona Adel",
            Email = "mona@example.com",
            Password = "Hotel#12345"
        });
        var firstCode = sut.LastSentCode!;

        // Act
        await sut.Service.ResendVerificationOtpAsync(new ResendOtpRequest { Email = "mona@example.com" });
        var secondCode = sut.LastSentCode!;

        // Assert
        var otps = await sut.Db.EmailOtps.OrderBy(o => o.Id).ToListAsync();
        Assert.Equal(2, otps.Count);
        Assert.NotNull(otps[0].ConsumedAt);
        Assert.Null(otps[1].ConsumedAt);
        if (firstCode != secondCode)
        {
            await Assert.ThrowsAsync<ValidationException>(() => sut.Service.VerifyEmailAsync(new VerifyEmailRequest
            {
                Email = "mona@example.com",
                Code = firstCode
            }));
        }
        var verified = await sut.Service.VerifyEmailAsync(new VerifyEmailRequest
        {
            Email = "mona@example.com",
            Code = secondCode
        });
        Assert.True(verified.User.IsEmailVerified);
    }

    [Fact]
    public async Task ChangePasswordAsync_ValidCurrentAndNewPassword_UpdatesPasswordHash()
    {
        // Arrange
        var sut = CreateSut();
        var user = TestData.CreateUser(id: 5, email: "mona@example.com");
        user.PasswordHash = sut.Hasher.HashPassword(user, "Hotel#12345");
        sut.Db.Users.Add(user);
        await sut.Db.SaveChangesAsync();

        // Act
        await sut.Service.ChangePasswordAsync(5, new ChangePasswordRequest
        {
            CurrentPassword = "Hotel#12345",
            NewPassword = "NewPassword#99"
        });

        // Assert
        var login = await sut.Service.LoginAsync(new LoginRequest
        {
            Email = "mona@example.com",
            Password = "NewPassword#99"
        });
        Assert.Equal(5, login.User.Id);
    }

    [Fact]
    public async Task ChangePasswordAsync_WrongCurrentPassword_ThrowsValidationException()
    {
        // Arrange
        var sut = CreateSut();
        var user = TestData.CreateUser(id: 5, email: "mona@example.com");
        user.PasswordHash = sut.Hasher.HashPassword(user, "Hotel#12345");
        sut.Db.Users.Add(user);
        await sut.Db.SaveChangesAsync();

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => sut.Service.ChangePasswordAsync(5, new ChangePasswordRequest
        {
            CurrentPassword = "WrongPassword#1",
            NewPassword = "NewPassword#99"
        }));
        Assert.True(ex.Errors!.ContainsKey("currentPassword"));
    }

    [Fact]
    public async Task ChangePasswordAsync_SameAsCurrentPassword_ThrowsValidationException()
    {
        // Arrange
        var sut = CreateSut();
        var user = TestData.CreateUser(id: 5, email: "mona@example.com");
        user.PasswordHash = sut.Hasher.HashPassword(user, "Hotel#12345");
        sut.Db.Users.Add(user);
        await sut.Db.SaveChangesAsync();

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ValidationException>(() => sut.Service.ChangePasswordAsync(5, new ChangePasswordRequest
        {
            CurrentPassword = "Hotel#12345",
            NewPassword = "Hotel#12345"
        }));
        Assert.True(ex.Errors!.ContainsKey("newPassword"));
    }

    [Fact]
    public async Task ForgotAndResetPassword_ValidOtpFlow_UpdatesPasswordAndAllowsLoginWithNewPassword()
    {
        // Arrange
        var sut = CreateSut();
        var user = TestData.CreateUser(id: 8, email: "sara@nileview.example", role: UserRole.Receptionist);
        user.PasswordHash = sut.Hasher.HashPassword(user, "Hotel#12345");
        sut.Db.Users.Add(user);
        await sut.Db.SaveChangesAsync();

        // Act 1: Request password reset OTP
        await sut.Service.ForgotPasswordAsync(new ForgotPasswordRequest { Email = "sara@nileview.example" });
        var code = sut.LastSentCode!;

        // Act 2: Verify OTP (without consuming)
        await sut.Service.VerifyResetOtpAsync(new VerifyResetOtpRequest
        {
            Email = "sara@nileview.example",
            Code = code
        });

        // Act 3: Reset password (consumes OTP)
        await sut.Service.ResetPasswordAsync(new ResetPasswordRequest
        {
            Email = "sara@nileview.example",
            Code = code,
            NewPassword = "ResetPass#2026"
        });

        // Assert: Old password fails, new password works, OTP cannot be reused
        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            sut.Service.LoginAsync(new LoginRequest { Email = "sara@nileview.example", Password = "Hotel#12345" }));

        var login = await sut.Service.LoginAsync(new LoginRequest
        {
            Email = "sara@nileview.example",
            Password = "ResetPass#2026"
        });
        Assert.Equal(8, login.User.Id);

        await Assert.ThrowsAsync<ValidationException>(() => sut.Service.ResetPasswordAsync(new ResetPasswordRequest
        {
            Email = "sara@nileview.example",
            Code = code,
            NewPassword = "AnotherPass#1"
        }));
    }

    [Fact]
    public async Task ForgotPasswordAsync_UnknownEmail_ReturnsGenericSuccessWithoutSendingEmail()
    {
        // Arrange
        var sut = CreateSut();

        // Act
        var response = await sut.Service.ForgotPasswordAsync(new ForgotPasswordRequest { Email = "missing@example.com" });

        // Assert
        Assert.False(string.IsNullOrWhiteSpace(response.Message));
        Assert.Null(response.DevOtpCode);
        sut.EmailMock.Verify(
            e => e.SendAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    // TC-AUTH-07*
    [Fact]
    public async Task LoginAsync_CorrectEmailAndPassword_ReturnsTokenFromTokenService()
    {
        // Arrange
        var sut = CreateSut();
        var user = TestData.CreateUser(id: 5, email: "mona@example.com", role: UserRole.Guest);
        user.PasswordHash = sut.Hasher.HashPassword(user, "Hotel#12345");
        sut.Db.Users.Add(user);
        await sut.Db.SaveChangesAsync();

        // Act
        var result = await sut.Service.LoginAsync(new LoginRequest
        {
            Email = "mona@example.com",
            Password = "Hotel#12345"
        });

        // Assert
        Assert.Equal("fake-jwt-token", result.Token);
        Assert.Equal(5, result.User.Id);
        sut.TokenMock.Verify(t => t.CreateToken(It.Is<User>(u => u.Id == 5)), Times.Once);
    }

    // TC-AUTH-08* & TC-AUTH-09*
    [Fact]
    public async Task LoginAsync_WrongPassword_ThrowsUnauthorizedWithSameMessageAsUnknownEmail()
    {
        // Arrange
        var sut = CreateSut();
        var user = TestData.CreateUser(email: "mona@example.com");
        user.PasswordHash = sut.Hasher.HashPassword(user, "Hotel#12345");
        sut.Db.Users.Add(user);
        await sut.Db.SaveChangesAsync();

        // Act
        var wrongPassEx = await Assert.ThrowsAsync<UnauthorizedException>(() =>
            sut.Service.LoginAsync(new LoginRequest { Email = "mona@example.com", Password = "WrongPassword1" }));

        var unknownEmailEx = await Assert.ThrowsAsync<UnauthorizedException>(() =>
            sut.Service.LoginAsync(new LoginRequest { Email = "nobody@example.com", Password = "WrongPassword1" }));

        // Assert
        Assert.Equal(unknownEmailEx.Message, wrongPassEx.Message);
    }

    // TC-AUTH-09*
    [Fact]
    public async Task LoginAsync_UnknownEmail_ThrowsUnauthorizedException()
    {
        // Arrange
        var sut = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            sut.Service.LoginAsync(new LoginRequest { Email = "missing@example.com", Password = "Hotel#12345" }));
    }

    // TC-AUTH-10*
    [Fact]
    public async Task LoginAsync_DeactivatedUserWithCorrectPassword_ThrowsForbiddenException()
    {
        // Arrange
        var sut = CreateSut();
        var user = TestData.CreateUser(email: "inactive@example.com", isActive: false);
        user.PasswordHash = sut.Hasher.HashPassword(user, "Hotel#12345");
        sut.Db.Users.Add(user);
        await sut.Db.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            sut.Service.LoginAsync(new LoginRequest { Email = "inactive@example.com", Password = "Hotel#12345" }));
    }

    // TC-AUTH-11*
    [Fact]
    public async Task LoginAsync_EmailInDifferentLetterCase_Succeeds()
    {
        // Arrange
        var sut = CreateSut();
        var user = TestData.CreateUser(email: "mona@example.com");
        user.PasswordHash = sut.Hasher.HashPassword(user, "Hotel#12345");
        sut.Db.Users.Add(user);
        await sut.Db.SaveChangesAsync();

        // Act
        var result = await sut.Service.LoginAsync(new LoginRequest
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
        var sut = CreateSut();
        var user = TestData.CreateUser(id: 7, fullName: "Mona Adel", email: "mona@example.com", role: UserRole.Guest);
        sut.Db.Users.Add(user);
        await sut.Db.SaveChangesAsync();

        // Act
        var result = await sut.Service.GetMeAsync(7);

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
        var sut = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() => sut.Service.GetMeAsync(999));
    }
}
