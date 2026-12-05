using HotelManagement.Api.Common.Exceptions;

namespace HotelManagement.Api.Services.Reservations;

/// <summary>
/// Pure, unit-testable booking date, overlap, and pricing rules (BR-01 to BR-06).
/// </summary>
public static class BookingRules
{
    public const int MaxStayNights = 30;

    /// <summary>
    /// BR-06: Strict inequality allows same-day turnover when one stay ends on the day another starts.
    /// </summary>
    public static bool Overlaps(
        DateOnly existingCheckIn,
        DateOnly existingCheckOut,
        DateOnly newCheckIn,
        DateOnly newCheckOut)
    {
        return existingCheckIn < newCheckOut && existingCheckOut > newCheckIn;
    }

    public static int CalculateNights(DateOnly checkInDate, DateOnly checkOutDate)
    {
        return checkOutDate.DayNumber - checkInDate.DayNumber;
    }

    /// <summary>
    /// BR-05: Total price equals nights multiplied by the room type's nightly rate.
    /// </summary>
    public static decimal CalculateTotalPrice(int nights, decimal nightlyRate)
    {
        return nights * nightlyRate;
    }

    /// <summary>
    /// Validates BR-01 (check-in today or later), BR-02 (check-out after check-in), and BR-03 (max 30 nights).
    /// </summary>
    public static void ValidateStayDates(
        DateOnly checkInDate,
        DateOnly checkOutDate,
        DateOnly today,
        string checkInField = "checkInDate",
        string checkOutField = "checkOutDate")
    {
        var errors = new Dictionary<string, string[]>();

        // BR-01
        if (checkInDate < today)
        {
            errors[checkInField] = ["Check-in date must be today or later."];
        }

        // BR-02
        if (checkOutDate <= checkInDate)
        {
            errors[checkOutField] = ["Check-out must be after check-in."];
        }
        else if (CalculateNights(checkInDate, checkOutDate) > MaxStayNights)
        {
            // BR-03
            errors[checkOutField] = ["A stay cannot exceed 30 nights."];
        }

        if (errors.Count > 0)
        {
            throw new ValidationException("Validation failed.", errors);
        }
    }
}
