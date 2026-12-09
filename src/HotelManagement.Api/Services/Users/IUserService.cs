using HotelManagement.Api.Dtos.Users;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;

namespace HotelManagement.Api.Services.Users;

public interface IUserService
{
    Task<IReadOnlyList<UserDto>> ListAsync(UserRole? role, bool? isActive);
    Task<UserDto> CreateStaffAsync(CreateStaffRequest request);
    Task<UserDto> UpdateAsync(int id, UpdateUserRequest request, CurrentUser currentUser);
    Task DeleteAsync(int id, CurrentUser currentUser);
}
