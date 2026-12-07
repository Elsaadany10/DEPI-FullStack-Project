using HotelManagement.Api.Models.Enums;

namespace HotelManagement.Api.Models;

public class DiningReservation
{
    public int Id { get; set; }
    public string ReservationCode { get; set; } = string.Empty;
    public string VenueId { get; set; } = string.Empty;
    public string VenueName { get; set; } = string.Empty;
    public int? GuestUserId { get; set; }
    public string GuestName { get; set; } = string.Empty;
    public DateOnly ReservationDate { get; set; }
    public string ReservationTime { get; set; } = string.Empty;
    public int PartySize { get; set; }
    public DiningReservationStatus Status { get; set; } = DiningReservationStatus.Confirmed;
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }

    public User? GuestUser { get; set; }
}
