using HotelManagement.Api.Services.Reservations;

namespace HotelManagement.Tests.Services.Reservations;

public class BookingRulesTests
{
    private static readonly DateOnly ExistingIn = new(2026, 12, 10);
    private static readonly DateOnly ExistingOut = new(2026, 12, 13);

    // TC-RULE-01*
    [Fact]
    public void Overlaps_NewCheckInEqualsExistingCheckOut_ReturnsFalse()
    {
        // Arrange & Act
        var overlaps = BookingRules.Overlaps(ExistingIn, ExistingOut, new DateOnly(2026, 12, 13), new DateOnly(2026, 12, 15));

        // Assert
        Assert.False(overlaps);
    }

    // TC-RULE-02*
    [Fact]
    public void Overlaps_NewCheckOutEqualsExistingCheckIn_ReturnsFalse()
    {
        // Arrange & Act
        var overlaps = BookingRules.Overlaps(ExistingIn, ExistingOut, new DateOnly(2026, 12, 8), new DateOnly(2026, 12, 10));

        // Assert
        Assert.False(overlaps);
    }

    // TC-RULE-03*
    [Fact]
    public void Overlaps_NewStayInsideExisting_ReturnsTrue()
    {
        // Arrange & Act
        var overlaps = BookingRules.Overlaps(ExistingIn, ExistingOut, new DateOnly(2026, 12, 11), new DateOnly(2026, 12, 12));

        // Assert
        Assert.True(overlaps);
    }

    // TC-RULE-04*
    [Fact]
    public void Overlaps_NewStayStartsBeforeAndEndsInside_ReturnsTrue()
    {
        // Arrange & Act
        var overlaps = BookingRules.Overlaps(ExistingIn, ExistingOut, new DateOnly(2026, 12, 9), new DateOnly(2026, 12, 11));

        // Assert
        Assert.True(overlaps);
    }

    // TC-RULE-05*
    [Fact]
    public void Overlaps_NewStayStartsInsideAndEndsAfter_ReturnsTrue()
    {
        // Arrange & Act
        var overlaps = BookingRules.Overlaps(ExistingIn, ExistingOut, new DateOnly(2026, 12, 12), new DateOnly(2026, 12, 14));

        // Assert
        Assert.True(overlaps);
    }

    // TC-RULE-06*
    [Fact]
    public void Overlaps_NewStayContainsExisting_ReturnsTrue()
    {
        // Arrange & Act
        var overlaps = BookingRules.Overlaps(ExistingIn, ExistingOut, new DateOnly(2026, 12, 8), new DateOnly(2026, 12, 14));

        // Assert
        Assert.True(overlaps);
    }

    // TC-RULE-07*
    [Fact]
    public void Overlaps_SameDates_ReturnsTrue()
    {
        // Arrange & Act
        var overlaps = BookingRules.Overlaps(ExistingIn, ExistingOut, ExistingIn, ExistingOut);

        // Assert
        Assert.True(overlaps);
    }

    // TC-RULE-08*
    [Fact]
    public void Overlaps_CompletelyAfter_ReturnsFalse()
    {
        // Arrange & Act
        var overlaps = BookingRules.Overlaps(ExistingIn, ExistingOut, new DateOnly(2026, 12, 14), new DateOnly(2026, 12, 16));

        // Assert
        Assert.False(overlaps);
    }

    // TC-RULE-09*
    [Fact]
    public void CalculateNights_TwoDates_ReturnsDifferenceInDays()
    {
        // Arrange & Act
        var nights = BookingRules.CalculateNights(new DateOnly(2026, 12, 10), new DateOnly(2026, 12, 13));

        // Assert
        Assert.Equal(3, nights);
    }

    // TC-RULE-10*
    [Fact]
    public void CalculateTotalPrice_NightsAndRate_ReturnsProduct()
    {
        // Arrange & Act
        var total = BookingRules.CalculateTotalPrice(3, 1200m);

        // Assert
        Assert.Equal(3600m, total);
    }
}
