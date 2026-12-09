using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Dtos.Dining;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Dining;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.Api.Controllers;

[ApiController]
[Route("api/dining-reservations")]
public class DiningReservationsController : ControllerBase
{
    private readonly IDiningReservationService _diningService;

    public DiningReservationsController(IDiningReservationService diningService)
    {
        _diningService = diningService;
    }

    [HttpPost]
    [Authorize(Policy = Policies.GuestUp)]
    public async Task<ActionResult<DiningReservationDto>> Create([FromBody] CreateDiningReservationRequest request)
    {
        var currentUser = User.ToCurrentUser()
            ?? throw new UnauthorizedException("Authentication is required.");

        var result = await _diningService.CreateAsync(request, currentUser);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpGet("my")]
    [Authorize(Policy = Policies.GuestUp)]
    public async Task<ActionResult<IReadOnlyList<DiningReservationDto>>> GetMy()
    {
        var currentUser = User.ToCurrentUser()
            ?? throw new UnauthorizedException("Authentication is required.");

        var result = await _diningService.GetMyAsync(currentUser.Id);
        return Ok(result);
    }

    [HttpGet]
    [Authorize(Policy = Policies.StaffOnly)]
    public async Task<ActionResult<IReadOnlyList<DiningReservationDto>>> List(
        [FromQuery] DiningReservationStatus? status,
        [FromQuery] string? venueId,
        [FromQuery] string? search)
    {
        var result = await _diningService.ListAllAsync(status, venueId, search);
        return Ok(result);
    }

    [HttpPut("{id:int}/cancel")]
    [Authorize(Policy = Policies.GuestUp)]
    public async Task<ActionResult<DiningReservationDto>> Cancel(int id)
    {
        var currentUser = User.ToCurrentUser()
            ?? throw new UnauthorizedException("Authentication is required.");

        var result = await _diningService.CancelAsync(id, currentUser);
        return Ok(result);
    }

    [HttpPut("{id:int}/seat")]
    [Authorize(Policy = Policies.StaffOnly)]
    public async Task<ActionResult<DiningReservationDto>> Seat(int id)
    {
        var result = await _diningService.SeatAsync(id);
        return Ok(result);
    }

    [HttpPut("{id:int}/complete")]
    [Authorize(Policy = Policies.StaffOnly)]
    public async Task<ActionResult<DiningReservationDto>> Complete(int id)
    {
        var result = await _diningService.CompleteAsync(id);
        return Ok(result);
    }
}
