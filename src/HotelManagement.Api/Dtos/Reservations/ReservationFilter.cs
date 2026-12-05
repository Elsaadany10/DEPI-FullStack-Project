using HotelManagement.Api.Models.Enums;

namespace HotelManagement.Api.Dtos.Reservations;

public class ReservationFilter
{
    public ReservationStatus? Status { get; set; }
    public DateOnly? CheckInFrom { get; set; }
    public DateOnly? CheckInTo { get; set; }
    public string? Search { get; set; }
}
