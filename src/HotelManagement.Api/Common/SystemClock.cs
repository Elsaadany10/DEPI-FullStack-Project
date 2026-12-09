namespace HotelManagement.Api.Common;

public class SystemClock : IClock
{
    public DateOnly Today => DateOnly.FromDateTime(DateTime.UtcNow.Date);
    public DateTime Now => DateTime.UtcNow;
}
