using System.ComponentModel.DataAnnotations;

namespace HotelManagement.Api.Dtos.Reservations;

public class CreateReservationRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "Room type is required.")]
    public int RoomTypeId { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "Guest user ID must be valid.")]
    public int? GuestUserId { get; set; }

    [Required(ErrorMessage = "Check-in date is required.")]
    public DateOnly CheckInDate { get; set; }

    [Required(ErrorMessage = "Check-out date is required.")]
    public DateOnly CheckOutDate { get; set; }

    [Range(1, 10, ErrorMessage = "Number of guests must be between 1 and 10.")]
    public int NumberOfGuests { get; set; }

    [MaxLength(300, ErrorMessage = "Notes must be at most 300 characters.")]
    public string? Notes { get; set; }
}
