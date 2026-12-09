using Microsoft.AspNetCore.Authorization;

namespace HotelManagement.Api.Security;

public static class AuthorizationPolicies
{
    public static void Configure(AuthorizationOptions options)
    {
        options.AddPolicy(Policies.GuestUp, policy =>
            policy.RequireRole(Roles.Guest, Roles.Receptionist, Roles.Admin));

        options.AddPolicy(Policies.StaffOnly, policy =>
            policy.RequireRole(Roles.Receptionist, Roles.Admin));

        options.AddPolicy(Policies.AdminOnly, policy =>
            policy.RequireRole(Roles.Admin));
    }
}
