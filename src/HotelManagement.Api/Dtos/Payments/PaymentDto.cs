using HotelManagement.Api.Models.Enums;

namespace HotelManagement.Api.Dtos.Payments;

public class RecordedByDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
}

public class PaymentDto
{
    public int Id { get; set; }
    public int ReservationId { get; set; }
    public decimal Amount { get; set; }
    public PaymentMethod Method { get; set; }
    public DateTime PaidAt { get; set; }
    public RecordedByDto RecordedBy { get; set; } = null!;
    public string? Notes { get; set; }
}
