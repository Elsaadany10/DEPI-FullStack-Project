using System.Net;
using System.Security.Cryptography;
using System.Text;
using HotelManagement.Api.Common;
using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Services.Email;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace HotelManagement.Api.Services.Auth;

public class OtpService : IOtpService
{
    public const int CodeLength = 6;
    public const int DefaultExpiryMinutes = 10;
    public const int DefaultMaxAttempts = 5;

    private readonly AppDbContext _db;
    private readonly IClock _clock;
    private readonly IEmailSender _emailSender;
    private readonly EmailSettings _emailSettings;
    private readonly IHostEnvironment _env;

    public OtpService(
        AppDbContext db,
        IClock clock,
        IEmailSender emailSender,
        IOptions<EmailSettings> emailOptions,
        IHostEnvironment env)
    {
        _db = db;
        _clock = clock;
        _emailSender = emailSender;
        _emailSettings = emailOptions.Value;
        _env = env;
    }

    public async Task<OtpIssueResult> IssueAndSendAsync(
        User user,
        OtpPurpose purpose,
        CancellationToken cancellationToken = default)
    {
        var now = _clock.Now;

        // Invalidate any previous unconsumed OTPs for the same user & purpose.
        var activeOtps = await _db.EmailOtps
            .Where(o => o.UserId == user.Id && o.Purpose == purpose && o.ConsumedAt == null)
            .ToListAsync(cancellationToken);

        foreach (var existing in activeOtps)
        {
            existing.ConsumedAt = now;
        }

        var code = RandomNumberGenerator.GetInt32(100000, 1000000).ToString("D6");
        var salt = Convert.ToHexString(RandomNumberGenerator.GetBytes(16));
        var hash = ComputeHashHex(user.Id, purpose, code, salt);
        var expiresAt = now.AddMinutes(DefaultExpiryMinutes);

        var otp = new EmailOtp
        {
            UserId = user.Id,
            Email = user.Email,
            Purpose = purpose,
            CodeHash = hash,
            CodeSalt = salt,
            CreatedAt = now,
            ExpiresAt = expiresAt,
            AttemptCount = 0,
            MaxAttempts = DefaultMaxAttempts
        };

        _db.EmailOtps.Add(otp);
        await _db.SaveChangesAsync(cancellationToken);

        var (subject, htmlBody, plainBody) = BuildEmailContent(user.FullName, purpose, code);
        await _emailSender.SendAsync(user.Email, subject, htmlBody, plainBody, cancellationToken);

        var devOtp = !_emailSettings.IsConfigured && _env.IsDevelopment() ? code : null;
        return new OtpIssueResult(expiresAt, devOtp);
    }

