using HotelManagement.Api.Dtos.Users;

namespace HotelManagement.Api.Dtos.Auth;

public class AuthResponse
{
    public string Token { get; set; } = string.Empty;
    public UserDto User { get; set; } = null!;
    public bool RequiresVerification { get; set; }
    public string? Message { get; set; }
    public string? DevOtpCode { get; set; }
}
