using HotelManagement.Api.Common;
using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Rooms;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Services.Auth;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Api.Services.Rooms;

public class RoomService : IRoomService
{
    private readonly AppDbContext _db;
    private readonly IClock _clock;

    public RoomService(AppDbContext db, IClock clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<IReadOnlyList<RoomDto>> ListAsync(int? roomTypeId, RoomStatus? status)
    {
        var query = _db.Rooms
            .AsNoTracking()
            .Include(r => r.RoomType)
            .AsQueryable();

        if (roomTypeId.HasValue)
        {
            query = query.Where(r => r.RoomTypeId == roomTypeId.Value);
        }

        if (status.HasValue)
        {
            query = query.Where(r => r.Status == status.Value);
        }

        var rooms = await query
            .OrderBy(r => r.RoomNumber)
            .ToListAsync();

        return rooms.Select(r => ToDto(r, r.RoomType.Name)).ToList();
    }

    public async Task<RoomDto> GetByIdAsync(int id)
    {
        var room = await _db.Rooms
            .AsNoTracking()
            .Include(r => r.RoomType)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (room is null)
        {
            throw new NotFoundException("Room not found.");
        }

        return ToDto(room, room.RoomType.Name);
    }

    public async Task<RoomDto> CreateAsync(RoomRequest request)
    {
        var status = ValidateAndParseStatus(request);

        var roomType = await _db.RoomTypes
            .AsNoTracking()
            .FirstOrDefaultAsync(rt => rt.Id == request.RoomTypeId);

        if (roomType is null)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["roomTypeId"] = ["Room type does not exist."]
                });
        }

        var trimmedNumber = request.RoomNumber.Trim();
        var lowerNumber = trimmedNumber.ToLowerInvariant();

        // BR-20: Room number is unique.
        var duplicateExists = await _db.Rooms
            .AsNoTracking()
            .AnyAsync(r => r.RoomNumber.ToLower() == lowerNumber);

        if (duplicateExists)
        {
            throw new ConflictException("A room with this room number already exists.");
        }

        var room = new Room
        {
            RoomNumber = trimmedNumber,
            Floor = request.Floor,
            RoomTypeId = request.RoomTypeId,
            Status = status,
            Notes = AccountHelpers.NormalizeOptional(request.Notes)
        };

        _db.Rooms.Add(room);
        await _db.SaveChangesAsync();

        return ToDto(room, roomType.Name);
    }

    public async Task<RoomDto> UpdateAsync(int id, RoomRequest request)
    {
        var status = ValidateAndParseStatus(request);

        var room = await _db.Rooms.FirstOrDefaultAsync(r => r.Id == id);
        if (room is null)
        {
            throw new NotFoundException("Room not found.");
        }

        var roomType = await _db.RoomTypes
            .AsNoTracking()
            .FirstOrDefaultAsync(rt => rt.Id == request.RoomTypeId);

        if (roomType is null)
        {
            throw new ValidationException(
                "Validation failed.",
                new Dictionary<string, string[]>
                {
                    ["roomTypeId"] = ["Room type does not exist."]
                });
        }

        var trimmedNumber = request.RoomNumber.Trim();
        var lowerNumber = trimmedNumber.ToLowerInvariant();

        // BR-20: Room number is unique across other rooms.
        var duplicateExists = await _db.Rooms
            .AsNoTracking()
            .AnyAsync(r => r.Id != id && r.RoomNumber.ToLower() == lowerNumber);

        if (duplicateExists)
        {
            throw new ConflictException("A room with this room number already exists.");
        }

        // BR-21 / A13: Cannot set Maintenance while an active reservation ends after today.
        if (status == RoomStatus.Maintenance)
        {
            var today = _clock.Today;
            var hasActiveStay = await _db.Reservations
                .AsNoTracking()
                .AnyAsync(res => res.RoomId == id
                    && (res.Status == ReservationStatus.Confirmed || res.Status == ReservationStatus.CheckedIn)
                    && res.CheckOutDate > today);

            if (hasActiveStay)
            {
                throw new ConflictException("Room has active reservations and cannot be set to Maintenance.");
            }
        }

        room.RoomNumber = trimmedNumber;
        room.Floor = request.Floor;
        room.RoomTypeId = request.RoomTypeId;
        room.Status = status;
        room.Notes = AccountHelpers.NormalizeOptional(request.Notes);

        await _db.SaveChangesAsync();

        return ToDto(room, roomType.Name);
    }

    public async Task DeleteAsync(int id)
    {
        var room = await _db.Rooms.FirstOrDefaultAsync(r => r.Id == id);
        if (room is null)
        {
            throw new NotFoundException("Room not found.");
        }

        // BR-15: A room that has any reservation (any status) cannot be deleted.
        var hasReservations = await _db.Reservations
            .AsNoTracking()
            .AnyAsync(res => res.RoomId == id);

        if (hasReservations)
        {
            throw new ConflictException("This room has reservations and cannot be deleted.");
        }

        _db.Rooms.Remove(room);
        await _db.SaveChangesAsync();
    }

    private static RoomStatus ValidateAndParseStatus(RoomRequest request)
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(request.RoomNumber) || request.RoomNumber.Trim().Length > 10)
        {
            errors["roomNumber"] = ["Room number must be between 1 and 10 characters."];
        }

        if (request.Floor < 0 || request.Floor > 50)
        {
            errors["floor"] = ["Floor must be between 0 and 50."];
        }

        var statusText = request.Status?.Trim();
        RoomStatus parsedStatus = default;
        var validStatus = !string.IsNullOrWhiteSpace(statusText)
            && !int.TryParse(statusText, out _)
            && Enum.TryParse(statusText, ignoreCase: true, out parsedStatus)
            && Enum.IsDefined(parsedStatus);

        if (!validStatus)
        {
            errors["status"] = ["Status must be Available or Maintenance."];
        }

        if (errors.Count > 0)
        {
            throw new ValidationException("Validation failed.", errors);
        }

        return parsedStatus;
    }

    private static RoomDto ToDto(Room room, string roomTypeName)
    {
        return new RoomDto
        {
            Id = room.Id,
            RoomNumber = room.RoomNumber,
            Floor = room.Floor,
            RoomTypeId = room.RoomTypeId,
            RoomTypeName = roomTypeName,
            Status = room.Status,
            Notes = room.Notes
        };
    }
}
