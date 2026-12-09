using System.Reflection;
using HotelManagement.Api.Controllers;
using HotelManagement.Api.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authorization.Infrastructure;
using Microsoft.AspNetCore.Mvc;

namespace HotelManagement.Tests.Security;

public class AuthorizationAttributesTests
{
    private static IEnumerable<(Type Controller, MethodInfo Action)> GetAllControllerActions()
    {
        var assembly = typeof(AuthController).Assembly;
        var controllers = assembly.GetTypes()
            .Where(t => !t.IsAbstract && typeof(ControllerBase).IsAssignableFrom(t));

        foreach (var controller in controllers)
        {
            var actions = controller.GetMethods(BindingFlags.Instance | BindingFlags.Public | BindingFlags.DeclaredOnly)
                .Where(m => !m.IsSpecialName);

            foreach (var action in actions)
            {
                yield return (controller, action);
            }
        }
    }

    private static string? GetEffectivePolicy(Type controller, MethodInfo action)
    {
        if (action.GetCustomAttribute<AllowAnonymousAttribute>() is not null)
        {
            return null;
        }

        var actionAuth = action.GetCustomAttribute<AuthorizeAttribute>();
        if (actionAuth is not null)
        {
            return actionAuth.Policy;
        }

        return controller.GetCustomAttribute<AuthorizeAttribute>()?.Policy;
    }

    // TC-SEC-03*
    [Fact]
    public void AllControllerActions_HaveAuthorizeOrAllowAnonymous()
    {
        // Arrange
        var actions = GetAllControllerActions().ToList();

        // Act & Assert
        Assert.NotEmpty(actions);
        foreach (var (controller, action) in actions)
        {
            var hasAllowAnonymous = action.GetCustomAttribute<AllowAnonymousAttribute>() is not null
                || controller.GetCustomAttribute<AllowAnonymousAttribute>() is not null;
            var hasAuthorize = action.GetCustomAttribute<AuthorizeAttribute>() is not null
                || controller.GetCustomAttribute<AuthorizeAttribute>() is not null;

            Assert.True(
                hasAllowAnonymous || hasAuthorize,
                $"{controller.Name}.{action.Name} is missing [Authorize] or [AllowAnonymous].");
        }
    }

    // TC-SEC-04*
    [Theory]
    [InlineData(typeof(ReservationsController), nameof(ReservationsController.CheckIn), Policies.StaffOnly)]
    [InlineData(typeof(ReservationsController), nameof(ReservationsController.CheckOut), Policies.StaffOnly)]
    [InlineData(typeof(ReservationsController), nameof(ReservationsController.List), Policies.StaffOnly)]
    [InlineData(typeof(ReservationsController), nameof(ReservationsController.Create), Policies.GuestUp)]
    [InlineData(typeof(ReservationsController), nameof(ReservationsController.GetMy), Policies.GuestUp)]
    [InlineData(typeof(ReservationsController), nameof(ReservationsController.GetById), Policies.GuestUp)]
    [InlineData(typeof(ReservationsController), nameof(ReservationsController.Cancel), Policies.GuestUp)]
    [InlineData(typeof(PaymentsController), nameof(PaymentsController.Create), Policies.StaffOnly)]
    [InlineData(typeof(PaymentsController), nameof(PaymentsController.GetByReservation), Policies.StaffOnly)]
    [InlineData(typeof(DashboardController), nameof(DashboardController.Summary), Policies.StaffOnly)]
    [InlineData(typeof(UsersController), nameof(UsersController.List), Policies.AdminOnly)]
    [InlineData(typeof(UsersController), nameof(UsersController.ListActiveGuests), Policies.StaffOnly)]
    [InlineData(typeof(UsersController), nameof(UsersController.Create), Policies.AdminOnly)]
    [InlineData(typeof(UsersController), nameof(UsersController.Update), Policies.AdminOnly)]
    [InlineData(typeof(UsersController), nameof(UsersController.Delete), Policies.AdminOnly)]
    [InlineData(typeof(RoomTypesController), nameof(RoomTypesController.Create), Policies.AdminOnly)]
    [InlineData(typeof(RoomTypesController), nameof(RoomTypesController.Update), Policies.AdminOnly)]
    [InlineData(typeof(RoomTypesController), nameof(RoomTypesController.Deactivate), Policies.AdminOnly)]
    [InlineData(typeof(RoomsController), nameof(RoomsController.List), Policies.StaffOnly)]
    [InlineData(typeof(RoomsController), nameof(RoomsController.GetById), Policies.StaffOnly)]
    [InlineData(typeof(RoomsController), nameof(RoomsController.Create), Policies.AdminOnly)]
    [InlineData(typeof(RoomsController), nameof(RoomsController.Update), Policies.AdminOnly)]
    [InlineData(typeof(RoomsController), nameof(RoomsController.Delete), Policies.AdminOnly)]
    [InlineData(typeof(AuthController), nameof(AuthController.Me), Policies.GuestUp)]
    [InlineData(typeof(AuthController), nameof(AuthController.ChangePassword), Policies.GuestUp)]
    [InlineData(typeof(DiningReservationsController), nameof(DiningReservationsController.Create), Policies.GuestUp)]
    [InlineData(typeof(DiningReservationsController), nameof(DiningReservationsController.GetMy), Policies.GuestUp)]
    [InlineData(typeof(DiningReservationsController), nameof(DiningReservationsController.List), Policies.StaffOnly)]
    [InlineData(typeof(DiningReservationsController), nameof(DiningReservationsController.Cancel), Policies.GuestUp)]
    [InlineData(typeof(DiningReservationsController), nameof(DiningReservationsController.Seat), Policies.StaffOnly)]
    [InlineData(typeof(DiningReservationsController), nameof(DiningReservationsController.Complete), Policies.StaffOnly)]
    public void SensitiveControllerActions_UseExpectedPolicy(Type controller, string actionName, string expectedPolicy)
    {
        // Arrange
        var method = controller.GetMethod(actionName);
        Assert.NotNull(method);

        // Act
        var actualPolicy = GetEffectivePolicy(controller, method!);

        // Assert
        Assert.Equal(expectedPolicy, actualPolicy);
    }

    // TC-SEC-05
    [Theory]
    [InlineData(Policies.StaffOnly, Roles.Admin, true)]
    [InlineData(Policies.StaffOnly, Roles.Receptionist, true)]
    [InlineData(Policies.StaffOnly, Roles.Guest, false)]
    [InlineData(Policies.AdminOnly, Roles.Admin, true)]
    [InlineData(Policies.AdminOnly, Roles.Receptionist, false)]
    [InlineData(Policies.AdminOnly, Roles.Guest, false)]
    public void RolePolicies_MatchExpectedRoleAccess(string policyName, string role, bool shouldAllow)
    {
        // Arrange
        var options = new AuthorizationOptions();
        AuthorizationPolicies.Configure(options);
        var policy = options.GetPolicy(policyName);
        Assert.NotNull(policy);

        var rolesRequirement = policy!.Requirements.OfType<RolesAuthorizationRequirement>().Single();
        var allowedRoles = rolesRequirement.AllowedRoles.ToHashSet(StringComparer.Ordinal);

        // Act
        var isAllowed = allowedRoles.Contains(role);

        // Assert
        Assert.Equal(shouldAllow, isAllowed);
    }
}
