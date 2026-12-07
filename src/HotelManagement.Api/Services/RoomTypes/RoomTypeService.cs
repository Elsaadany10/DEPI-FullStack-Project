using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.RoomTypes;
using HotelManagement.Api.Models;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Auth;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Api.Services.RoomTypes;

public class RoomTypeService : IRoomTypeService
{
    private readonly AppDbContext _db;

    public RoomTypeService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<RoomTypeDto>> ListAsync(bool includeInactive, CurrentUser? currentUser)
    {
        // BR-25: Public endpoints show only active room types; includeInactive is honored only for Admin.
        var showInactive = includeInactive && currentUser?.IsAdmin == true;

        var query = _db.RoomTypes.AsNoTracking().AsQueryable();
        if (!showInactive)
        {
            query = query.Where(rt => rt.IsActive);
        }

        var items = await query
            .OrderBy(rt => rt.Id)
            .ToListAsync();

        return items.Select(ToDto).ToList();
    }

    public async Task<RoomTypeDto> GetByIdAsync(int id, CurrentUser? currentUser)
    {
        var roomType = await _db.RoomTypes
            .AsNoTracking()
            .FirstOrDefaultAsync(rt => rt.Id == id);

        // BR-25: Non-admin cannot access inactive room types.
        if (roomType is null || (!roomType.IsActive && currentUser?.IsAdmin != true))
        {
            throw new NotFoundException("Room type not found.");
        }

        return ToDto(roomType);
    }

    public async Task<RoomTypeDto> CreateAsync(RoomTypeRequest request)
    {
        ValidateRoomTypeRequest(request);

        var trimmedName = request.Name.Trim();
        var lowerName = trimmedName.ToLowerInvariant();

        // BR-20: Room type name is unique (case-insensitive).
        var duplicateExists = await _db.RoomTypes
            .AsNoTracking()
            .AnyAsync(rt => rt.Name.ToLower() == lowerName);

        if (duplicateExists)
        {
            throw new ConflictException("A room type with this name already exists.");
        }

        var roomType = new RoomType
        {
            Name = trimmedName,
            Description = AccountHelpers.NormalizeOptional(request.Description),
            PricePerNight = request.PricePerNight,
            MaxGuests = request.MaxGuests,
            ImageUrl = AccountHelpers.NormalizeOptional(request.ImageUrl),
            IsActive = request.IsActive
        };

        _db.RoomTypes.Add(roomType);
        await _db.SaveChangesAsync();

        return ToDto(roomType);
    }

    public async Task<RoomTypeDto> UpdateAsync(int id, RoomTypeRequest request)
    {
        ValidateRoomTypeRequest(request);

        var roomType = await _db.RoomTypes.FirstOrDefaultAsync(rt => rt.Id == id);
        if (roomType is null)
        {
            throw new NotFoundException("Room type not found.");
        }

        var trimmedName = request.Name.Trim();
        var lowerName = trimmedName.ToLowerInvariant();

        // BR-20: Room type name is unique across other records.
        var duplicateExists = await _db.RoomTypes
            .AsNoTracking()
            .AnyAsync(rt => rt.Id != id && rt.Name.ToLower() == lowerName);

        if (duplicateExists)
        {
            throw new ConflictException("A room type with this name already exists.");
        }

        // BR-22: Updating PricePerNight here leaves existing reservations' NightlyRate and TotalPrice untouched.
        roomType.Name = trimmedName;
        roomType.Description = AccountHelpers.NormalizeOptional(request.Description);
        roomType.PricePerNight = request.PricePerNight;
        roomType.MaxGuests = request.MaxGuests;
        roomType.ImageUrl = AccountHelpers.NormalizeOptional(request.ImageUrl);
        roomType.IsActive = request.IsActive;

        await _db.SaveChangesAsync();

        return ToDto(roomType);
    }

    public async Task DeactivateAsync(int id)
    {
        var roomType = await _db.RoomTypes.FirstOrDefaultAsync(rt => rt.Id == id);
        if (roomType is null)
        {
            throw new NotFoundException("Room type not found.");
        }

        // BR-16: Room types are deactivated, never deleted.
        roomType.IsActive = false;
        await _db.SaveChangesAsync();
    }

    private static void ValidateRoomTypeRequest(RoomTypeRequest request)
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(request.Name) || request.Name.Trim().Length < 2 || request.Name.Trim().Length > 60)
        {
            errors["name"] = ["Name must be between 2 and 60 characters."];
        }

        if (request.PricePerNight <= 0 || request.PricePerNight > 100000m)
        {
            errors["pricePerNight"] = ["Price per night must be greater than 0 and at most 100000."];
        }
        else if (decimal.Round(request.PricePerNight, 2) != request.PricePerNight)
        {
            errors["pricePerNight"] = ["Price per night can have at most 2 decimal places."];
        }

        if (request.MaxGuests < 1 || request.MaxGuests > 10)
        {
            errors["maxGuests"] = ["Max guests must be between 1 and 10."];
        }

        if (errors.Count > 0)
        {
            throw new ValidationException("Validation failed.", errors);
        }
    }

    private static RoomTypeDto ToDto(RoomType roomType)
    {
        return new RoomTypeDto
        {
            Id = roomType.Id,
            Name = roomType.Name,
            Description = roomType.Description,
            PricePerNight = roomType.PricePerNight,
            MaxGuests = roomType.MaxGuests,
            ImageUrl = roomType.ImageUrl,
            IsActive = roomType.IsActive
        };
    }
}
