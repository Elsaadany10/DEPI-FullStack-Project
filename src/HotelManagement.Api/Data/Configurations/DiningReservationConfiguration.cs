using HotelManagement.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HotelManagement.Api.Data.Configurations;

public class DiningReservationConfiguration : IEntityTypeConfiguration<DiningReservation>
{
    public void Configure(EntityTypeBuilder<DiningReservation> builder)
    {
        builder.ToTable("DiningReservations", t =>
        {
            t.HasCheckConstraint("CK_DiningReservations_PartySize", "[PartySize] > 0");
            t.HasCheckConstraint("CK_DiningReservations_Status", "[Status] IN ('Confirmed', 'Seated', 'Completed', 'Cancelled')");
        });

        builder.HasKey(d => d.Id);

        builder.Property(d => d.ReservationCode)
            .IsRequired()
            .HasMaxLength(20);

        builder.Property(d => d.VenueId)
            .IsRequired()
            .HasMaxLength(30);

        builder.Property(d => d.VenueName)
            .IsRequired()
            .HasMaxLength(80);

        builder.Property(d => d.GuestName)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(d => d.ReservationDate)
            .IsRequired()
            .HasColumnType("date");

        builder.Property(d => d.ReservationTime)
            .IsRequired()
            .HasMaxLength(10);

        builder.Property(d => d.PartySize)
            .IsRequired();

        builder.Property(d => d.Status)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(20);

        builder.Property(d => d.Notes)
            .HasMaxLength(200);

        builder.Property(d => d.CreatedAt)
            .IsRequired()
            .HasColumnType("datetime2");

        builder.HasOne(d => d.GuestUser)
            .WithMany()
            .HasForeignKey(d => d.GuestUserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(d => d.ReservationCode)
            .IsUnique()
            .HasDatabaseName("UX_DiningReservations_ReservationCode");

        builder.HasIndex(d => d.GuestUserId)
            .HasDatabaseName("IX_DiningReservations_GuestUserId");

        builder.HasIndex(d => new { d.Status, d.ReservationDate })
            .HasDatabaseName("IX_DiningReservations_Status_Date");
    }
}
