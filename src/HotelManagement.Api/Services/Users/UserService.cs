using HotelManagement.Api.Common;
using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Users;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Auth;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Api.Services.Users;

public class UserService : IUserService
{
    private readonly AppDbContext _db;
    private readonly IClock _clock;
    private readonly IPasswordHasher<User> _passwordHasher;

    public UserService(
        AppDbContext db,
        IClock clock,
        IPasswordHasher<User> passwordHasher)
    {
        _db = db;
        _clock = clock;
        _passwordHasher = passwordHasher;
    }

    public async Task<IReadOnlyList<UserDto>> ListAsync(UserRole? role, bool? isActive)
    {
        var query = _db.Users.AsNoTracking().AsQueryable();

        if (role.HasValue)
        {
            query = query.Where(u => u.Role == role.Value);
        }

        if (isActive.HasValue)
        {
            query = query.Where(u => u.IsActive == isActive.Value);
        }

        var users = await query
            .OrderBy(u => u.Id)
            .ToListAsync();

        return users.Select(AccountHelpers.ToUserDto).ToList();
    }

    public async Task<UserDto> CreateStaffAsync(CreateStaffRequest request)
    {
        if (request.Role != UserRole.Receptionist && request.Role != UserRole.Admin)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["role"] = ["Role must be Receptionist or Admin."]
                });
        }

        AccountHelpers.ValidatePassword(request.Password);

        var normalizedEmail = AccountHelpers.NormalizeEmail(request.Email);

        // BR-13: Email is unique (case-insensitive).
        var emailExists = await _db.Users
            .AsNoTracking()
            .AnyAsync(u => u.Email.ToLower() == normalizedEmail);

        if (emailExists)
        {
            throw new ConflictException("This email is already registered.");
        }

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = normalizedEmail,
            Phone = AccountHelpers.NormalizeOptional(request.Phone),
            Role = request.Role,
            IsActive = true,
            CreatedAt = _clock.Now
        };

        user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return AccountHelpers.ToUserDto(user);
    }

    public async Task<UserDto> UpdateAsync(int id, UpdateUserRequest request, CurrentUser currentUser)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null)
        {
            throw new NotFoundException("User not found.");
        }

        // BR-19 / A12: Admin cannot deactivate self or remove own Admin role.
        if (user.Id == currentUser.Id && !request.IsActive)
        {
            throw new ValidationException("You cannot deactivate your own account.");
        }

        if (user.Id == currentUser.Id && request.Role != UserRole.Admin)
        {
            throw new ValidationException("You cannot remove your own Admin role.");
        }

        // A12: A Guest account cannot be turned into a staff account and vice versa.
        var wasGuest = user.Role == UserRole.Guest;
        var willBeGuest = request.Role == UserRole.Guest;
        if (wasGuest != willBeGuest)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["role"] = ["Guest accounts cannot be changed to staff and staff accounts cannot be changed to Guest."]
                });
        }

        user.FullName = request.FullName.Trim();
        user.Phone = AccountHelpers.NormalizeOptional(request.Phone);
        user.Role = request.Role;
        user.IsActive = request.IsActive;

        await _db.SaveChangesAsync();

        return AccountHelpers.ToUserDto(user);
    }

    public async Task DeleteAsync(int id, CurrentUser currentUser)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null)
        {
            throw new NotFoundException("User not found.");
        }

        if (user.Id == currentUser.Id)
        {
            throw new ValidationException("You cannot delete your own account.");
        }

        if (user.Role == UserRole.Admin && user.IsActive)
        {
            var hasOtherActiveAdmin = await _db.Users
                .AsNoTracking()
                .AnyAsync(u => u.Id != id && u.Role == UserRole.Admin && u.IsActive);

            if (!hasOtherActiveAdmin)
            {
                throw new ConflictException("Cannot delete the last active admin account.");
            }
        }

        var hasRoomReservations = await _db.Reservations
            .AsNoTracking()
            .AnyAsync(r => r.GuestUserId == id);

        var hasDiningReservations = await _db.DiningReservations
            .AsNoTracking()
            .AnyAsync(d => d.GuestUserId == id);

        var hasRecordedPayments = await _db.Payments
            .AsNoTracking()
            .AnyAsync(p => p.RecordedByUserId == id);

        if (hasRoomReservations || hasDiningReservations || hasRecordedPayments)
        {
            var conflictMessage = (hasRoomReservations, hasDiningReservations, hasRecordedPayments) switch
            {
                (true, false, false) => "This user has existing room reservations and cannot be deleted. Deactivate the account instead.",
                (false, true, false) => "This user has existing dining reservations and cannot be deleted. Deactivate the account instead.",
                (true, true, false) => "This user has existing room and dining reservations and cannot be deleted. Deactivate the account instead.",
                (false, false, true) => "This user has recorded payment audit entries and cannot be deleted. Deactivate the account instead.",
                _ => "This user has existing reservations and payment audit records and cannot be deleted. Deactivate the account instead."
            };

            throw new ConflictException(conflictMessage);
        }

        var otps = await _db.EmailOtps
            .Where(o => o.UserId == id)
            .ToListAsync();

        if (otps.Count > 0)
        {
            _db.EmailOtps.RemoveRange(otps);
        }

        _db.Users.Remove(user);
        await _db.SaveChangesAsync();
    }
}
