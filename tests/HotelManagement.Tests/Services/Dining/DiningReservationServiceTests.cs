using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Dining;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Dining;
using HotelManagement.Tests.TestHelpers;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Tests.Services.Dining;

public class DiningReservationServiceTests
{
    private static readonly DateOnly Today = new(2026, 12, 6);
    private static readonly CurrentUser Guest1 = new(1, "mona@example.com", Roles.Guest);
    private static readonly CurrentUser Guest2 = new(2, "karim@example.com", Roles.Guest);
    private static readonly CurrentUser StaffCaller = new(3, "sara@nileview.example", Roles.Receptionist);

    private static (DiningReservationService Service, AppDbContext Db) CreateSut()
    {
        var db = TestDb.CreateInMemoryContext();
        var clock = new FakeClock(today: Today, now: Today.ToDateTime(new TimeOnly(15, 0)));
        return (new DiningReservationService(db, clock), db);
    }

    [Fact]
    public async Task CreateAsync_LoggedInGuest_SavesWithGuestIdAndConfirmedStatus()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.Add(TestData.CreateUser(id: 1, fullName: "Mona Adel", email: "mona@example.com"));
        await db.SaveChangesAsync();

        // Act
        var result = await service.CreateAsync(new CreateDiningReservationRequest
        {
            VenueId = "terrace",
            ReservationDate = Today,
            ReservationTime = "19:30",
            PartySize = 2,
            GuestName = "Mona Adel",
            Notes = "Window table"
        }, Guest1);

        // Assert
        Assert.StartsWith("DIN-", result.ReservationCode);
        Assert.Equal("Al-Nile Terrace", result.VenueName);
        Assert.Equal(1, result.GuestUserId);
        Assert.Equal("mona@example.com", result.GuestEmail);
        Assert.Equal("Window table", result.Notes);
        Assert.Equal(DiningReservationStatus.Confirmed, result.Status);
        Assert.Single(await db.DiningReservations.ToListAsync());
    }

    [Fact]
    public async Task CreateAsync_NullCaller_ThrowsUnauthorizedException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<UnauthorizedException>(() => service.CreateAsync(new CreateDiningReservationRequest
        {
            VenueId = "rooftop",
            ReservationDate = Today.AddDays(1),
            ReservationTime = "20:30",
            PartySize = 4,
            GuestName = "Walk-in Visitor"
        }, null!));
    }

    [Fact]
    public async Task CreateAsync_UnknownVenue_ThrowsValidationException()
    {
        // Arrange
        var (service, _) = CreateSut();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() => service.CreateAsync(new CreateDiningReservationRequest
        {
            VenueId = "unknown",
            ReservationDate = Today,
            ReservationTime = "19:30",
            PartySize = 2,
            GuestName = "Mona Adel"
        }, Guest1));
    }

    [Fact]
    public async Task GetMyAsync_TwoGuests_ReturnsOnlyCallerReservations()
    {
        // Arrange
        var (service, db) = CreateSut();
        db.Users.AddRange(
            TestData.CreateUser(id: 1, email: "mona@example.com"),
            TestData.CreateUser(id: 2, email: "karim@example.com"));
        await db.SaveChangesAsync();

        await service.CreateAsync(new CreateDiningReservationRequest
        {
            VenueId = "terrace",
            ReservationDate = Today,
            ReservationTime = "19:30",
            PartySize = 2,
            GuestName = "Mona Adel",
            Notes = "Quiet corner"
        }, Guest1);
        await service.CreateAsync(new CreateDiningReservationRequest
        {
            VenueId = "cafe",
            ReservationDate = Today,
            ReservationTime = "10:00",
            PartySize = 1,
            GuestName = "Karim Fathy"
        }, Guest2);

        // Act
        var my = await service.GetMyAsync(Guest1.Id);

        // Assert
        var item = Assert.Single(my);
        Assert.Equal("terrace", item.VenueId);
        Assert.Equal("Quiet corner", item.Notes);
    }

    [Fact]
    public async Task ListAllAsync_StaffFiltersByVenue_ReturnsMatching()
    {
        // Arrange
        var (service, _) = CreateSut();
        await service.CreateAsync(new CreateDiningReservationRequest
        {
            VenueId = "terrace",
            ReservationDate = Today,
            ReservationTime = "19:30",
            PartySize = 2,
            GuestName = "Guest A"
        }, Guest1);
        await service.CreateAsync(new CreateDiningReservationRequest
        {
            VenueId = "cafe",
            ReservationDate = Today,
            ReservationTime = "11:00",
            PartySize = 2,
            GuestName = "Guest B"
        }, Guest2);

        // Act
        var filtered = await service.ListAllAsync(null, "cafe", null);

        // Assert
        var item = Assert.Single(filtered);
        Assert.Equal("Guest B", item.GuestName);
    }

    [Fact]
    public async Task CancelAsync_GuestCancelsAnotherGuest_ThrowsForbiddenException()
    {
        // Arrange
        var (service, _) = CreateSut();
        var created = await service.CreateAsync(new CreateDiningReservationRequest
        {
            VenueId = "terrace",
            ReservationDate = Today,
            ReservationTime = "19:30",
            PartySize = 2,
            GuestName = "Mona"
        }, Guest1);

        // Act & Assert
        await Assert.ThrowsAsync<ForbiddenException>(() => service.CancelAsync(created.Id, Guest2));
    }

    [Fact]
    public async Task SeatAndCompleteAsync_StaffLifecycle_UpdatesStatuses()
    {
        // Arrange
        var (service, _) = CreateSut();
        var created = await service.CreateAsync(new CreateDiningReservationRequest
        {
            VenueId = "rooftop",
            ReservationDate = Today,
            ReservationTime = "21:30",
            PartySize = 3,
            GuestName = "Sara Guest"
        }, Guest1);

        // Act
        var seated = await service.SeatAsync(created.Id);
        var completed = await service.CompleteAsync(created.Id);

        // Assert
        Assert.Equal(DiningReservationStatus.Seated, seated.Status);
        Assert.Equal(DiningReservationStatus.Completed, completed.Status);
        await Assert.ThrowsAsync<ValidationException>(() => service.CancelAsync(created.Id, StaffCaller));
    }
}
