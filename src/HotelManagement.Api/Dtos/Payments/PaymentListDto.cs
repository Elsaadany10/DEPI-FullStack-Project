namespace HotelManagement.Api.Dtos.Payments;

public class PaymentListDto
{
    public int ReservationId { get; set; }
    public decimal TotalPrice { get; set; }
    public decimal TotalPaid { get; set; }
    public decimal Balance { get; set; }
    public IReadOnlyList<PaymentDto> Payments { get; set; } = Array.Empty<PaymentDto>();
}
