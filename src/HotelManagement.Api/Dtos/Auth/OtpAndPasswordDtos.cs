using System.ComponentModel.DataAnnotations;

namespace HotelManagement.Api.Dtos.Auth;

public class VerifyEmailRequest
{
    [Required(ErrorMessage = "Email is required.")]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Verification code is required.")]
    [RegularExpression(@"^\d{6}$", ErrorMessage = "Verification code must be 6 digits.")]
    public string Code { get; set; } = string.Empty;
}

public class ResendOtpRequest
{
    [Required(ErrorMessage = "Email is required.")]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;
}

public class ChangePasswordRequest
{
    [Required(ErrorMessage = "Current password is required.")]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required(ErrorMessage = "New password is required.")]
    [StringLength(64, MinimumLength = 8, ErrorMessage = "Password must be between 8 and 64 characters.")]
    public string NewPassword { get; set; } = string.Empty;
}

public class ForgotPasswordRequest
{
    [Required(ErrorMessage = "Email is required.")]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;
}

public class VerifyResetOtpRequest
{
    [Required(ErrorMessage = "Email is required.")]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Verification code is required.")]
    [RegularExpression(@"^\d{6}$", ErrorMessage = "Verification code must be 6 digits.")]
    public string Code { get; set; } = string.Empty;
}

public class ResetPasswordRequest
{
    [Required(ErrorMessage = "Email is required.")]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Verification code is required.")]
    [RegularExpression(@"^\d{6}$", ErrorMessage = "Verification code must be 6 digits.")]
    public string Code { get; set; } = string.Empty;

    [Required(ErrorMessage = "New password is required.")]
    [StringLength(64, MinimumLength = 8, ErrorMessage = "Password must be between 8 and 64 characters.")]
    public string NewPassword { get; set; } = string.Empty;
}

public class OtpDispatchResponse
{
    public string Message { get; set; } = string.Empty;
    public string? DevOtpCode { get; set; }
}

public class MessageResponse
{
    public string Message { get; set; } = string.Empty;
}
