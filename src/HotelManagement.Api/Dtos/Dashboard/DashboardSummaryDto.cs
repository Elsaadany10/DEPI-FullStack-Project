namespace HotelManagement.Api.Dtos.Dashboard;

public class DashboardSummaryDto
{
    public DateOnly Today { get; set; }
    public DateOnly SelectedDate { get; set; }
    public DateOnly RangeStart { get; set; }
    public DateOnly RangeEnd { get; set; }
    public string ActiveRange { get; set; } = "day";
    public int TotalRooms { get; set; }
    public int RoomsInMaintenance { get; set; }
    public int RoomsAvailableTonight { get; set; }
    public int RoomsOccupiedTonight { get; set; }
    public int ArrivalsToday { get; set; }
    public int DeparturesToday { get; set; }
    public int CurrentlyCheckedIn { get; set; }
    public int UpcomingConfirmed { get; set; }
    public decimal PaymentsCollectedToday { get; set; }
    public decimal PeriodRevenue { get; set; }
    public decimal MonthlyRevenue { get; set; }
    public int DiningReservationsSelectedDate { get; set; }
    public int DiningReservationsInRange { get; set; }
    public IReadOnlyList<RoomTypeAvailabilityDto> AvailableRoomsByType { get; set; } = Array.Empty<RoomTypeAvailabilityDto>();
}

public class RoomTypeAvailabilityDto
{
    public int RoomTypeId { get; set; }
    public string RoomTypeName { get; set; } = string.Empty;
    public int TotalRooms { get; set; }
    public int AvailableRooms { get; set; }
    public int OccupiedRooms { get; set; }
    public int MaintenanceRooms { get; set; }
}
