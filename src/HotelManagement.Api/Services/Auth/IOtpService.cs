using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;

namespace HotelManagement.Api.Services.Auth;

public sealed record OtpIssueResult(DateTime ExpiresAt, string? DevOtpCode);

public interface IOtpService
{
    Task<OtpIssueResult> IssueAndSendAsync(
        User user,
        OtpPurpose purpose,
        CancellationToken cancellationToken = default);

    Task VerifyAsync(
        int userId,
        OtpPurpose purpose,
        string code,
        bool consume,
        CancellationToken cancellationToken = default);
}