    public async Task VerifyAsync(
        int userId,
        OtpPurpose purpose,
        string code,
        bool consume,
        CancellationToken cancellationToken = default)
    {
        var trimmed = (code ?? string.Empty).Trim();
        if (trimmed.Length != CodeLength || !trimmed.All(char.IsDigit))
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["code"] = ["Verification code must be 6 digits."]
                });
        }

        var otp = await _db.EmailOtps
            .Where(o => o.UserId == userId && o.Purpose == purpose && o.ConsumedAt == null)
            .OrderByDescending(o => o.CreatedAt)
            .ThenByDescending(o => o.Id)
            .FirstOrDefaultAsync(cancellationToken);

        if (otp is null)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["code"] = ["Invalid or expired verification code."]
                });
        }

        var now = _clock.Now;
        if (now > otp.ExpiresAt)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["code"] = ["Verification code has expired. Please request a new code."]
                });
        }

        if (otp.AttemptCount >= otp.MaxAttempts)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["code"] = ["Too many invalid attempts. Please request a new verification code."]
                });
        }

        var expectedBytes = Encoding.UTF8.GetBytes(otp.CodeHash);
        var actualBytes = Encoding.UTF8.GetBytes(ComputeHashHex(userId, purpose, trimmed, otp.CodeSalt));
        var isMatch = expectedBytes.Length == actualBytes.Length
            && CryptographicOperations.FixedTimeEquals(expectedBytes, actualBytes);

        if (!isMatch)
        {
            otp.AttemptCount += 1;
            if (otp.AttemptCount >= otp.MaxAttempts)
            {
                otp.ConsumedAt = now;
            }
            await _db.SaveChangesAsync(cancellationToken);

            var remaining = Math.Max(0, otp.MaxAttempts - otp.AttemptCount);
            var msg = remaining == 0
                ? "Too many invalid attempts. Please request a new verification code."
                : $"Invalid verification code. {remaining} attempt(s) remaining.";

            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["code"] = [msg]
                });
        }

        if (consume)
        {
            otp.ConsumedAt = now;
            await _db.SaveChangesAsync(cancellationToken);
        }
    }

    private static string ComputeHashHex(int userId, OtpPurpose purpose, string code, string salt)
    {
        var input = $"{userId}:{purpose}:{code}:{salt}";
        var hashBytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(hashBytes);
    }

    private static (string Subject, string HtmlBody, string PlainTextBody) BuildEmailContent(
        string fullName,
        OtpPurpose purpose,
        string code)
    {
        var safeName = WebUtility.HtmlEncode(string.IsNullOrWhiteSpace(fullName) ? "Guest" : fullName);
        if (purpose == OtpPurpose.AccountVerification)
        {
            var subject = "Nile View Hotel — Verify Your Account";
            var plain = $"Hello {fullName},\n\nYour Nile View Hotel verification code is: {code}\nThis code expires in {DefaultExpiryMinutes} minutes.\n\nIf you did not create an account, please ignore this email.";
            var html = $@"<!DOCTYPE html>
<html lang=""en"">
<head><meta charset=""UTF-8""></head>
<body style=""margin: 0; padding: 24px; background: #FAF8F4; font-family: 'Segoe UI', Arial, sans-serif; color: #1A202C;"">
  <div style=""max-width: 520px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E6E0D4; border-radius: 8px; overflow: hidden;"">
    <div style=""background: #0F233C; color: #FFFFFF; padding: 20px 24px; border-bottom: 3px solid #C8A25A;"">
      <h2 style=""margin: 0; font-size: 20px;"">Nile View Hotel</h2>
    </div>
    <div style=""padding: 24px;"">
      <p style=""margin-top: 0;"">Hello {safeName},</p>
      <p>Thank you for registering with Nile View Hotel. Please enter the 6-digit code below to verify your email address:</p>
      <div style=""margin: 20px 0; padding: 14px; text-align: center; background: #FAF8F4; border: 1px solid #C8A25A; border-radius: 6px; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #0F233C;"">{code}</div>
      <p style=""font-size: 13px; color: #5B6573; margin-bottom: 0;"">This code expires in {DefaultExpiryMinutes} minutes.</p>
    </div>
  </div>
</body>
</html>";
            return (subject, html, plain);
        }

        var resetSubject = "Nile View Hotel — Password Reset Code";
        var resetPlain = $"Hello {fullName},\n\nYour Nile View Hotel password reset code is: {code}\nThis code expires in {DefaultExpiryMinutes} minutes.\n\nIf you did not request a password reset, you can safely ignore this email.";
        var resetHtml = $@"<!DOCTYPE html>
<html lang=""en"">
<head><meta charset=""UTF-8""></head>
<body style=""margin: 0; padding: 24px; background: #FAF8F4; font-family: 'Segoe UI', Arial, sans-serif; color: #1A202C;"">
  <div style=""max-width: 520px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E6E0D4; border-radius: 8px; overflow: hidden;"">
    <div style=""background: #0F233C; color: #FFFFFF; padding: 20px 24px; border-bottom: 3px solid #C8A25A;"">
      <h2 style=""margin: 0; font-size: 20px;"">Nile View Hotel</h2>
    </div>
    <div style=""padding: 24px;"">
      <p style=""margin-top: 0;"">Hello {safeName},</p>
      <p>We received a request to reset your password. Enter the 6-digit verification code below to continue:</p>
      <div style=""margin: 20px 0; padding: 14px; text-align: center; background: #FAF8F4; border: 1px solid #C8A25A; border-radius: 6px; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #0F233C;"">{code}</div>
      <p style=""font-size: 13px; color: #5B6573; margin-bottom: 0;"">This code expires in {DefaultExpiryMinutes} minutes. Do not share this code with anyone.</p>
    </div>
  </div>
</body>
</html>";
        return (resetSubject, resetHtml, resetPlain);
    }
}
