using System.Text.RegularExpressions;
using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Dtos.Users;
using HotelManagement.Api.Models;

namespace HotelManagement.Api.Services.Auth;

/// <summary>
/// Shared input validation, normalization, and user DTO mapping for account services.
/// </summary>
public static partial class AccountHelpers
{
    [GeneratedRegex(@"^(?=(?:.*\p{L}){2})[\p{L}\s'\-’]{2,100}$", RegexOptions.Compiled)]
    private static partial Regex FullNamePattern();

    [GeneratedRegex(@"^[^\s@]+@([A-Za-z0-9](?:[A-Za-z0-9\-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,}$", RegexOptions.Compiled)]
    private static partial Regex EmailPattern();

    [GeneratedRegex(@"^[0-9+\-\s]{7,20}$", RegexOptions.Compiled)]
    private static partial Regex PhonePattern();

    public static void ValidateFullName(string? fullName)
    {
        var trimmed = fullName?.Trim() ?? string.Empty;
        if (!FullNamePattern().IsMatch(trimmed))
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["fullName"] = ["Full name must contain at least 2 letters and only letters, spaces, hyphens, or apostrophes."]
                });
        }
    }

    public static void ValidateEmail(string? email)
    {
        var trimmed = email?.Trim() ?? string.Empty;
        if (trimmed.Length == 0 || trimmed.Length > 150 || !EmailPattern().IsMatch(trimmed))
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["email"] = ["Please enter a valid email address with a full domain (e.g., user@example.com)."]
                });
        }
    }

    public static void ValidatePhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
        {
            return;
        }

        var trimmed = phone.Trim();
        var digitCount = trimmed.Count(char.IsDigit);
        if (!PhonePattern().IsMatch(trimmed) || digitCount < 7)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["phone"] = ["Phone must be 7 to 20 characters and contain at least 7 digits."]
                });
        }
    }

    public static void ValidatePassword(string? password, string fieldName = "password")
    {
        // BR-24 / A10: 8 to 64 characters, at least one letter and one digit.
        if (string.IsNullOrEmpty(password) || password.Length < 8 || password.Length > 64)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    [fieldName] = ["Password must be between 8 and 64 characters."]
                });
        }

        if (!password.Any(char.IsLetter) || !password.Any(char.IsDigit))
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    [fieldName] = ["Password must contain at least one letter and one digit."]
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
            IsEmailVerified = user.IsEmailVerified,
            CreatedAt = user.CreatedAt
        };
    }
}
