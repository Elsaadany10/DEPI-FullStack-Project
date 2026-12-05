using System.ComponentModel.DataAnnotations;

namespace HotelManagement.Api.Dtos.RoomTypes;

public class RoomTypeRequest
{
    [Required(ErrorMessage = "Name is required.")]
    [StringLength(60, MinimumLength = 2, ErrorMessage = "Name must be between 2 and 60 characters.")]
    public string Name { get; set; } = string.Empty;

    [MaxLength(500, ErrorMessage = "Description must be at most 500 characters.")]
    public string? Description { get; set; }

    [Range(0.01, 100000.00, ErrorMessage = "Price per night must be greater than 0 and at most 100000.")]
    public decimal PricePerNight { get; set; }

    [Range(1, 10, ErrorMessage = "Max guests must be between 1 and 10.")]
    public int MaxGuests { get; set; }

    [MaxLength(300, ErrorMessage = "Image URL must be at most 300 characters.")]
    public string? ImageUrl { get; set; }

    public bool IsActive { get; set; } = true;
}
