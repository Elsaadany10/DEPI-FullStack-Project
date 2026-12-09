namespace HotelManagement.Api.Services.Email;

public sealed class EmailSettings
{
    public const string SectionName = "Email";

    public string? SmtpHost { get; set; }
    public int SmtpPort { get; set; } = 587;
    public bool UseSsl { get; set; } = true;
    public string? Username { get; set; }
    public string? Password { get; set; }
    public string FromAddress { get; set; } = "noreply@nileview.example";
    public string FromName { get; set; } = "Nile View Hotel";

    public bool IsConfigured => !string.IsNullOrWhiteSpace(SmtpHost);
}
