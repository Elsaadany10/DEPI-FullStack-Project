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
        var clock = services.GetRequiredService<IClock>();
        var passwordHasher = services.GetRequiredService<IPasswordHasher<User>>();

        if (db.Database.IsRelational())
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
        if (await db.Users.AnyAsync() || await db.RoomTypes.AnyAsync() || await db.Rooms.AnyAsync())
        {
            return;
        }

        var now = clock.Now;
        var today = clock.Today;

        // Users (9): 1 Admin, 2 Receptionists, 6 Verified Guests
        var admin = CreateSeedUser("Nour Hassan", "admin@nileview.example", "+20 100 100 0001", UserRole.Admin, now, passwordHasher);
        var sara = CreateSeedUser("Sara Youssef", "sara@nileview.example", "+20 100 100 0002", UserRole.Receptionist, now, passwordHasher);
        var omar = CreateSeedUser("Omar Khaled", "omar@nileview.example", "+20 100 100 0003", UserRole.Receptionist, now, passwordHasher);

        var mona = CreateSeedUser("Mona Adel", "mona@example.com", "+20 101 234 5601", UserRole.Guest, now, passwordHasher);
        var karim = CreateSeedUser("Karim Fathy", "karim@example.com", "+20 101 234 5602", UserRole.Guest, now, passwordHasher);
        var laila = CreateSeedUser("Laila Samir", "laila@example.com", "+20 101 234 5603", UserRole.Guest, now, passwordHasher);
        var hany = CreateSeedUser("Hany Mostafa", "hany@example.com", "+20 101 234 5604", UserRole.Guest, now, passwordHasher);
        var dina = CreateSeedUser("Dina Ashraf", "dina@example.com", "+20 101 234 5605", UserRole.Guest, now, passwordHasher);
        var youssef = CreateSeedUser("Youssef Nabil", "youssef@example.com", "+20 101 234 5606", UserRole.Guest, now, passwordHasher);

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

        // Reservations (11): relative to today with zero room date overlaps
        // 2 Confirmed checking in Today (Front Desk Check-In demo)
        var resArrival1 = CreateSeedReservation(
            "HTL-NV2401", laila.Id, r104.Id, today, today.AddDays(3), 2, dbl.PricePerNight,
            ReservationStatus.Confirmed, now.AddDays(-3), "High floor room preferred");
        var resArrival2 = CreateSeedReservation(
            "HTL-NV2402", hany.Id, r101.Id, today, today.AddDays(2), 1, single.PricePerNight,
            ReservationStatus.Confirmed, now.AddDays(-3), "Late afternoon arrival");

        // 2 CheckedIn currently staying (checked in 2 days ago, checking out in 2 days)
        var resStay1 = CreateSeedReservation(
            "HTL-NV2403", mona.Id, r103.Id, today.AddDays(-2), today.AddDays(2), 2, dbl.PricePerNight,
            ReservationStatus.CheckedIn, now.AddDays(-5), "Airport shuttle requested");
        var resStay2 = CreateSeedReservation(
            "HTL-NV2404", dina.Id, r203.Id, today.AddDays(-2), today.AddDays(2), 4, family.PricePerNight,
            ReservationStatus.CheckedIn, now.AddDays(-5), "Extra baby crib provided");

        // 1 CheckedIn checking out Today (Check-Out & balance collection demo)
        var resDeparture1 = CreateSeedReservation(
            "HTL-NV2405", karim.Id, r201.Id, today.AddDays(-2), today, 2, dbl.PricePerNight,
            ReservationStatus.CheckedIn, now.AddDays(-4), "Express checkout requested");

        // 3 Upcoming Confirmed over the next 7 days
        var resUpcoming1 = CreateSeedReservation(
            "HTL-NV2406", youssef.Id, r301.Id, today.AddDays(1), today.AddDays(4), 2, deluxe.PricePerNight,
            ReservationStatus.Confirmed, now.AddDays(-2), "Nile view anniversary setup");
        var resUpcoming2 = CreateSeedReservation(
            "HTL-NV2407", mona.Id, r202.Id, today.AddDays(3), today.AddDays(6), 2, dbl.PricePerNight,
            ReservationStatus.Confirmed, now.AddDays(-1), null);
        var resUpcoming3 = CreateSeedReservation(
            "HTL-NV2408", karim.Id, r204.Id, today.AddDays(5), today.AddDays(7), 3, family.PricePerNight,
            ReservationStatus.Confirmed, now.AddDays(-1), "Connecting rooms requested");

        // 3 Past Completed (CheckedOut) within the last 10 days
        var resPast1 = CreateSeedReservation(
            "HTL-NV2409", laila.Id, r102.Id, today.AddDays(-10), today.AddDays(-7), 1, single.PricePerNight,
            ReservationStatus.CheckedOut, now.AddDays(-12), "Business trip stay");
        var resPast2 = CreateSeedReservation(
            "HTL-NV2410", youssef.Id, r301.Id, today.AddDays(-6), today.AddDays(-4), 2, deluxe.PricePerNight,
            ReservationStatus.CheckedOut, now.AddDays(-9), "Early breakfast requested");
        var resPast3 = CreateSeedReservation(
            "HTL-NV2411", hany.Id, r202.Id, today.AddDays(-4), today.AddDays(-1), 2, dbl.PricePerNight,
            ReservationStatus.CheckedOut, now.AddDays(-6), null);

        db.Reservations.AddRange(
            resArrival1, resArrival2,
            resStay1, resStay2,
            resDeparture1,
            resUpcoming1, resUpcoming2, resUpcoming3,
            resPast1, resPast2, resPast3);
        await db.SaveChangesAsync();

        // Payments (7): realistic active partial/full payments, today deposit, and completed historical payments
        db.Payments.AddRange(
            new Payment
            {
                ReservationId = resStay1.Id,
                Amount = 2400.00m,
                Method = PaymentMethod.Card,
                PaidAt = now.AddDays(-2),
                RecordedByUserId = sara.Id,
                Notes = "Partial payment at check-in"
            },
            new Payment
            {
                ReservationId = resStay2.Id,
                Amount = 8800.00m,
                Method = PaymentMethod.Card,
                PaidAt = now.AddDays(-2),
                RecordedByUserId = omar.Id,
                Notes = "Paid in full at check-in"
            },
            new Payment
            {
                ReservationId = resDeparture1.Id,
                Amount = 1200.00m,
                Method = PaymentMethod.Cash,
                PaidAt = now.AddDays(-2),
                RecordedByUserId = sara.Id,
                Notes = "Advance deposit (remaining balance due at checkout)"
            },
            new Payment
            {
                ReservationId = resArrival2.Id,
                Amount = 800.00m,
                Method = PaymentMethod.Cash,
                PaidAt = now,
                RecordedByUserId = omar.Id,
                Notes = "Deposit collected today"
            },
            new Payment
            {
                ReservationId = resPast1.Id,
                Amount = 2400.00m,
                Method = PaymentMethod.Card,
                PaidAt = now.AddDays(-7),
                RecordedByUserId = sara.Id,
                Notes = "Settled in full on checkout"
            },
            new Payment
            {
                ReservationId = resPast2.Id,
                Amount = 6000.00m,
                Method = PaymentMethod.Card,
                PaidAt = now.AddDays(-4),
                RecordedByUserId = omar.Id,
                Notes = "Settled in full on checkout"
            },
            new Payment
            {
                ReservationId = resPast3.Id,
                Amount = 3600.00m,
                Method = PaymentMethod.Cash,
                PaidAt = now.AddDays(-1),
                RecordedByUserId = sara.Id,
                Notes = "Settled in full on checkout"
            });

        // DiningReservations (4): 2 today, 1 upcoming, 1 recent completed
        db.DiningReservations.AddRange(
            new DiningReservation
            {
                ReservationCode = "DIN-NV2401",
                VenueId = "terrace",
                VenueName = "Al-Nile Terrace",
                GuestUserId = mona.Id,
                GuestName = mona.FullName,
                ReservationDate = today,
                ReservationTime = "19:30",
                PartySize = 2,
                Status = DiningReservationStatus.Confirmed,
                Notes = "Riverside table preferred",
                CreatedAt = now.AddDays(-1)
            },
            new DiningReservation
            {
                ReservationCode = "DIN-NV2402",
                VenueId = "cafe",
                VenueName = "Corniche Artisan Café",
                GuestUserId = dina.Id,
                GuestName = dina.FullName,
                ReservationDate = today,
                ReservationTime = "13:00",
                PartySize = 4,
                Status = DiningReservationStatus.Seated,
                Notes = "Family brunch seating",
                CreatedAt = now.AddHours(-3)
            },
            new DiningReservation
            {
                ReservationCode = "DIN-NV2403",
                VenueId = "rooftop",
                VenueName = "Lotus Rooftop Lounge",
                GuestUserId = youssef.Id,
                GuestName = youssef.FullName,
                ReservationDate = today.AddDays(2),
                ReservationTime = "21:00",
                PartySize = 2,
                Status = DiningReservationStatus.Confirmed,
                Notes = "Sunset lounge seating",
                CreatedAt = now.AddHours(-5)
            },
            new DiningReservation
            {
                ReservationCode = "DIN-NV2404",
                VenueId = "terrace",
                VenueName = "Al-Nile Terrace",
                GuestUserId = karim.Id,
                GuestName = karim.FullName,
                ReservationDate = today.AddDays(-2),
                ReservationTime = "20:00",
                PartySize = 3,
                Status = DiningReservationStatus.Completed,
                Notes = null,
                CreatedAt = now.AddDays(-3)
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
            IsEmailVerified = true,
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
        DateTime createdAt,
        string? notes = null)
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
            Notes = notes,
            CreatedAt = createdAt
        };
    }
}
