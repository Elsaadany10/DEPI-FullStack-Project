using System.ComponentModel.DataAnnotations;
using HotelManagement.Api.Models.Enums;

namespace HotelManagement.Api.Dtos.Users;

public class UpdateUserRequest
{
    [Required(ErrorMessage = "Full name is required.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "Full name must be between 2 and 100 characters.")]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(20, ErrorMessage = "Phone must be at most 20 characters.")]
    [RegularExpression(@"^[0-9+\-\s]{7,20}$", ErrorMessage = "Phone must be 7 to 20 characters using digits, spaces, + or -.")]
    public string? Phone { get; set; }

    [Required(ErrorMessage = "Role is required.")]
    public UserRole Role { get; set; }

    public bool IsActive { get; set; }
}
