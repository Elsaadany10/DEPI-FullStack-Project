using HotelManagement.Api.Models;
using HotelManagement.Api.Services.Auth;
using HotelManagement.Api.Services.Dashboard;
using HotelManagement.Api.Services.Email;
using HotelManagement.Api.Services.Payments;
using HotelManagement.Api.Services.Rooms;
using HotelManagement.Api.Services.RoomTypes;
using HotelManagement.Api.Services.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;

namespace HotelManagement.Api.Extensions;

public static class AccountServiceRegistration
{
    public static IServiceCollection AddAccountServices(this IServiceCollection services)
    {
        services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
        services.AddScoped<IEmailSender, SmtpEmailSender>();
        services.AddScoped<IOtpService, OtpService>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IRoomTypeService, RoomTypeService>();
        services.AddScoped<IRoomService, RoomService>();
        services.AddScoped<IDashboardService, DashboardService>();
        services.AddScoped<IPaymentService, PaymentService>();

        return services;
    }
}
