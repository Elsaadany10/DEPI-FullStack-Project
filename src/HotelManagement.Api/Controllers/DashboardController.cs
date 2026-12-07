using HotelManagement.Api.Dtos.Dashboard;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Dashboard;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.Api.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize(Policy = Policies.StaffOnly)]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;

    public DashboardController(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [HttpGet("summary")]
    public async Task<ActionResult<DashboardSummaryDto>> Summary()
    {
        var result = await _dashboardService.GetSummaryAsync();
        return Ok(result);
    }
}
