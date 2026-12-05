using HotelManagement.Api.Dtos.Dashboard;

namespace HotelManagement.Api.Services.Dashboard;

public interface IDashboardService
{
    Task<DashboardSummaryDto> GetSummaryAsync();
}
