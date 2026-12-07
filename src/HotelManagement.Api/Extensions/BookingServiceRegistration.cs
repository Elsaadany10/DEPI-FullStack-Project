using HotelManagement.Api.Services.Availability;
using HotelManagement.Api.Services.Dining;
using HotelManagement.Api.Services.Reservations;
using Microsoft.Extensions.DependencyInjection;

namespace HotelManagement.Api.Extensions;

public static class BookingServiceRegistration
{
    public static IServiceCollection AddBookingServices(this IServiceCollection services)
    {
        services.AddScoped<IAvailabilityService, AvailabilityService>();
        services.AddScoped<IReservationService, ReservationService>();
        services.AddScoped<IDiningReservationService, DiningReservationService>();

        return services;
    }
}
