using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Dtos.Reservations;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Reservations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.Api.Controllers;

[ApiController]
[Route("api/reservations")]
public class ReservationsController : ControllerBase
{
    private readonly IReservationService _reservationService;

    public ReservationsController(IReservationService reservationService)
    {
        _reservationService = reservationService;
    }

    [HttpPost]
    [Authorize(Policy = Policies.GuestUp)]
    public async Task<ActionResult<ReservationDto>> Create([FromBody] CreateReservationRequest request)
    {
        var currentUser = User.ToCurrentUser()
            ?? throw new UnauthorizedException("Authentication is required.");

        var result = await _reservationService.CreateAsync(request, currentUser);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpGet("my")]
    [Authorize(Policy = Policies.GuestUp)]
    public async Task<ActionResult<IReadOnlyList<ReservationDto>>> GetMy()
    {
        var currentUser = User.ToCurrentUser()
            ?? throw new UnauthorizedException("Authentication is required.");

        var result = await _reservationService.GetMyAsync(currentUser.Id);
        return Ok(result);
    }

    [HttpGet]
    [Authorize(Policy = Policies.StaffOnly)]
    public async Task<ActionResult<IReadOnlyList<ReservationDto>>> List([FromQuery] ReservationFilter filter)
    {
        var result = await _reservationService.ListAllAsync(filter);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    [Authorize(Policy = Policies.GuestUp)]
    public async Task<ActionResult<ReservationDto>> GetById(int id)
    {
        var currentUser = User.ToCurrentUser()
            ?? throw new UnauthorizedException("Authentication is required.");

        var result = await _reservationService.GetByIdAsync(id, currentUser);
        return Ok(result);
    }

    [HttpPut("{id:int}/cancel")]
    [Authorize(Policy = Policies.GuestUp)]
    public async Task<ActionResult<ReservationDto>> Cancel(int id)
    {
        var currentUser = User.ToCurrentUser()
            ?? throw new UnauthorizedException("Authentication is required.");

        var result = await _reservationService.CancelAsync(id, currentUser);
        return Ok(result);
    }

    [HttpPut("{id:int}/check-in")]
    [Authorize(Policy = Policies.StaffOnly)]
    public async Task<ActionResult<ReservationDto>> CheckIn(int id)
    {
        var result = await _reservationService.CheckInAsync(id);
        return Ok(result);
    }

    [HttpPut("{id:int}/check-out")]
    [Authorize(Policy = Policies.StaffOnly)]
    public async Task<ActionResult<ReservationDto>> CheckOut(int id)
    {
        var result = await _reservationService.CheckOutAsync(id);
        return Ok(result);
    }
}
