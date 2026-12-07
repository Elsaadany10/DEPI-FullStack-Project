using HotelManagement.Api.Models.Enums;

namespace HotelManagement.Api.Dtos.Reservations;

public class RoomSummaryDto
{
    public int Id { get; set; }
    public string RoomNumber { get; set; } = string.Empty;
    public int Floor { get; set; }
    public string RoomTypeName { get; set; } = string.Empty;
}

public class GuestSummaryDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
}

public class ReservationDto
{
    public int Id { get; set; }
    public string ReservationCode { get; set; } = string.Empty;
    public ReservationStatus Status { get; set; }
    public DateOnly CheckInDate { get; set; }
    public DateOnly CheckOutDate { get; set; }
    public int Nights { get; set; }
    public int NumberOfGuests { get; set; }
    public decimal NightlyRate { get; set; }
    public decimal TotalPrice { get; set; }
    public decimal TotalPaid { get; set; }
    public decimal Balance { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }
    public RoomSummaryDto Room { get; set; } = null!;
    public GuestSummaryDto Guest { get; set; } = null!;
}
