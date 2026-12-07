using HotelManagement.Api.Dtos.Reservations;
using HotelManagement.Api.Security;

namespace HotelManagement.Api.Services.Reservations;

public interface IReservationService
{
    Task<ReservationDto> CreateAsync(CreateReservationRequest request, CurrentUser currentUser);
    Task<IReadOnlyList<ReservationDto>> GetMyAsync(int userId);
    Task<IReadOnlyList<ReservationDto>> ListAllAsync(ReservationFilter filter);
    Task<ReservationDto> GetByIdAsync(int id, CurrentUser currentUser);
    Task<ReservationDto> CancelAsync(int id, CurrentUser currentUser);
    Task<ReservationDto> CheckInAsync(int id);
    Task<ReservationDto> CheckOutAsync(int id);
}
