using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Dtos.Users;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Users;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Policy = Policies.AdminOnly)]
public class UsersController : ControllerBase
{
    private readonly IUserService _userService;

    public UsersController(IUserService userService)
    {
        _userService = userService;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<UserDto>>> List(
        [FromQuery] UserRole? role,
        [FromQuery] bool? isActive)
    {
        var result = await _userService.ListAsync(role, isActive);
        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<UserDto>> Create([FromBody] CreateStaffRequest request)
    {
        var result = await _userService.CreateStaffAsync(request);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<UserDto>> Update(int id, [FromBody] UpdateUserRequest request)
    {
        var currentUser = User.ToCurrentUser()
            ?? throw new UnauthorizedException("Authentication is required.");

        var result = await _userService.UpdateAsync(id, request, currentUser);
        return Ok(result);
    }
}
