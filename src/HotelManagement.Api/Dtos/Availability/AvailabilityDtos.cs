namespace HotelManagement.Api.Dtos.Availability;

public class AvailableRoomTypeDto
{
    public int RoomTypeId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal PricePerNight { get; set; }
    public int MaxGuests { get; set; }
    public string? ImageUrl { get; set; }
    public int AvailableRooms { get; set; }
    public decimal TotalPrice { get; set; }
}

public class AvailabilityResponse
{
    public DateOnly CheckIn { get; set; }
    public DateOnly CheckOut { get; set; }
    public int Nights { get; set; }
    public int Guests { get; set; }
    public IReadOnlyList<AvailableRoomTypeDto> Results { get; set; } = Array.Empty<AvailableRoomTypeDto>();
}
