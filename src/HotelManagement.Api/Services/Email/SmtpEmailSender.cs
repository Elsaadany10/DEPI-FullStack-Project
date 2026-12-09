using System.Net;
using System.Net.Mail;
using System.Net.Mime;
using Microsoft.Extensions.Options;

namespace HotelManagement.Api.Services.Email;

public class SmtpEmailSender : IEmailSender
{
    private readonly EmailSettings _settings;
    private readonly ILogger<SmtpEmailSender> _logger;
    private readonly IHostEnvironment _env;

    public SmtpEmailSender(
        IOptions<EmailSettings> options,
        ILogger<SmtpEmailSender> logger,
        IHostEnvironment env)
    {
        _settings = options.Value;
        _logger = logger;
        _env = env;
    }

    public async Task SendAsync(
        string toEmail,
        string subject,
        string htmlBody,
        string plainTextBody,
        CancellationToken cancellationToken = default)
    {
        if (!_settings.IsConfigured)
        {
            if (!_env.IsProduction())
            {
                _logger.LogInformation(
                    "SMTP not configured. Simulated email to {Email} | Subject: {Subject} | Body: {Body}",
                    toEmail,
                    subject,
                    plainTextBody);
            }
            else
            {
                _logger.LogWarning(
                    "SMTP is not configured; email to {Email} (Subject: {Subject}) was not sent.",
                    toEmail,
                    subject);
            }
            return;
        }

        using var message = new MailMessage
        {
            From = new MailAddress(_settings.FromAddress, _settings.FromName),
            Subject = subject,
            Body = htmlBody,
            IsBodyHtml = true
        };
        message.To.Add(new MailAddress(toEmail));
        message.AlternateViews.Add(
            AlternateView.CreateAlternateViewFromString(plainTextBody, null, MediaTypeNames.Text.Plain));

        using var client = new SmtpClient(_settings.SmtpHost!.Trim(), _settings.SmtpPort)
        {
            EnableSsl = _settings.UseSsl,
            DeliveryMethod = SmtpDeliveryMethod.Network
        };

        if (!string.IsNullOrWhiteSpace(_settings.Username))
        {
            client.Credentials = new NetworkCredential(_settings.Username, _settings.Password ?? string.Empty);
        }

        await client.SendMailAsync(message, cancellationToken);
    }
}
