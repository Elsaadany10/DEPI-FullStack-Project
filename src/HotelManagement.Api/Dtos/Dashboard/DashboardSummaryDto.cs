namespace HotelManagement.Api.Dtos.Dashboard;

public class DashboardSummaryDto
{
    public DateOnly Today { get; set; }
    public int TotalRooms { get; set; }
    public int RoomsInMaintenance { get; set; }
    public int RoomsAvailableTonight { get; set; }
    public int RoomsOccupiedTonight { get; set; }
    public int ArrivalsToday { get; set; }
    public int DeparturesToday { get; set; }
    public int CurrentlyCheckedIn { get; set; }
    public int UpcomingConfirmed { get; set; }
    public decimal PaymentsCollectedToday { get; set; }
}
