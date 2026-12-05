using HotelManagement.Api.Dtos.RoomTypes;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.RoomTypes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.Api.Controllers;

[ApiController]
[Route("api/room-types")]
public class RoomTypesController : ControllerBase
{
    private readonly IRoomTypeService _roomTypeService;

    public RoomTypesController(IRoomTypeService roomTypeService)
    {
        _roomTypeService = roomTypeService;
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<RoomTypeDto>>> List([FromQuery] bool includeInactive = false)
    {
        var result = await _roomTypeService.ListAsync(includeInactive, User.ToCurrentUser());
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    [AllowAnonymous]
    public async Task<ActionResult<RoomTypeDto>> GetById(int id)
    {
        var result = await _roomTypeService.GetByIdAsync(id, User.ToCurrentUser());
        return Ok(result);
    }

    [HttpPost]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<ActionResult<RoomTypeDto>> Create([FromBody] RoomTypeRequest request)
    {
        var result = await _roomTypeService.CreateAsync(request);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPut("{id:int}")]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<ActionResult<RoomTypeDto>> Update(int id, [FromBody] RoomTypeRequest request)
    {
        var result = await _roomTypeService.UpdateAsync(id, request);
        return Ok(result);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<IActionResult> Deactivate(int id)
    {
        await _roomTypeService.DeactivateAsync(id);
        return NoContent();
    }
}
