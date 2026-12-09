using HotelManagement.Api.Common;
using HotelManagement.Api.Common.Exceptions;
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

    public async Task<DashboardSummaryDto> GetSummaryAsync(
        DateOnly? date = null,
        string? range = null,
        DateOnly? from = null,
        DateOnly? to = null)
    {
        var today = _clock.Today;
        var selectedDate = date ?? today;
        var (activeRange, rangeStart, rangeEnd) = ResolveRange(selectedDate, range, from, to);

        var selectedNextDay = selectedDate.AddDays(1);
        var selectedDateStart = selectedDate.ToDateTime(TimeOnly.MinValue);
        var selectedNextDayStart = selectedNextDay.ToDateTime(TimeOnly.MinValue);

        var rangeStartTime = rangeStart.ToDateTime(TimeOnly.MinValue);
        var rangeEndExclusiveTime = rangeEnd.AddDays(1).ToDateTime(TimeOnly.MinValue);

        var monthStart = new DateOnly(selectedDate.Year, selectedDate.Month, 1);
        var nextMonthStart = monthStart.AddMonths(1);
        var monthStartTime = monthStart.ToDateTime(TimeOnly.MinValue);
        var nextMonthStartTime = nextMonthStart.ToDateTime(TimeOnly.MinValue);

        var activeRoomTypes = await _db.RoomTypes
            .AsNoTracking()
            .Where(rt => rt.IsActive)
            .OrderBy(rt => rt.PricePerNight)
            .ThenBy(rt => rt.Id)
            .Select(rt => new { rt.Id, rt.Name })
            .ToListAsync();

        var rooms = await _db.Rooms
            .AsNoTracking()
            .Select(r => new
            {
                r.Id,
                r.RoomTypeId,
                r.Status,
                IsRoomTypeActive = r.RoomType.IsActive
            })
            .ToListAsync();

        var totalRooms = rooms.Count;
        var roomsInMaintenance = rooms.Count(r => r.Status == RoomStatus.Maintenance);

        var isPastDate = selectedDate < today;

        var occupiedRoomIds = await _db.Reservations
            .AsNoTracking()
            .Where(res => (isPastDate
                    ? (res.Status == ReservationStatus.Confirmed || res.Status == ReservationStatus.CheckedIn || res.Status == ReservationStatus.CheckedOut)
                    : (res.Status == ReservationStatus.Confirmed || res.Status == ReservationStatus.CheckedIn))
                && res.CheckInDate < selectedNextDay
                && res.CheckOutDate > selectedDate)
            .Select(res => res.RoomId)
            .Distinct()
            .ToListAsync();

        var occupiedSet = occupiedRoomIds.ToHashSet();
        var roomsOccupiedTonight = occupiedSet.Count;
        var roomsAvailableTonight = rooms.Count(r =>
            r.Status == RoomStatus.Available
            && r.IsRoomTypeActive
            && !occupiedSet.Contains(r.Id));

        var availableRoomsByType = activeRoomTypes
            .Select(rt =>
            {
                var typeRooms = rooms.Where(r => r.RoomTypeId == rt.Id).ToList();
                var typeMaintenance = typeRooms.Count(r => r.Status == RoomStatus.Maintenance);
                var typeOccupied = typeRooms.Count(r => occupiedSet.Contains(r.Id));
                var typeAvailable = typeRooms.Count(r => r.Status == RoomStatus.Available && !occupiedSet.Contains(r.Id));

                return new RoomTypeAvailabilityDto
                {
                    RoomTypeId = rt.Id,
                    RoomTypeName = rt.Name,
                    TotalRooms = typeRooms.Count,
                    AvailableRooms = typeAvailable,
                    OccupiedRooms = typeOccupied,
                    MaintenanceRooms = typeMaintenance
                };
            })
            .ToList();

        var arrivalsSelectedDate = await _db.Reservations
            .AsNoTracking()
            .CountAsync(res => (isPastDate
                    ? res.Status != ReservationStatus.Cancelled
                    : res.Status == ReservationStatus.Confirmed)
                && res.CheckInDate == selectedDate);

        var departuresSelectedDate = await _db.Reservations
            .AsNoTracking()
            .CountAsync(res => (isPastDate
                    ? (res.Status == ReservationStatus.CheckedIn || res.Status == ReservationStatus.CheckedOut)
                    : res.Status == ReservationStatus.CheckedIn)
                && res.CheckOutDate == selectedDate);

        var currentlyCheckedIn = isPastDate
            ? await _db.Reservations
                .AsNoTracking()
                .CountAsync(res => (res.Status == ReservationStatus.CheckedIn || res.Status == ReservationStatus.CheckedOut)
                    && res.CheckInDate <= selectedDate
                    && res.CheckOutDate > selectedDate)
            : await _db.Reservations
                .AsNoTracking()
                .CountAsync(res => res.Status == ReservationStatus.CheckedIn);

        var upcomingConfirmed = await _db.Reservations
            .AsNoTracking()
            .CountAsync(res => res.Status == ReservationStatus.Confirmed && res.CheckInDate > selectedDate);

        var paymentsCollectedOnDate = await _db.Payments
            .AsNoTracking()
            .Where(p => p.PaidAt >= selectedDateStart && p.PaidAt < selectedNextDayStart)
            .SumAsync(p => (decimal?)p.Amount) ?? 0m;

        var periodRevenue = await _db.Payments
            .AsNoTracking()
            .Where(p => p.PaidAt >= rangeStartTime && p.PaidAt < rangeEndExclusiveTime)
            .SumAsync(p => (decimal?)p.Amount) ?? 0m;

        var monthlyRevenue = await _db.Payments
            .AsNoTracking()
            .Where(p => p.PaidAt >= monthStartTime && p.PaidAt < nextMonthStartTime)
            .SumAsync(p => (decimal?)p.Amount) ?? 0m;

        var diningSelectedDate = await _db.DiningReservations
            .AsNoTracking()
            .CountAsync(d => d.Status != DiningReservationStatus.Cancelled
                && d.ReservationDate == selectedDate);

        var diningInRange = await _db.DiningReservations
            .AsNoTracking()
            .CountAsync(d => d.Status != DiningReservationStatus.Cancelled
                && d.ReservationDate >= rangeStart
                && d.ReservationDate <= rangeEnd);

        return new DashboardSummaryDto
        {
            Today = today,
            SelectedDate = selectedDate,
            RangeStart = rangeStart,
            RangeEnd = rangeEnd,
            ActiveRange = activeRange,
            TotalRooms = totalRooms,
            RoomsInMaintenance = roomsInMaintenance,
            RoomsAvailableTonight = roomsAvailableTonight,
            RoomsOccupiedTonight = roomsOccupiedTonight,
            ArrivalsToday = arrivalsSelectedDate,
            DeparturesToday = departuresSelectedDate,
            CurrentlyCheckedIn = currentlyCheckedIn,
            UpcomingConfirmed = upcomingConfirmed,
            PaymentsCollectedToday = paymentsCollectedOnDate,
            PeriodRevenue = periodRevenue,
            MonthlyRevenue = monthlyRevenue,
            DiningReservationsSelectedDate = diningSelectedDate,
            DiningReservationsInRange = diningInRange,
            AvailableRoomsByType = availableRoomsByType
        };
    }

    private static (string ActiveRange, DateOnly RangeStart, DateOnly RangeEnd) ResolveRange(
        DateOnly selectedDate,
        string? range,
        DateOnly? from,
        DateOnly? to)
    {
        var normalized = string.IsNullOrWhiteSpace(range)
            ? "day"
            : range.Trim().ToLowerInvariant();

        string activeRange;
        DateOnly rangeStart;
        DateOnly rangeEnd;

        switch (normalized)
        {
            case "day":
            case "today":
                activeRange = "day";
                rangeStart = selectedDate;
                rangeEnd = selectedDate;
                break;

            case "last7days":
            case "7days":
                activeRange = "last7days";
                rangeStart = selectedDate.AddDays(-6);
                rangeEnd = selectedDate;
                break;

            case "month":
            case "thismonth":
                activeRange = "month";
                rangeStart = new DateOnly(selectedDate.Year, selectedDate.Month, 1);
                rangeEnd = new DateOnly(
                    selectedDate.Year,
                    selectedDate.Month,
                    DateTime.DaysInMonth(selectedDate.Year, selectedDate.Month));
                break;

            default:
                throw new ValidationException(
                    "Validation failed.",
                    new Dictionary<string, string[]>
                    {
                        ["range"] = ["Range must be 'day', 'last7days', or 'month'."]
                    });
        }

        if (from.HasValue)
        {
            rangeStart = from.Value;
        }

        if (to.HasValue)
        {
            rangeEnd = to.Value;
        }

        if (rangeEnd < rangeStart)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["to"] = ["End date cannot be earlier than start date."]
                });
        }

        return (activeRange, rangeStart, rangeEnd);
    }
}
