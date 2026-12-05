using HotelManagement.Api.Dtos.Availability;

namespace HotelManagement.Api.Services.Availability;

public interface IAvailabilityService
{
    Task<AvailabilityResponse> SearchAsync(DateOnly checkIn, DateOnly checkOut, int guests);
}
