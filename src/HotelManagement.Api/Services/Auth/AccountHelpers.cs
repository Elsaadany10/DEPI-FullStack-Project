using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Dtos.Users;
using HotelManagement.Api.Models;

namespace HotelManagement.Api.Services.Auth;

/// <summary>
/// Shared password validation and user DTO mapping for account services.
/// </summary>
public static class AccountHelpers
{
    public static void ValidatePassword(string? password)
    {
        // BR-24 / A10: 8 to 64 characters, at least one letter and one digit.
        if (string.IsNullOrEmpty(password) || password.Length < 8 || password.Length > 64)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["password"] = ["Password must be between 8 and 64 characters."]
                });
        }

        if (!password.Any(char.IsLetter) || !password.Any(char.IsDigit))
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["password"] = ["Password must contain at least one letter and one digit."]
                });
        }
    }

    public static string NormalizeEmail(string email)
    {
        return email.Trim().ToLowerInvariant();
    }

    public static string? NormalizeOptional(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }

    public static UserDto ToUserDto(User user)
    {
        return new UserDto
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Phone = user.Phone,
            Role = user.Role,
            IsActive = user.IsActive,
            CreatedAt = user.CreatedAt
        };
    }
}
