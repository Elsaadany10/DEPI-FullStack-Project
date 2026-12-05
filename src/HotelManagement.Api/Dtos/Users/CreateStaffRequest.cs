using System.ComponentModel.DataAnnotations;
using HotelManagement.Api.Models.Enums;

namespace HotelManagement.Api.Dtos.Users;

public class CreateStaffRequest
{
    [Required(ErrorMessage = "Full name is required.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "Full name must be between 2 and 100 characters.")]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress(ErrorMessage = "Email format is invalid.")]
    [MaxLength(150, ErrorMessage = "Email must be at most 150 characters.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    [StringLength(64, MinimumLength = 8, ErrorMessage = "Password must be between 8 and 64 characters.")]
    public string Password { get; set; } = string.Empty;

    [MaxLength(20, ErrorMessage = "Phone must be at most 20 characters.")]
    [RegularExpression(@"^[0-9+\-\s]{7,20}$", ErrorMessage = "Phone must be 7 to 20 characters using digits, spaces, + or -.")]
    public string? Phone { get; set; }

    [Required(ErrorMessage = "Role is required.")]
    public UserRole Role { get; set; }
}
