using HotelManagement.Api.Common;
using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Availability;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Services.Reservations;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Api.Services.Availability;

public class AvailabilityService : IAvailabilityService
{
    private readonly AppDbContext _db;
    private readonly IClock _clock;

    public AvailabilityService(AppDbContext db, IClock clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<AvailabilityResponse> SearchAsync(DateOnly checkIn, DateOnly checkOut, int guests)
    {
        if (guests < 1)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["guests"] = ["Number of guests must be at least 1."]
                });
        }

        BookingRules.ValidateStayDates(checkIn, checkOut, _clock.Today, "checkIn", "checkOut");

        var nights = BookingRules.CalculateNights(checkIn, checkOut);

        // BR-04, BR-07, BR-25: Only active room types supporting at least the requested guests.
        var matchingTypes = await _db.RoomTypes
            .AsNoTracking()
            .Include(rt => rt.Rooms)
            .Where(rt => rt.IsActive && rt.MaxGuests >= guests)
            .OrderBy(rt => rt.Id)
            .ToListAsync();

        var candidateRoomIds = matchingTypes
            .SelectMany(rt => rt.Rooms)
            .Where(r => r.Status == RoomStatus.Available)
            .Select(r => r.Id)
            .ToList();

        var blockedRoomIds = new HashSet<int>();
        if (candidateRoomIds.Count > 0)
        {
            // BR-06: Only Confirmed and CheckedIn reservations block rooms.
            var blockingReservations = await _db.Reservations
                .AsNoTracking()
                .Where(res => candidateRoomIds.Contains(res.RoomId)
                    && (res.Status == ReservationStatus.Confirmed || res.Status == ReservationStatus.CheckedIn)
                    && res.CheckInDate < checkOut
                    && res.CheckOutDate > checkIn)
                .Select(res => new { res.RoomId, res.CheckInDate, res.CheckOutDate })
                .ToListAsync();

            blockedRoomIds = blockingReservations
                .Where(res => BookingRules.Overlaps(res.CheckInDate, res.CheckOutDate, checkIn, checkOut))
                .Select(res => res.RoomId)
                .ToHashSet();
        }

        var results = matchingTypes
            .Select(rt => new AvailableRoomTypeDto
            {
                RoomTypeId = rt.Id,
                Name = rt.Name,
                Description = rt.Description,
                PricePerNight = rt.PricePerNight,
                MaxGuests = rt.MaxGuests,
                ImageUrl = rt.ImageUrl,
                AvailableRooms = rt.Rooms.Count(r => r.Status == RoomStatus.Available && !blockedRoomIds.Contains(r.Id)),
                TotalPrice = BookingRules.CalculateTotalPrice(nights, rt.PricePerNight)
            })
            .ToList();

        return new AvailabilityResponse
        {
            CheckIn = checkIn,
            CheckOut = checkOut,
            Nights = nights,
            Guests = guests,
            Results = results
        };
    }
}
