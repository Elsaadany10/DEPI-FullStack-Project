using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Dtos.Payments;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Payments;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.Api.Controllers;

[ApiController]
[Route("api/reservations/{reservationId:int}/payments")]
[Authorize(Policy = Policies.StaffOnly)]
public class PaymentsController : ControllerBase
{
    private readonly IPaymentService _paymentService;

    public PaymentsController(IPaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    [HttpPost]
    public async Task<ActionResult<PaymentDto>> Create(int reservationId, [FromBody] CreatePaymentRequest request)
    {
        var currentUser = User.ToCurrentUser()
            ?? throw new UnauthorizedException("Authentication is required.");

        var result = await _paymentService.AddAsync(reservationId, request, currentUser);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpGet]
    public async Task<ActionResult<PaymentListDto>> GetByReservation(int reservationId)
    {
        var result = await _paymentService.GetByReservationAsync(reservationId);
        return Ok(result);
    }
}
