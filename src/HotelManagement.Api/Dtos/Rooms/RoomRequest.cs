using System.ComponentModel.DataAnnotations;

namespace HotelManagement.Api.Dtos.Rooms;

public class RoomRequest
{
    [Required(ErrorMessage = "Room number is required.")]
    [StringLength(10, MinimumLength = 1, ErrorMessage = "Room number must be between 1 and 10 characters.")]
    public string RoomNumber { get; set; } = string.Empty;

    [Range(0, 50, ErrorMessage = "Floor must be between 0 and 50.")]
    public int Floor { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "Room type is required.")]
    public int RoomTypeId { get; set; }

    [Required(ErrorMessage = "Status is required.")]
    public string Status { get; set; } = "Available";

    [MaxLength(300, ErrorMessage = "Notes must be at most 300 characters.")]
    public string? Notes { get; set; }
}
