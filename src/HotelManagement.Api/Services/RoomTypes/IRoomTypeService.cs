using HotelManagement.Api.Dtos.RoomTypes;
using HotelManagement.Api.Security;

namespace HotelManagement.Api.Services.RoomTypes;

public interface IRoomTypeService
{
    Task<IReadOnlyList<RoomTypeDto>> ListAsync(bool includeInactive, CurrentUser? currentUser);
    Task<RoomTypeDto> GetByIdAsync(int id, CurrentUser? currentUser);
    Task<RoomTypeDto> CreateAsync(RoomTypeRequest request);
    Task<RoomTypeDto> UpdateAsync(int id, RoomTypeRequest request);
    Task DeactivateAsync(int id);
}
