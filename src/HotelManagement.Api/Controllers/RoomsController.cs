using HotelManagement.Api.Dtos.Rooms;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Rooms;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.Api.Controllers;

[ApiController]
[Route("api/rooms")]
public class RoomsController : ControllerBase
{
    private readonly IRoomService _roomService;

    public RoomsController(IRoomService roomService)
    {
        _roomService = roomService;
    }

    [HttpGet]
    [Authorize(Policy = Policies.StaffOnly)]
    public async Task<ActionResult<IReadOnlyList<RoomDto>>> List(
        [FromQuery] int? roomTypeId,
        [FromQuery] RoomStatus? status)
    {
        var result = await _roomService.ListAsync(roomTypeId, status);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    [Authorize(Policy = Policies.StaffOnly)]
    public async Task<ActionResult<RoomDto>> GetById(int id)
    {
        var result = await _roomService.GetByIdAsync(id);
        return Ok(result);
    }

    [HttpPost]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<ActionResult<RoomDto>> Create([FromBody] RoomRequest request)
    {
        var result = await _roomService.CreateAsync(request);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPut("{id:int}")]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<ActionResult<RoomDto>> Update(int id, [FromBody] RoomRequest request)
    {
        var result = await _roomService.UpdateAsync(id, request);
        return Ok(result);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<IActionResult> Delete(int id)
    {
        await _roomService.DeleteAsync(id);
        return NoContent();
    }
}
