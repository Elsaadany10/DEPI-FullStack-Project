using System.Net;
using System.Net.Mail;
using System.Net.Mime;
using System.Text;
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

        using var message = BuildMailMessage(toEmail, subject, htmlBody, plainTextBody);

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

    internal MailMessage BuildMailMessage(
        string toEmail,
        string subject,
        string htmlBody,
        string plainTextBody)
    {
        var message = new MailMessage
        {
            From = new MailAddress(_settings.FromAddress, _settings.FromName),
            Subject = subject,
            SubjectEncoding = Encoding.UTF8,
            BodyEncoding = Encoding.UTF8,
            IsBodyHtml = true
        };
        message.To.Add(new MailAddress(toEmail));

        if (!string.IsNullOrWhiteSpace(plainTextBody))
        {
            // RFC 2046 §5.1.4: plain-text fallback first, preferred styled HTML part last.
            message.Body = string.Empty;
            message.AlternateViews.Add(
                AlternateView.CreateAlternateViewFromString(plainTextBody, Encoding.UTF8, MediaTypeNames.Text.Plain));
            message.AlternateViews.Add(
                AlternateView.CreateAlternateViewFromString(htmlBody, Encoding.UTF8, MediaTypeNames.Text.Html));
        }
        else
        {
            message.Body = htmlBody;
        }

        return message;
    }
}
