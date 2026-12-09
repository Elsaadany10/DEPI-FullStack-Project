using HotelManagement.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HotelManagement.Api.Data.Configurations;

public class EmailOtpConfiguration : IEntityTypeConfiguration<EmailOtp>
{
    public void Configure(EntityTypeBuilder<EmailOtp> builder)
    {
        builder.ToTable("EmailOtps", t =>
        {
            t.HasCheckConstraint("CK_EmailOtps_Purpose", "[Purpose] IN ('AccountVerification', 'PasswordReset')");
            t.HasCheckConstraint("CK_EmailOtps_Attempts", "[AttemptCount] >= 0 AND [MaxAttempts] > 0");
        });

        builder.HasKey(o => o.Id);

        builder.Property(o => o.Email)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(o => o.Purpose)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(30);

        builder.Property(o => o.CodeHash)
            .IsRequired()
            .HasMaxLength(128);

        builder.Property(o => o.CodeSalt)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(o => o.CreatedAt)
            .IsRequired()
            .HasColumnType("datetime2");

        builder.Property(o => o.ExpiresAt)
            .IsRequired()
            .HasColumnType("datetime2");

        builder.Property(o => o.AttemptCount)
            .IsRequired()
            .HasDefaultValue(0);

        builder.Property(o => o.MaxAttempts)
            .IsRequired()
            .HasDefaultValue(5);

        builder.Property(o => o.ConsumedAt)
            .HasColumnType("datetime2");

        builder.HasOne(o => o.User)
            .WithMany(u => u.EmailOtps)
            .HasForeignKey(o => o.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(o => new { o.Email, o.Purpose, o.CreatedAt })
            .HasDatabaseName("IX_EmailOtps_Email_Purpose_CreatedAt");

        builder.HasIndex(o => new { o.UserId, o.Purpose })
            .HasDatabaseName("IX_EmailOtps_UserId_Purpose");
    }
}
