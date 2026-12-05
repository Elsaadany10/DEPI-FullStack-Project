using HotelManagement.Api.Models.Enums;

namespace HotelManagement.Api.Dtos.Rooms;

public class RoomDto
{
    public int Id { get; set; }
    public string RoomNumber { get; set; } = string.Empty;
    public int Floor { get; set; }
    public int RoomTypeId { get; set; }
    public string RoomTypeName { get; set; } = string.Empty;
    public RoomStatus Status { get; set; }
    public string? Notes { get; set; }
}
