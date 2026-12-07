using System.ComponentModel.DataAnnotations;
using HotelManagement.Api.Models.Enums;

namespace HotelManagement.Api.Dtos.Dining;

public class CreateDiningReservationRequest
{
    [Required(ErrorMessage = "Venue is required.")]
    [MaxLength(30)]
    public string VenueId { get; set; } = string.Empty;

    [Required(ErrorMessage = "Date is required.")]
    public DateOnly ReservationDate { get; set; }

    [Required(ErrorMessage = "Time is required.")]
    [MaxLength(10)]
    public string ReservationTime { get; set; } = string.Empty;

    [Range(1, 12, ErrorMessage = "Party size must be between 1 and 12.")]
    public int PartySize { get; set; }

    [Required(ErrorMessage = "Guest name is required.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "Guest name must be between 2 and 100 characters.")]
    public string GuestName { get; set; } = string.Empty;

    [MaxLength(200, ErrorMessage = "Notes must be at most 200 characters.")]
    public string? Notes { get; set; }
}

public class DiningReservationDto
{
    public int Id { get; set; }
    public string ReservationCode { get; set; } = string.Empty;
    public string VenueId { get; set; } = string.Empty;
    public string VenueName { get; set; } = string.Empty;
    public int? GuestUserId { get; set; }
    public string GuestName { get; set; } = string.Empty;
    public string? GuestEmail { get; set; }
    public DateOnly ReservationDate { get; set; }
    public string ReservationTime { get; set; } = string.Empty;
    public int PartySize { get; set; }
    public DiningReservationStatus Status { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }
}
