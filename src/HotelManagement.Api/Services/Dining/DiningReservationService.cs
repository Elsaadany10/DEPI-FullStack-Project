using System.Security.Cryptography;
using HotelManagement.Api.Common;
using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Dining;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Api.Services.Dining;

public class DiningReservationService : IDiningReservationService
{
    private const string CodeAlphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

    private static readonly Dictionary<string, string> Venues = new(StringComparer.OrdinalIgnoreCase)
    {
        ["terrace"] = "Al-Nile Terrace",
        ["rooftop"] = "Lotus Rooftop Lounge",
        ["cafe"] = "Corniche Artisan Café"
    };

    private readonly AppDbContext _db;
    private readonly IClock _clock;

    public DiningReservationService(AppDbContext db, IClock clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<DiningReservationDto> CreateAsync(CreateDiningReservationRequest request, CurrentUser currentUser)
    {
        if (currentUser is null)
        {
            throw new UnauthorizedException("Authentication is required.");
        }

        var venueKey = request.VenueId?.Trim().ToLowerInvariant() ?? string.Empty;
        if (!Venues.TryGetValue(venueKey, out var venueName))
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]> { ["venueId"] = ["Selected dining venue does not exist."] });
        }

        var errors = new Dictionary<string, string[]>();
        if (request.ReservationDate < _clock.Today)
        {
            errors["reservationDate"] = ["Reservation date must be today or later."];
        }

        if (string.IsNullOrWhiteSpace(request.ReservationTime))
        {
            errors["reservationTime"] = ["Preferred time is required."];
        }

        if (request.PartySize < 1 || request.PartySize > 12)
        {
            errors["partySize"] = ["Party size must be between 1 and 12."];
        }

        var trimmedGuestName = request.GuestName?.Trim() ?? string.Empty;
        if (trimmedGuestName.Length < 2 || trimmedGuestName.Length > 100)
        {
            errors["guestName"] = ["Guest name must be between 2 and 100 characters."];
        }

        if (errors.Count > 0)
        {
            throw new ValidationException("Validation failed.", errors);
        }

        var code = await GenerateUniqueCodeAsync();

        var entity = new DiningReservation
        {
            ReservationCode = code,
            VenueId = venueKey,
            VenueName = venueName,
            GuestUserId = currentUser?.Id,
            GuestName = trimmedGuestName,
            ReservationDate = request.ReservationDate,
            ReservationTime = request.ReservationTime.Trim(),
            PartySize = request.PartySize,
            Status = DiningReservationStatus.Confirmed,
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
            CreatedAt = _clock.Now
        };

        _db.DiningReservations.Add(entity);
        await _db.SaveChangesAsync();

        string? guestEmail = currentUser?.Email;
        if (currentUser is not null && string.IsNullOrEmpty(guestEmail))
        {
            guestEmail = await _db.Users
                .AsNoTracking()
                .Where(u => u.Id == currentUser.Id)
                .Select(u => u.Email)
                .FirstOrDefaultAsync();
        }

        return ToDto(entity, guestEmail);
    }

    public async Task<IReadOnlyList<DiningReservationDto>> GetMyAsync(int userId)
    {
        var items = await _db.DiningReservations
            .AsNoTracking()
            .Include(d => d.GuestUser)
            .Where(d => d.GuestUserId == userId)
            .OrderByDescending(d => d.CreatedAt)
            .ThenByDescending(d => d.Id)
            .ToListAsync();

        return items.Select(d => ToDto(d, d.GuestUser?.Email)).ToList();
    }

    public async Task<IReadOnlyList<DiningReservationDto>> ListAllAsync(
        DiningReservationStatus? status,
        string? venueId,
        string? search)
    {
        var query = _db.DiningReservations
            .AsNoTracking()
            .Include(d => d.GuestUser)
            .AsQueryable();

        if (status.HasValue)
        {
            query = query.Where(d => d.Status == status.Value);
        }

        if (!string.IsNullOrWhiteSpace(venueId))
        {
            var normalizedVenue = venueId.Trim().ToLowerInvariant();
            query = query.Where(d => d.VenueId.ToLower() == normalizedVenue);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(d =>
                d.ReservationCode.ToLower().Contains(term) ||
                d.GuestName.ToLower().Contains(term) ||
                d.VenueName.ToLower().Contains(term) ||
                (d.GuestUser != null && d.GuestUser.Email.ToLower().Contains(term)));
        }

        var items = await query
            .OrderByDescending(d => d.CreatedAt)
            .ThenByDescending(d => d.Id)
            .ToListAsync();

        return items.Select(d => ToDto(d, d.GuestUser?.Email)).ToList();
    }

    public async Task<DiningReservationDto> CancelAsync(int id, CurrentUser currentUser)
    {
        var entity = await _db.DiningReservations
            .Include(d => d.GuestUser)
            .FirstOrDefaultAsync(d => d.Id == id);

        if (entity is null)
        {
            throw new NotFoundException("Dining reservation not found.");
        }

        if (!currentUser.IsStaff && entity.GuestUserId != currentUser.Id)
        {
            throw new ForbiddenException("You cannot access this dining reservation.");
        }

        if (entity.Status != DiningReservationStatus.Confirmed)
        {
            throw new ValidationException("Only a Confirmed dining reservation can be cancelled.");
        }

        entity.Status = DiningReservationStatus.Cancelled;
        await _db.SaveChangesAsync();

        return ToDto(entity, entity.GuestUser?.Email);
    }

    public async Task<DiningReservationDto> SeatAsync(int id)
    {
        var entity = await _db.DiningReservations
            .Include(d => d.GuestUser)
            .FirstOrDefaultAsync(d => d.Id == id);

        if (entity is null)
        {
            throw new NotFoundException("Dining reservation not found.");
        }

        if (entity.Status != DiningReservationStatus.Confirmed)
        {
            throw new ValidationException("Only a Confirmed dining reservation can be marked as Seated.");
        }

        entity.Status = DiningReservationStatus.Seated;
        await _db.SaveChangesAsync();

        return ToDto(entity, entity.GuestUser?.Email);
    }

    public async Task<DiningReservationDto> CompleteAsync(int id)
    {
        var entity = await _db.DiningReservations
            .Include(d => d.GuestUser)
            .FirstOrDefaultAsync(d => d.Id == id);

        if (entity is null)
        {
            throw new NotFoundException("Dining reservation not found.");
        }

        if (entity.Status != DiningReservationStatus.Confirmed && entity.Status != DiningReservationStatus.Seated)
        {
            throw new ValidationException("Only a Confirmed or Seated dining reservation can be completed.");
        }

        entity.Status = DiningReservationStatus.Completed;
        await _db.SaveChangesAsync();

        return ToDto(entity, entity.GuestUser?.Email);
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

            var candidate = $"DIN-{new string(chars)}";
            var exists = await _db.DiningReservations
                .AsNoTracking()
                .AnyAsync(d => d.ReservationCode == candidate);

            if (!exists)
            {
                return candidate;
            }
        }

        throw new InvalidOperationException("Could not generate a unique dining reservation code.");
    }

    private static DiningReservationDto ToDto(DiningReservation entity, string? guestEmail)
    {
        return new DiningReservationDto
        {
            Id = entity.Id,
            ReservationCode = entity.ReservationCode,
            VenueId = entity.VenueId,
            VenueName = entity.VenueName,
            GuestUserId = entity.GuestUserId,
            GuestName = entity.GuestName,
            GuestEmail = guestEmail,
            ReservationDate = entity.ReservationDate,
            ReservationTime = entity.ReservationTime,
            PartySize = entity.PartySize,
            Status = entity.Status,
            Notes = entity.Notes,
            CreatedAt = entity.CreatedAt
        };
    }
}
