using HotelManagement.Api.Dtos.Rooms;
using HotelManagement.Api.Models.Enums;

namespace HotelManagement.Api.Services.Rooms;

public interface IRoomService
{
    Task<IReadOnlyList<RoomDto>> ListAsync(int? roomTypeId, RoomStatus? status);
    Task<RoomDto> GetByIdAsync(int id);
    Task<RoomDto> CreateAsync(RoomRequest request);
    Task<RoomDto> UpdateAsync(int id, RoomRequest request);
    Task DeleteAsync(int id);
}
