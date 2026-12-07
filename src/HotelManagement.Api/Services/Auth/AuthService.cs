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

    public AuthService(
        AppDbContext db,
        ITokenService tokenService,
        IClock clock,
        IPasswordHasher<User> passwordHasher)
    {
        _db = db;
        _tokenService = tokenService;
        _clock = clock;
        _passwordHasher = passwordHasher;
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request)
    {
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

        // BR-13: Registration always creates Guest accounts only.
        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = normalizedEmail,
            Phone = AccountHelpers.NormalizeOptional(request.Phone),
            Role = UserRole.Guest,
            IsActive = true,
            CreatedAt = _clock.Now
        };

        user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        var token = _tokenService.CreateToken(user);
        return new AuthResponse
        {
            Token = token,
            User = AccountHelpers.ToUserDto(user)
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

        var token = _tokenService.CreateToken(user);
        return new AuthResponse
        {
            Token = token,
            User = AccountHelpers.ToUserDto(user)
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
}
