using HotelManagement.Api.Dtos.Auth;
using HotelManagement.Api.Dtos.Users;

namespace HotelManagement.Api.Services.Auth;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request);
    Task<AuthResponse> LoginAsync(LoginRequest request);
    Task<UserDto> GetMeAsync(int userId);
}
