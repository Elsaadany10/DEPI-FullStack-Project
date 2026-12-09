using System.Security.Cryptography;
using HotelManagement.Api.Common;
using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Reservations;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Api.Services.Reservations;

public class ReservationService : IReservationService
{
    private const string CodeAlphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static readonly SemaphoreSlim BookingLock = new(1, 1);

    private readonly AppDbContext _db;
    private readonly IClock _clock;

    public ReservationService(AppDbContext db, IClock clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<ReservationDto> CreateAsync(CreateReservationRequest request, CurrentUser currentUser)
    {
        if (request.NumberOfGuests < 1)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["numberOfGuests"] = ["Number of guests must be at least 1."]
                });
        }

        // BR-01, BR-02, BR-03
        BookingRules.ValidateStayDates(request.CheckInDate, request.CheckOutDate, _clock.Today);

        var targetGuestUserId = currentUser.Id;
        if (request.GuestUserId.HasValue)
        {
            if (!currentUser.IsStaff && request.GuestUserId.Value != currentUser.Id)
            {
                throw new ForbiddenException("Only staff can create a reservation for another guest.");
            }

            targetGuestUserId = request.GuestUserId.Value;
        }

        var targetGuest = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == targetGuestUserId);

        if (request.GuestUserId.HasValue)
        {
            if (targetGuest is null)
            {
                throw new NotFoundException("Guest user not found.");
            }

            if (!targetGuest.IsActive)
            {
                throw new ValidationException("Cannot create a reservation for an inactive user.");
            }
        }

        // BR-17: Critical section prevents double booking in a single API instance.
        await BookingLock.WaitAsync();
        try
        {
            var roomType = await _db.RoomTypes
                .AsNoTracking()
                .FirstOrDefaultAsync(rt => rt.Id == request.RoomTypeId);

            if (roomType is null)
            {
                throw new NotFoundException("Room type not found.");
            }

            // BR-07
            if (!roomType.IsActive)
            {
                throw new ValidationException("This room type is not active for booking.");
            }

            // BR-04
            if (request.NumberOfGuests > roomType.MaxGuests)
            {
                throw new ValidationException(
                    "Validation failed.",
                    new Dictionary<string, string[]>
                    {
                        ["numberOfGuests"] = [$"This room type allows at most {roomType.MaxGuests} guests."]
                    });
            }

            // BR-07: Only Available rooms of the requested type can be booked.
            var candidateRooms = await _db.Rooms
                .AsNoTracking()
                .Where(r => r.RoomTypeId == request.RoomTypeId && r.Status == RoomStatus.Available)
                .ToListAsync();

            var candidateIds = candidateRooms.Select(r => r.Id).ToList();
            var blockedRoomIds = new HashSet<int>();

            if (candidateIds.Count > 0)
            {
                var blocking = await _db.Reservations
                    .AsNoTracking()
                    .Where(res => candidateIds.Contains(res.RoomId)
                        && (res.Status == ReservationStatus.Confirmed || res.Status == ReservationStatus.CheckedIn)
                        && res.CheckInDate < request.CheckOutDate
                        && res.CheckOutDate > request.CheckInDate)
                    .Select(res => new { res.RoomId, res.CheckInDate, res.CheckOutDate })
                    .ToListAsync();

                blockedRoomIds = blocking
                    .Where(res => BookingRules.Overlaps(res.CheckInDate, res.CheckOutDate, request.CheckInDate, request.CheckOutDate))
                    .Select(res => res.RoomId)
                    .ToHashSet();
            }

            // BR-08 / A16: Pick the free room with the lowest room number.
            var assignedRoom = candidateRooms
                .Where(r => !blockedRoomIds.Contains(r.Id))
                .OrderBy(r => int.TryParse(r.RoomNumber, out var num) ? num : int.MaxValue)
                .ThenBy(r => r.RoomNumber, StringComparer.OrdinalIgnoreCase)
                .FirstOrDefault();

            if (assignedRoom is null)
            {
                throw new ConflictException("No room of this type is available for the selected dates.");
            }

            var code = await GenerateUniqueCodeAsync();
            var nights = BookingRules.CalculateNights(request.CheckInDate, request.CheckOutDate);
            var nightlyRate = roomType.PricePerNight;
            var totalPrice = BookingRules.CalculateTotalPrice(nights, nightlyRate);

            var reservation = new Reservation
            {
                ReservationCode = code,
                GuestUserId = targetGuestUserId,
                RoomId = assignedRoom.Id,
                CheckInDate = request.CheckInDate,
                CheckOutDate = request.CheckOutDate,
                NumberOfGuests = request.NumberOfGuests,
                NightlyRate = nightlyRate,
                TotalPrice = totalPrice,
                Status = ReservationStatus.Confirmed,
                Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
                CreatedAt = _clock.Now
            };

            _db.Reservations.Add(reservation);
            await _db.SaveChangesAsync();

            return new ReservationDto
            {
                Id = reservation.Id,
                ReservationCode = reservation.ReservationCode,
                Status = reservation.Status,
                CheckInDate = reservation.CheckInDate,
                CheckOutDate = reservation.CheckOutDate,
                Nights = nights,
                NumberOfGuests = reservation.NumberOfGuests,
                NightlyRate = reservation.NightlyRate,
                TotalPrice = reservation.TotalPrice,
                TotalPaid = 0m,
                Balance = reservation.TotalPrice,
                Notes = reservation.Notes,
                CreatedAt = reservation.CreatedAt,
                Room = new RoomSummaryDto
                {
                    Id = assignedRoom.Id,
                    RoomNumber = assignedRoom.RoomNumber,
                    Floor = assignedRoom.Floor,
                    RoomTypeName = roomType.Name
                },
                Guest = new GuestSummaryDto
                {
                    Id = targetGuest?.Id ?? targetGuestUserId,
                    FullName = targetGuest?.FullName ?? string.Empty,
                    Email = targetGuest?.Email ?? (targetGuestUserId == currentUser.Id ? currentUser.Email : string.Empty),
                    Phone = targetGuest?.Phone
                }
            };
        }
        finally
        {
            BookingLock.Release();
        }
    }

    public async Task<IReadOnlyList<ReservationDto>> GetMyAsync(int userId)
    {
        // BR-18: Guests see only their own reservations, newest first.
        var reservations = await BaseQueryWithDetails()
            .AsNoTracking()
            .Where(r => r.GuestUserId == userId)
            .OrderByDescending(r => r.CreatedAt)
            .ThenByDescending(r => r.Id)
            .ToListAsync();

        return reservations.Select(ToDto).ToList();
    }

    public async Task<IReadOnlyList<ReservationDto>> ListAllAsync(ReservationFilter filter)
    {
        if (filter.CheckInFrom.HasValue && filter.CheckInTo.HasValue && filter.CheckInTo.Value < filter.CheckInFrom.Value)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["checkInTo"] = ["Check-in 'to' date must be on or after 'from' date."]
                });
        }

        var query = BaseQueryWithDetails().AsNoTracking().AsQueryable();

        if (filter.Status.HasValue)
        {
            query = query.Where(r => r.Status == filter.Status.Value);
        }

        if (filter.CheckInFrom.HasValue)
        {
            query = query.Where(r => r.CheckInDate >= filter.CheckInFrom.Value);
        }

        if (filter.CheckInTo.HasValue)
        {
            query = query.Where(r => r.CheckInDate <= filter.CheckInTo.Value);
        }

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var term = filter.Search.Trim().ToLowerInvariant();
            query = query.Where(r =>
                r.ReservationCode.ToLower().Contains(term) ||
                r.GuestUser.FullName.ToLower().Contains(term) ||
                r.GuestUser.Email.ToLower().Contains(term));
        }

        var reservations = await query
            .OrderByDescending(r => r.CreatedAt)
            .ThenByDescending(r => r.Id)
            .ToListAsync();

        return reservations.Select(ToDto).ToList();
    }

    public async Task<ReservationDto> GetByIdAsync(int id, CurrentUser currentUser)
    {
        var reservation = await BaseQueryWithDetails()
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Id == id);

        if (reservation is null)
        {
            throw new NotFoundException("Reservation not found.");
        }

        // BR-18: Only owner or staff can view a reservation.
        if (!currentUser.IsStaff && reservation.GuestUserId != currentUser.Id)
        {
            throw new ForbiddenException("You cannot access this reservation.");
        }

        return ToDto(reservation);
    }

    public async Task<ReservationDto> CancelAsync(int id, CurrentUser currentUser)
    {
        var reservation = await BaseQueryWithDetails()
            .FirstOrDefaultAsync(r => r.Id == id);

        if (reservation is null)
        {
            throw new NotFoundException("Reservation not found.");
        }

        if (!currentUser.IsStaff && reservation.GuestUserId != currentUser.Id)
        {
            throw new ForbiddenException("You cannot access this reservation.");
        }

        // BR-09: Only Confirmed reservations can be cancelled.
        if (reservation.Status != ReservationStatus.Confirmed)
        {
            throw new ValidationException("Only a Confirmed reservation can be cancelled.");
        }

        // BR-09: Guest can cancel their own Confirmed reservation on or before check-in date; staff can cancel any Confirmed reservation.
        if (!currentUser.IsStaff && _clock.Today > reservation.CheckInDate)
        {
            throw new ValidationException("Guests cannot cancel after the check-in date has passed. Please contact the hotel.");
        }

        // BR-23 / A9: Existing payments stay recorded; no refund logic.
        reservation.Status = ReservationStatus.Cancelled;
        await _db.SaveChangesAsync();

        return ToDto(reservation);
    }

    public async Task<ReservationDto> CheckInAsync(int id)
    {
        var reservation = await BaseQueryWithDetails()
            .FirstOrDefaultAsync(r => r.Id == id);

        if (reservation is null)
        {
            throw new NotFoundException("Reservation not found.");
        }

        // BR-10: Check-in only from Confirmed.
        if (reservation.Status != ReservationStatus.Confirmed)
        {
            throw new ValidationException("Only a Confirmed reservation can be checked in.");
        }

        // BR-10 / A7: Today must be >= CheckInDate and < CheckOutDate.
        var today = _clock.Today;
        if (today < reservation.CheckInDate)
        {
            throw new ValidationException("Check-in is not allowed before the check-in date.");
        }

        if (today >= reservation.CheckOutDate)
        {
            throw new ValidationException("Check-in is not allowed on or after the check-out date.");
        }

        reservation.Status = ReservationStatus.CheckedIn;
        await _db.SaveChangesAsync();

        return ToDto(reservation);
    }

    public async Task<ReservationDto> CheckOutAsync(int id)
    {
        var reservation = await BaseQueryWithDetails()
            .FirstOrDefaultAsync(r => r.Id == id);

        if (reservation is null)
        {
            throw new NotFoundException("Reservation not found.");
        }

        // BR-11: Check-out only from CheckedIn. Early check-out (A8) and unpaid balance (A17) are allowed.
        if (reservation.Status != ReservationStatus.CheckedIn)
        {
            throw new ValidationException("Only a checked-in reservation can be checked out.");
        }

        reservation.Status = ReservationStatus.CheckedOut;
        await _db.SaveChangesAsync();

        return ToDto(reservation);
    }

    private IQueryable<Reservation> BaseQueryWithDetails()
    {
        return _db.Reservations
            .Include(r => r.Room)
                .ThenInclude(rm => rm.RoomType)
            .Include(r => r.GuestUser)
            .Include(r => r.Payments);
    }

    private async Task<string> GenerateUniqueCodeAsync()
    {
        for (var attempt = 0; attempt < 10; attempt++)
        {
            var chars = new char[6];
            for (var i = 0; i < chars.Length; i++)
            {
                chars[i] = CodeAlphabet[RandomNumberGenerator.GetInt32(CodeAlphabet.Length)];
            }

            var candidate = $"HTL-{new string(chars)}";
            var exists = await _db.Reservations
                .AsNoTracking()
                .AnyAsync(r => r.ReservationCode == candidate);

            if (!exists)
            {
                return candidate;
            }
        }

        throw new InvalidOperationException("Could not generate a unique reservation code.");
    }

    private static ReservationDto ToDto(Reservation reservation)
    {
        var totalPaid = reservation.Payments.Sum(p => p.Amount);
        var nights = BookingRules.CalculateNights(reservation.CheckInDate, reservation.CheckOutDate);

        return new ReservationDto
        {
            Id = reservation.Id,
            ReservationCode = reservation.ReservationCode,
            Status = reservation.Status,
            CheckInDate = reservation.CheckInDate,
            CheckOutDate = reservation.CheckOutDate,
            Nights = nights,
            NumberOfGuests = reservation.NumberOfGuests,
            NightlyRate = reservation.NightlyRate,
            TotalPrice = reservation.TotalPrice,
            TotalPaid = totalPaid,
            Balance = reservation.TotalPrice - totalPaid,
            Notes = reservation.Notes,
            CreatedAt = reservation.CreatedAt,
            Room = new RoomSummaryDto
            {
                Id = reservation.Room.Id,
                RoomNumber = reservation.Room.RoomNumber,
                Floor = reservation.Room.Floor,
                RoomTypeName = reservation.Room.RoomType?.Name ?? string.Empty
            },
            Guest = new GuestSummaryDto
            {
                Id = reservation.GuestUser.Id,
                FullName = reservation.GuestUser.FullName,
                Email = reservation.GuestUser.Email,
                Phone = reservation.GuestUser.Phone
            }
        };
    }
}
