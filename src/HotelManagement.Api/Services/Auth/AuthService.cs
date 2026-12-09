using HotelManagement.Api.Common;
using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Auth;
using HotelManagement.Api.Dtos.Users;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Api.Services.Auth;

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly ITokenService _tokenService;
    private readonly IClock _clock;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly IOtpService _otpService;

    public AuthService(
        AppDbContext db,
        ITokenService tokenService,
        IClock clock,
        IPasswordHasher<User> passwordHasher,
        IOtpService otpService)
    {
        _db = db;
        _tokenService = tokenService;
        _clock = clock;
        _passwordHasher = passwordHasher;
        _otpService = otpService;
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request)
    {
        AccountHelpers.ValidateFullName(request.FullName);
        AccountHelpers.ValidateEmail(request.Email);
        AccountHelpers.ValidatePhone(request.Phone);
        AccountHelpers.ValidatePassword(request.Password);

        // A10: Email is trimmed and stored in lower case.
        var normalizedEmail = AccountHelpers.NormalizeEmail(request.Email);

        // BR-13: Email is unique (case-insensitive).
        var emailExists = await _db.Users
            .AsNoTracking()
            .AnyAsync(u => u.Email.ToLower() == normalizedEmail);

        if (emailExists)
        {
            throw new ConflictException("This email is already registered.");
        }

        // BR-13: Registration always creates Guest accounts only; requires email OTP verification.
        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = normalizedEmail,
            Phone = AccountHelpers.NormalizeOptional(request.Phone),
            Role = UserRole.Guest,
            IsActive = true,
            IsEmailVerified = false,
            CreatedAt = _clock.Now
        };

        user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        var otp = await _otpService.IssueAndSendAsync(user, OtpPurpose.AccountVerification);

        return new AuthResponse
        {
            Token = string.Empty,
            User = AccountHelpers.ToUserDto(user),
            RequiresVerification = true,
            Message = "Account created. Please enter the 6-digit verification code sent to your email.",
            DevOtpCode = otp.DevOtpCode
        };
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request)
    {
        var normalizedEmail = AccountHelpers.NormalizeEmail(request.Email);

        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);

        // Check user and password first so inactive/unknown emails cannot be enumerated.
        if (user is null)
        {
            throw new UnauthorizedException("Invalid email or password.");
        }

        var verification = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (verification == PasswordVerificationResult.Failed)
        {
            throw new UnauthorizedException("Invalid email or password.");
        }

        // BR-14: A deactivated user cannot log in.
        if (!user.IsActive)
        {
            throw new ForbiddenException("This account is deactivated. Please contact the hotel.");
        }

        if (!user.IsEmailVerified)
        {
            throw new ForbiddenException("Your email is not verified yet. Please verify your account with the OTP code sent to your email.");
        }

        var token = _tokenService.CreateToken(user);
        return new AuthResponse
        {
            Token = token,
            User = AccountHelpers.ToUserDto(user),
            RequiresVerification = false
        };
    }

    public async Task<UserDto> GetMeAsync(int userId)
    {
        var user = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user is null)
        {
            throw new NotFoundException("User not found.");
        }

        return AccountHelpers.ToUserDto(user);
    }

    public async Task<AuthResponse> VerifyEmailAsync(VerifyEmailRequest request)
    {
        AccountHelpers.ValidateEmail(request.Email);
        var normalizedEmail = AccountHelpers.NormalizeEmail(request.Email);

        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);

        if (user is null || !user.IsActive)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["code"] = ["Invalid or expired verification code."]
                });
        }

        if (user.IsEmailVerified)
        {
            throw new ValidationException("This account is already verified. Please sign in.");
        }

        await _otpService.VerifyAsync(user.Id, OtpPurpose.AccountVerification, request.Code, consume: true);

        user.IsEmailVerified = true;
        await _db.SaveChangesAsync();

        var token = _tokenService.CreateToken(user);
        return new AuthResponse
        {
            Token = token,
            User = AccountHelpers.ToUserDto(user),
            RequiresVerification = false,
            Message = "Email verified successfully."
        };
    }

    public async Task<OtpDispatchResponse> ResendVerificationOtpAsync(ResendOtpRequest request)
    {
        AccountHelpers.ValidateEmail(request.Email);
        var normalizedEmail = AccountHelpers.NormalizeEmail(request.Email);

        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);

        string? devOtpCode = null;
        if (user is not null && user.IsActive && !user.IsEmailVerified)
        {
            var otp = await _otpService.IssueAndSendAsync(user, OtpPurpose.AccountVerification);
            devOtpCode = otp.DevOtpCode;
        }

        return new OtpDispatchResponse
        {
            Message = "If an unverified account exists for this email, a new 6-digit verification code has been sent.",
            DevOtpCode = devOtpCode
        };
    }

    public async Task<MessageResponse> ChangePasswordAsync(int userId, ChangePasswordRequest request)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user is null)
        {
            throw new NotFoundException("User not found.");
        }

        var check = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.CurrentPassword ?? string.Empty);
        if (check == PasswordVerificationResult.Failed)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["currentPassword"] = ["Current password is incorrect."]
                });
        }

        AccountHelpers.ValidatePassword(request.NewPassword, "newPassword");

        if (request.NewPassword == request.CurrentPassword)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["newPassword"] = ["New password must be different from your current password."]
                });
        }

        user.PasswordHash = _passwordHasher.HashPassword(user, request.NewPassword);
        await _db.SaveChangesAsync();

        return new MessageResponse
        {
            Message = "Password changed successfully."
        };
    }

    public async Task<OtpDispatchResponse> ForgotPasswordAsync(ForgotPasswordRequest request)
    {
        AccountHelpers.ValidateEmail(request.Email);
        var normalizedEmail = AccountHelpers.NormalizeEmail(request.Email);

        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);

        string? devOtpCode = null;
        if (user is not null && user.IsActive)
        {
            var otp = await _otpService.IssueAndSendAsync(user, OtpPurpose.PasswordReset);
            devOtpCode = otp.DevOtpCode;
        }

        return new OtpDispatchResponse
        {
            Message = "If an account exists for this email, a 6-digit password reset code has been sent.",
            DevOtpCode = devOtpCode
        };
    }

    public async Task<MessageResponse> VerifyResetOtpAsync(VerifyResetOtpRequest request)
    {
        AccountHelpers.ValidateEmail(request.Email);
        var normalizedEmail = AccountHelpers.NormalizeEmail(request.Email);

        var user = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);

        if (user is null || !user.IsActive)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["code"] = ["Invalid or expired verification code."]
                });
        }

        await _otpService.VerifyAsync(user.Id, OtpPurpose.PasswordReset, request.Code, consume: false);

        return new MessageResponse
        {
            Message = "Verification code confirmed."
        };
    }

    public async Task<MessageResponse> ResetPasswordAsync(ResetPasswordRequest request)
    {
        AccountHelpers.ValidateEmail(request.Email);
        AccountHelpers.ValidatePassword(request.NewPassword, "newPassword");

        var normalizedEmail = AccountHelpers.NormalizeEmail(request.Email);
        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);

        if (user is null || !user.IsActive)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["code"] = ["Invalid or expired verification code."]
                });
        }

        await _otpService.VerifyAsync(user.Id, OtpPurpose.PasswordReset, request.Code, consume: true);

        user.PasswordHash = _passwordHasher.HashPassword(user, request.NewPassword);
        user.IsEmailVerified = true;
        await _db.SaveChangesAsync();

        return new MessageResponse
        {
            Message = "Password reset successfully. You can now sign in."
        };
    }
}
