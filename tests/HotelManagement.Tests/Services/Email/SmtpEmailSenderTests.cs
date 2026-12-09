using System.Net.Mail;
using System.Net.Mime;
using System.Text;
using HotelManagement.Api.Services.Email;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;

namespace HotelManagement.Tests.Services.Email;

public class SmtpEmailSenderTests
{
    private static SmtpEmailSender CreateSut(bool configured = true, bool isProduction = false)
    {
        var settings = new EmailSettings
        {
            SmtpHost = configured ? "smtp.example.com" : string.Empty,
            SmtpPort = 587,
            UseSsl = true,
            FromAddress = "noreply@nileview.example",
            FromName = "Nile View Hotel"
        };

        var envMock = new Mock<IHostEnvironment>();
        envMock.Setup(e => e.EnvironmentName).Returns(isProduction ? Environments.Production : Environments.Development);

        return new SmtpEmailSender(
            Options.Create(settings),
            NullLogger<SmtpEmailSender>.Instance,
            envMock.Object);
    }

    [Fact]
    public void BuildMailMessage_WithHtmlAndPlainText_OrdersPlainFirstAndHtmlLastPerRfc2046()
    {
        // Arrange
        var sender = CreateSut();
        var html = "<!DOCTYPE html><html><body><div>123456</div></body></html>";
        var plain = "Your code is: 123456";

        // Act
        using var message = sender.BuildMailMessage("guest@example.com", "Verify Account", html, plain);

        // Assert
        Assert.True(message.IsBodyHtml);
        Assert.Equal(Encoding.UTF8, message.SubjectEncoding);
        Assert.Equal(Encoding.UTF8, message.BodyEncoding);
        Assert.Equal(string.Empty, message.Body);
        Assert.Equal(2, message.AlternateViews.Count);
        Assert.Equal(MediaTypeNames.Text.Plain, message.AlternateViews[0].ContentType.MediaType);
        Assert.Equal(MediaTypeNames.Text.Html, message.AlternateViews[1].ContentType.MediaType);
    }

    [Fact]
    public void BuildMailMessage_PickupDirectoryEmlSerialization_WritesPlainBeforeHtmlInMultipartAlternative()
    {
        // Arrange
        var sender = CreateSut();
        var html = "<!DOCTYPE html><html><body><p>Code: <strong>654321</strong></p></body></html>";
        var plain = "Code: 654321";
        var tempDir = Path.Combine(Path.GetTempPath(), $"hm-smtp-test-{Guid.NewGuid():N}");
        Directory.CreateDirectory(tempDir);

        try
        {
            using var message = sender.BuildMailMessage("guest@example.com", "OTP Code", html, plain);
            using var client = new SmtpClient
            {
                DeliveryMethod = SmtpDeliveryMethod.SpecifiedPickupDirectory,
                PickupDirectoryLocation = tempDir
            };

            // Act
            client.Send(message);

            // Assert
            var emlPath = Assert.Single(Directory.GetFiles(tempDir, "*.eml"));
            var rawEml = File.ReadAllText(emlPath);
            var plainIndex = rawEml.IndexOf("Content-Type: text/plain", StringComparison.OrdinalIgnoreCase);
            var htmlIndex = rawEml.IndexOf("Content-Type: text/html", StringComparison.OrdinalIgnoreCase);

            Assert.Contains("multipart/alternative", rawEml, StringComparison.OrdinalIgnoreCase);
            Assert.True(plainIndex >= 0, "Expected text/plain MIME part in serialized email.");
            Assert.True(htmlIndex > plainIndex, "Expected text/html MIME part to appear after text/plain per RFC 2046.");
        }
        finally
        {
            if (Directory.Exists(tempDir))
            {
                Directory.Delete(tempDir, recursive: true);
            }
        }
    }

    [Fact]
    public void BuildMailMessage_WithoutPlainText_SetsHtmlBodyDirectly()
    {
        // Arrange
        var sender = CreateSut();
        var html = "<!DOCTYPE html><html><body><p>Styled HTML</p></body></html>";

        // Act
        using var message = sender.BuildMailMessage("guest@example.com", "Subject", html, string.Empty);

        // Assert
        Assert.True(message.IsBodyHtml);
        Assert.Equal(html, message.Body);
        Assert.Empty(message.AlternateViews);
    }

    [Fact]
    public async Task SendAsync_UnconfiguredSmtp_CompletesSafelyWithoutThrowing()
    {
        // Arrange
        var sender = CreateSut(configured: false);

        // Act & Assert
        await sender.SendAsync(
            "guest@example.com",
            "Verify Account",
            "<!DOCTYPE html><html><body>123456</body></html>",
            "Your code is 123456");
    }
}
