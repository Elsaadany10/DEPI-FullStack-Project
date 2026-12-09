using HotelManagement.Api.Dtos.Auth;
using HotelManagement.Api.Dtos.Users;

namespace HotelManagement.Api.Services.Auth;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request);
    Task<AuthResponse> LoginAsync(LoginRequest request);
    Task<UserDto> GetMeAsync(int userId);
    Task<AuthResponse> VerifyEmailAsync(VerifyEmailRequest request);
    Task<OtpDispatchResponse> ResendVerificationOtpAsync(ResendOtpRequest request);
    Task<MessageResponse> ChangePasswordAsync(int userId, ChangePasswordRequest request);
    Task<OtpDispatchResponse> ForgotPasswordAsync(ForgotPasswordRequest request);
    Task<MessageResponse> VerifyResetOtpAsync(VerifyResetOtpRequest request);
    Task<MessageResponse> ResetPasswordAsync(ResetPasswordRequest request);
}
