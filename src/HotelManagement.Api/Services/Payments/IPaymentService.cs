using HotelManagement.Api.Dtos.Payments;
using HotelManagement.Api.Security;

namespace HotelManagement.Api.Services.Payments;

public interface IPaymentService
{
    Task<PaymentDto> AddAsync(int reservationId, CreatePaymentRequest request, CurrentUser currentUser);
    Task<PaymentListDto> GetByReservationAsync(int reservationId);
}
