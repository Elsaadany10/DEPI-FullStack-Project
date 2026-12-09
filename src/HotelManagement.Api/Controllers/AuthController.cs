using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Dtos.Auth;
using HotelManagement.Api.Dtos.Users;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Register([FromBody] RegisterRequest request)
    {
        var result = await _authService.RegisterAsync(request);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Login([FromBody] LoginRequest request)
    {
        var result = await _authService.LoginAsync(request);
        return Ok(result);
    }

    [HttpGet("me")]
    [Authorize(Policy = Policies.GuestUp)]
    public async Task<ActionResult<UserDto>> Me()
    {
        var currentUser = User.ToCurrentUser()
            ?? throw new UnauthorizedException("Authentication is required.");

        var result = await _authService.GetMeAsync(currentUser.Id);
        return Ok(result);
    }

    [HttpPost("verify-email")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> VerifyEmail([FromBody] VerifyEmailRequest request)
    {
        var result = await _authService.VerifyEmailAsync(request);
        return Ok(result);
    }

    [HttpPost("resend-verification-otp")]
    [AllowAnonymous]
    public async Task<ActionResult<OtpDispatchResponse>> ResendVerificationOtp([FromBody] ResendOtpRequest request)
    {
        var result = await _authService.ResendVerificationOtpAsync(request);
        return Ok(result);
    }

    [HttpPost("change-password")]
    [Authorize(Policy = Policies.GuestUp)]
    public async Task<ActionResult<MessageResponse>> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        var currentUser = User.ToCurrentUser()
            ?? throw new UnauthorizedException("Authentication is required.");

        var result = await _authService.ChangePasswordAsync(currentUser.Id, request);
        return Ok(result);
    }

    [HttpPost("forgot-password")]
    [AllowAnonymous]
    public async Task<ActionResult<OtpDispatchResponse>> ForgotPassword([FromBody] ForgotPasswordRequest request)
    {
        var result = await _authService.ForgotPasswordAsync(request);
        return Ok(result);
    }

    [HttpPost("verify-reset-otp")]
    [AllowAnonymous]
    public async Task<ActionResult<MessageResponse>> VerifyResetOtp([FromBody] VerifyResetOtpRequest request)
    {
        var result = await _authService.VerifyResetOtpAsync(request);
        return Ok(result);
    }

    [HttpPost("reset-password")]
    [AllowAnonymous]
    public async Task<ActionResult<MessageResponse>> ResetPassword([FromBody] ResetPasswordRequest request)
    {
        var result = await _authService.ResetPasswordAsync(request);
        return Ok(result);
    }
}
