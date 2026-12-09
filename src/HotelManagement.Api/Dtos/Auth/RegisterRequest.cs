using System.ComponentModel.DataAnnotations;

namespace HotelManagement.Api.Dtos.Auth;

public class RegisterRequest
{
    [Required(ErrorMessage = "Full name is required.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "Full name must be between 2 and 100 characters.")]
    [RegularExpression(
        @"^\s*(?=(?:.*\p{L}){2})[\p{L}\s'\-’]+\s*$",
        ErrorMessage = "Full name must contain at least 2 letters and only letters, spaces, hyphens, or apostrophes.")]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress(ErrorMessage = "Email format is invalid.")]
    [RegularExpression(
        @"^\s*[^\s@]+@([A-Za-z0-9](?:[A-Za-z0-9\-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,}\s*$",
        ErrorMessage = "Please enter a valid email address with a full domain (e.g., user@example.com).")]
    [MaxLength(150, ErrorMessage = "Email must be at most 150 characters.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    [StringLength(64, MinimumLength = 8, ErrorMessage = "Password must be between 8 and 64 characters.")]
    public string Password { get; set; } = string.Empty;

    [MaxLength(20, ErrorMessage = "Phone must be at most 20 characters.")]
    [RegularExpression(
        @"^(?=(?:.*\d){7,})[0-9+\-\s]{7,20}$",
        ErrorMessage = "Phone must be 7 to 20 characters with at least 7 digits using digits, spaces, + or -.")]
    public string? Phone { get; set; }
}
