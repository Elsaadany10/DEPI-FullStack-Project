using HotelManagement.Api.Common;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Api.Data.Seed;

public static class DbInitializer
{
    public const string DemoPassword = "Hotel#12345";

    public static async Task SeedAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var services = scope.ServiceProvider;

        var db = services.GetRequiredService<AppDbContext>();
        var env = services.GetRequiredService<IHostEnvironment>();
        var clock = services.GetRequiredService<IClock>();
        var passwordHasher = services.GetRequiredService<IPasswordHasher<User>>();

        if (env.IsDevelopment() && db.Database.IsRelational())
        {
            await db.Database.MigrateAsync();
        }

        await SeedDataAsync(db, clock, passwordHasher);
    }

    public static async Task SeedDataAsync(
        AppDbContext db,
        IClock clock,
        IPasswordHasher<User> passwordHasher)
    {
        if (await db.Users.AnyAsync())
        {
            return;
        }

        var now = clock.Now;
        var today = clock.Today;

        // Users (9): 1 Admin, 2 Receptionists, 6 Guests
        var admin = CreateSeedUser("Nour Hassan", "admin@nileview.example", "0100 000 0001", UserRole.Admin, now, passwordHasher);
        var sara = CreateSeedUser("Sara Youssef", "sara@nileview.example", "0100 000 0002", UserRole.Receptionist, now, passwordHasher);
        var omar = CreateSeedUser("Omar Khaled", "omar@nileview.example", "0100 000 0003", UserRole.Receptionist, now, passwordHasher);

        var mona = CreateSeedUser("Mona Adel", "mona@example.com", "0100 000 0004", UserRole.Guest, now, passwordHasher);
        var karim = CreateSeedUser("Karim Fathy", "karim@example.com", "0100 000 0005", UserRole.Guest, now, passwordHasher);
        var laila = CreateSeedUser("Laila Samir", "laila@example.com", "0100 000 0006", UserRole.Guest, now, passwordHasher);
        var hany = CreateSeedUser("Hany Mostafa", "hany@example.com", "0100 000 0007", UserRole.Guest, now, passwordHasher);
        var dina = CreateSeedUser("Dina Ashraf", "dina@example.com", "0100 000 0008", UserRole.Guest, now, passwordHasher);
        var youssef = CreateSeedUser("Youssef Nabil", "youssef@example.com", "0100 000 0009", UserRole.Guest, now, passwordHasher);

        db.Users.AddRange(admin, sara, omar, mona, karim, laila, hany, dina, youssef);
        await db.SaveChangesAsync();

        // RoomTypes (5): 4 active, 1 inactive (Presidential Suite)
        var single = new RoomType
        {
            Name = "Single Room",
            Description = "Cozy room with a single bed and city view.",
            PricePerNight = 800.00m,
            MaxGuests = 1,
            ImageUrl = "assets/img/rooms/single.jpg",
            IsActive = true
        };
        var dbl = new RoomType
        {
            Name = "Double Room",
            Description = "Queen bed, city view.",
            PricePerNight = 1200.00m,
            MaxGuests = 2,
            ImageUrl = "assets/img/rooms/double.jpg",
            IsActive = true
        };
        var family = new RoomType
        {
            Name = "Family Suite",
            Description = "Spacious suite with two bedrooms for families.",
            PricePerNight = 2200.00m,
            MaxGuests = 4,
            ImageUrl = "assets/img/rooms/family.jpg",
            IsActive = true
        };
        var deluxe = new RoomType
        {
            Name = "Deluxe Suite",
            Description = "Luxury suite overlooking the Nile.",
            PricePerNight = 3000.00m,
            MaxGuests = 3,
            ImageUrl = "assets/img/rooms/deluxe.jpg",
            IsActive = true
        };
        var presidential = new RoomType
        {
            Name = "Presidential Suite",
            Description = "Top-floor presidential suite (currently unavailable).",
            PricePerNight = 6000.00m,
            MaxGuests = 4,
            ImageUrl = "assets/img/rooms/presidential.jpg",
            IsActive = false
        };

        db.RoomTypes.AddRange(single, dbl, family, deluxe, presidential);
        await db.SaveChangesAsync();

        // Rooms (10): 101-104 (floor 1), 201-204 (floor 2), 301-302 (floor 3; 302 in Maintenance)
        var r101 = new Room { RoomNumber = "101", Floor = 1, RoomTypeId = single.Id, Status = RoomStatus.Available };
        var r102 = new Room { RoomNumber = "102", Floor = 1, RoomTypeId = single.Id, Status = RoomStatus.Available };
        var r103 = new Room { RoomNumber = "103", Floor = 1, RoomTypeId = dbl.Id, Status = RoomStatus.Available };
        var r104 = new Room { RoomNumber = "104", Floor = 1, RoomTypeId = dbl.Id, Status = RoomStatus.Available };
        var r201 = new Room { RoomNumber = "201", Floor = 2, RoomTypeId = dbl.Id, Status = RoomStatus.Available };
        var r202 = new Room { RoomNumber = "202", Floor = 2, RoomTypeId = dbl.Id, Status = RoomStatus.Available };
        var r203 = new Room { RoomNumber = "203", Floor = 2, RoomTypeId = family.Id, Status = RoomStatus.Available };
        var r204 = new Room { RoomNumber = "204", Floor = 2, RoomTypeId = family.Id, Status = RoomStatus.Available };
        var r301 = new Room { RoomNumber = "301", Floor = 3, RoomTypeId = deluxe.Id, Status = RoomStatus.Available };
        var r302 = new Room { RoomNumber = "302", Floor = 3, RoomTypeId = deluxe.Id, Status = RoomStatus.Maintenance, Notes = "Scheduled AC maintenance" };

        db.Rooms.AddRange(r101, r102, r103, r104, r201, r202, r203, r204, r301, r302);
        await db.SaveChangesAsync();

        // Reservations (10) per Section 5.7 seed data plan
        var res1 = CreateSeedReservation("HTL-NV234A", mona.Id, r103.Id, today.AddDays(-2), today.AddDays(2), 2, dbl.PricePerNight, ReservationStatus.CheckedIn, now.AddDays(-5));
        var res2 = CreateSeedReservation("HTL-NV234B", karim.Id, r201.Id, today.AddDays(-1), today, 2, dbl.PricePerNight, ReservationStatus.CheckedIn, now.AddDays(-4));
        var res3 = CreateSeedReservation("HTL-NV234C", laila.Id, r104.Id, today, today.AddDays(3), 2, dbl.PricePerNight, ReservationStatus.Confirmed, now.AddDays(-3));
        var res4 = CreateSeedReservation("HTL-NV234D", hany.Id, r101.Id, today, today.AddDays(2), 1, single.PricePerNight, ReservationStatus.Confirmed, now.AddDays(-3));
        var res5 = CreateSeedReservation("HTL-NV234E", dina.Id, r203.Id, today.AddDays(3), today.AddDays(7), 4, family.PricePerNight, ReservationStatus.Confirmed, now.AddDays(-2));
        var res6 = CreateSeedReservation("HTL-NV234F", youssef.Id, r301.Id, today.AddDays(1), today.AddDays(4), 2, deluxe.PricePerNight, ReservationStatus.Confirmed, now.AddDays(-2));
        var res7 = CreateSeedReservation("HTL-NV234G", mona.Id, r202.Id, today.AddDays(10), today.AddDays(12), 2, dbl.PricePerNight, ReservationStatus.Confirmed, now.AddDays(-1));
        var res8 = CreateSeedReservation("HTL-NV234H", karim.Id, r102.Id, today.AddDays(-10), today.AddDays(-7), 1, single.PricePerNight, ReservationStatus.CheckedOut, now.AddDays(-12));
        var res9 = CreateSeedReservation("HTL-NV234J", laila.Id, r204.Id, today.AddDays(5), today.AddDays(6), 3, family.PricePerNight, ReservationStatus.Cancelled, now.AddDays(-2));
        var res10 = CreateSeedReservation("HTL-NV234K", hany.Id, r103.Id, today.AddDays(2), today.AddDays(5), 2, dbl.PricePerNight, ReservationStatus.Confirmed, now.AddDays(-1));

        db.Reservations.AddRange(res1, res2, res3, res4, res5, res6, res7, res8, res9, res10);
        await db.SaveChangesAsync();

        // Payments (4) per Section 5.7 seed data plan
        db.Payments.AddRange(
            new Payment
            {
                ReservationId = res1.Id,
                Amount = 2400.00m,
                Method = PaymentMethod.Card,
                PaidAt = now.AddDays(-2),
                RecordedByUserId = sara.Id,
                Notes = "Partial payment at check-in"
            },
            new Payment
            {
                ReservationId = res2.Id,
                Amount = 1200.00m,
                Method = PaymentMethod.Cash,
                PaidAt = now.AddDays(-1),
                RecordedByUserId = sara.Id,
                Notes = "Paid in full"
            },
            new Payment
            {
                ReservationId = res4.Id,
                Amount = 500.00m,
                Method = PaymentMethod.Cash,
                PaidAt = now,
                RecordedByUserId = omar.Id,
                Notes = "Deposit collected today"
            },
            new Payment
            {
                ReservationId = res8.Id,
                Amount = 2400.00m,
                Method = PaymentMethod.Card,
                PaidAt = now.AddDays(-7),
                RecordedByUserId = sara.Id,
                Notes = "Paid in full"
            });

        await db.SaveChangesAsync();
    }

    private static User CreateSeedUser(
        string fullName,
        string email,
        string phone,
        UserRole role,
        DateTime createdAt,
        IPasswordHasher<User> passwordHasher)
    {
        var user = new User
        {
            FullName = fullName,
            Email = email,
            Phone = phone,
            Role = role,
            IsActive = true,
            CreatedAt = createdAt
        };
        user.PasswordHash = passwordHasher.HashPassword(user, DemoPassword);
        return user;
    }

    private static Reservation CreateSeedReservation(
        string code,
        int guestUserId,
        int roomId,
        DateOnly checkInDate,
        DateOnly checkOutDate,
        int guests,
        decimal nightlyRate,
        ReservationStatus status,
        DateTime createdAt)
    {
        var nights = checkOutDate.DayNumber - checkInDate.DayNumber;
        return new Reservation
        {
            ReservationCode = code,
            GuestUserId = guestUserId,
            RoomId = roomId,
            CheckInDate = checkInDate,
            CheckOutDate = checkOutDate,
            NumberOfGuests = guests,
            NightlyRate = nightlyRate,
            TotalPrice = nights * nightlyRate,
            Status = status,
            CreatedAt = createdAt
        };
    }
}
