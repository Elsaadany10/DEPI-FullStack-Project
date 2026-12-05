using System.ComponentModel.DataAnnotations;

namespace HotelManagement.Api.Dtos.Payments;

public class CreatePaymentRequest
{
    [Range(0.01, double.MaxValue, ErrorMessage = "Amount must be greater than 0.")]
    public decimal Amount { get; set; }

    [Required(ErrorMessage = "Payment method is required.")]
    public string Method { get; set; } = string.Empty;

    [MaxLength(300, ErrorMessage = "Notes must be at most 300 characters.")]
    public string? Notes { get; set; }
}
