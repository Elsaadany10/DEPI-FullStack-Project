using HotelManagement.Api.Dtos.Dining;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;

namespace HotelManagement.Api.Services.Dining;

public interface IDiningReservationService
{
    Task<DiningReservationDto> CreateAsync(CreateDiningReservationRequest request, CurrentUser? currentUser);
    Task<IReadOnlyList<DiningReservationDto>> GetMyAsync(int userId);
    Task<IReadOnlyList<DiningReservationDto>> ListAllAsync(DiningReservationStatus? status, string? venueId, string? search);
    Task<DiningReservationDto> CancelAsync(int id, CurrentUser currentUser);
    Task<DiningReservationDto> SeatAsync(int id);
    Task<DiningReservationDto> CompleteAsync(int id);
}
