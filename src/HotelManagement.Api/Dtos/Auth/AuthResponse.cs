using HotelManagement.Api.Dtos.Users;

namespace HotelManagement.Api.Dtos.Auth;

public class AuthResponse
{
    public string Token { get; set; } = string.Empty;
    public UserDto User { get; set; } = null!;
}
