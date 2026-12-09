using HotelManagement.Api.Dtos.Dashboard;

namespace HotelManagement.Api.Services.Dashboard;

public interface IDashboardService
{
    Task<DashboardSummaryDto> GetSummaryAsync(
        DateOnly? date = null,
        string? range = null,
        DateOnly? from = null,
        DateOnly? to = null);
}
