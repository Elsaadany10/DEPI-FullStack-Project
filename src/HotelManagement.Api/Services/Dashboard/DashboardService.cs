using HotelManagement.Api.Common;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Dashboard;
using HotelManagement.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Api.Services.Dashboard;

public class DashboardService : IDashboardService
{
    private readonly AppDbContext _db;
    private readonly IClock _clock;

    public DashboardService(AppDbContext db, IClock clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<DashboardSummaryDto> GetSummaryAsync()
    {
        var today = _clock.Today;
        var tomorrow = today.AddDays(1);
        var todayStart = today.ToDateTime(TimeOnly.MinValue);
        var tomorrowStart = tomorrow.ToDateTime(TimeOnly.MinValue);

        var totalRooms = await _db.Rooms.AsNoTracking().CountAsync();
        var roomsInMaintenance = await _db.Rooms
            .AsNoTracking()
            .CountAsync(r => r.Status == RoomStatus.Maintenance);

        var activeAvailableRoomIds = await _db.Rooms
            .AsNoTracking()
            .Where(r => r.Status == RoomStatus.Available && r.RoomType.IsActive)
            .Select(r => r.Id)
            .ToListAsync();

        var occupiedRoomIds = await _db.Reservations
            .AsNoTracking()
            .Where(res => (res.Status == ReservationStatus.Confirmed || res.Status == ReservationStatus.CheckedIn)
                && res.CheckInDate < tomorrow
                && res.CheckOutDate > today)
            .Select(res => res.RoomId)
            .Distinct()
            .ToListAsync();

        var occupiedSet = occupiedRoomIds.ToHashSet();
        var roomsOccupiedTonight = occupiedSet.Count;
        var roomsAvailableTonight = activeAvailableRoomIds.Count(id => !occupiedSet.Contains(id));

        var arrivalsToday = await _db.Reservations
            .AsNoTracking()
            .CountAsync(res => res.Status == ReservationStatus.Confirmed && res.CheckInDate == today);

        var departuresToday = await _db.Reservations
            .AsNoTracking()
            .CountAsync(res => res.Status == ReservationStatus.CheckedIn && res.CheckOutDate == today);

        var currentlyCheckedIn = await _db.Reservations
            .AsNoTracking()
            .CountAsync(res => res.Status == ReservationStatus.CheckedIn);

        var upcomingConfirmed = await _db.Reservations
            .AsNoTracking()
            .CountAsync(res => res.Status == ReservationStatus.Confirmed && res.CheckInDate > today);

        var paymentsCollectedToday = await _db.Payments
            .AsNoTracking()
            .Where(p => p.PaidAt >= todayStart && p.PaidAt < tomorrowStart)
            .SumAsync(p => (decimal?)p.Amount) ?? 0m;

        return new DashboardSummaryDto
        {
            Today = today,
            TotalRooms = totalRooms,
            RoomsInMaintenance = roomsInMaintenance,
            RoomsAvailableTonight = roomsAvailableTonight,
            RoomsOccupiedTonight = roomsOccupiedTonight,
            ArrivalsToday = arrivalsToday,
            DeparturesToday = departuresToday,
            CurrentlyCheckedIn = currentlyCheckedIn,
            UpcomingConfirmed = upcomingConfirmed,
            PaymentsCollectedToday = paymentsCollectedToday
        };
    }
}
