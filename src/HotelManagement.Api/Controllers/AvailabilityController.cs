using System.ComponentModel.DataAnnotations;
using HotelManagement.Api.Dtos.Availability;
using HotelManagement.Api.Services.Availability;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.Api.Controllers;

[ApiController]
[Route("api/availability")]
public class AvailabilityController : ControllerBase
{
    private readonly IAvailabilityService _availabilityService;

    public AvailabilityController(IAvailabilityService availabilityService)
    {
        _availabilityService = availabilityService;
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<AvailabilityResponse>> Search(
        [FromQuery, Required(ErrorMessage = "Check-in date is required.")] DateOnly? checkIn,
        [FromQuery, Required(ErrorMessage = "Check-out date is required.")] DateOnly? checkOut,
        [FromQuery, Required(ErrorMessage = "Number of guests is required.")] int? guests)
    {
        var result = await _availabilityService.SearchAsync(checkIn!.Value, checkOut!.Value, guests!.Value);
        return Ok(result);
    }
}
