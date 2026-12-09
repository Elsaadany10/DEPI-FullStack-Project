# Nile View Hotel Management System — Technical Documentation

**Live Production URL:** [https://nile-view-hotel.runasp.net](https://nile-view-hotel.runasp.net)  
**Target Framework:** .NET 10 (`net10.0`) · **Database:** Microsoft SQL Server · **Frontend:** Vanilla ES Modules + Bootstrap 5 (LTR/RTL)

---

## 1. System Architecture

Nile View Hotel is structured as a decoupled yet single-host-capable web application consisting of an ASP.NET Core 10 Web API backend (`src/HotelManagement.Api`) and a modular static frontend (`src/frontend`).

```text
+-------------------------------------------------------------------+
|                   Client Browser (Desktop / Mobile)               |
|    Public Guest Portal (EN/AR)   |   Staff & Admin Portal (EN/AR) |
+----------------------------------+--------------------------------+
                                   | HTTPS + JSON + Bearer JWT
                                   v
+-------------------------------------------------------------------+
|               ASP.NET Core 10 Pipeline (Program.cs)               |
|  ExceptionMiddleware -> HttpsRedirection -> StaticFiles (wwwroot/ |
|  ../frontend) -> CORS -> JwtBearer Auth -> Role Authorization     |
+----------------------------------+--------------------------------+
                                   |
                                   v
+-------------------------------------------------------------------+
|                     Controllers & DTO Layer                       |
|   Auth | Availability | RoomTypes | Rooms | Reservations |        |
|   Payments | DiningReservations | Dashboard | Users               |
+----------------------------------+--------------------------------+
                                   |
                                   v
+-------------------------------------------------------------------+
|                  Service & Domain Rules Layer                     |
|   BookingRules, AccountHelpers, IClock, Availability, Payments    |
+----------------------------------+--------------------------------+
                                   | EF Core 10
                                   v
+-------------------------------------------------------------------+
|                 SQL Server (AppDbContext + Migrations)            |
|  Users | RoomTypes | Rooms | Reservations | Payments | DiningRes  |
+-------------------------------------------------------------------+
```

### Key Architectural Decisions
- **Global Error Handling (`ExceptionMiddleware.cs`):** Maps domain exceptions (`ValidationException` -> `400`, `UnauthorizedException` -> `401`, `ForbiddenException` -> `403`, `NotFoundException` -> `404`, `ConflictException` -> `409`) and `ModelState` failures into a consistent JSON `ErrorResponse` (`{ status, message, errors }`).
- **Deterministic Time (`IClock` / `SystemClock`):** Date calculations in services and seeders use `IClock` (`Now`, `Today`) rather than calling `DateTime.UtcNow` directly, enabling deterministic unit testing with `FakeClock`.
- **Single Source of Truth for Frontend (`src/frontend`):** Source control keeps `src/frontend` separate from `src/HotelManagement.Api` with no duplicated `wwwroot` folder in Git.

---

## 2. Database Schema & Migrations

Managed by Entity Framework Core (`AppDbContext` in `src/HotelManagement.Api/Data/AppDbContext.cs`) with Fluent API configurations in `src/HotelManagement.Api/Data/Configurations/`.

### Entities

| Table (`DbSet`) | Key Columns | Relationships & Constraints |
| --- | --- | --- |
| `Users` | `Id`, `FullName`, `Email`, `PasswordHash`, `Phone`, `Role` (`Guest`, `Receptionist`, `Admin`), `IsActive`, `CreatedAt` | Unique email index; passwords hashed via ASP.NET Core `IPasswordHasher<User>` |
| `RoomTypes` | `Id`, `Name`, `Description`, `PricePerNight`, `MaxGuests`, `ImageUrl`, `IsActive` | 1-to-many with `Rooms`; deactivated (`IsActive = false`) rather than hard-deleted to preserve history |
| `Rooms` | `Id`, `RoomNumber`, `Floor`, `RoomTypeId`, `Status` (`Available`, `Maintenance`), `Notes` | Unique `RoomNumber`; FK to `RoomType` |
| `Reservations` | `Id`, `ReservationCode`, `GuestUserId`, `RoomId`, `CheckInDate`, `CheckOutDate`, `NumberOfGuests`, `NightlyRate`, `TotalPrice`, `Status` (`Confirmed`, `CheckedIn`, `CheckedOut`, `Cancelled`), `Notes`, `CreatedAt` | Unique `ReservationCode` (`HTL-...`); FKs to `User` and `Room`; overlap checks enforce no double-booking |
| `Payments` | `Id`, `ReservationId`, `Amount`, `Method` (`Cash`, `Card`), `PaidAt`, `RecordedByUserId`, `Notes` | FKs to `Reservation` and recording staff `User`; validated not to exceed remaining reservation balance |
| `DiningReservations` | `Id`, `ReservationCode`, `VenueId`, `VenueName`, `GuestUserId` (nullable), `GuestName`, `ReservationDate`, `ReservationTime`, `PartySize`, `Status` (`Confirmed`, `Seated`, `Completed`, `Cancelled`), `Notes`, `CreatedAt` | Unique `ReservationCode` (`DIN-...`); optional FK to `User` allowing both anonymous guests and signed-in accounts |

### Migrations & Idempotent Seeding
- **Migrations:**
  - `20261123144630_InitialCreate`
  - `20261206202632_AddDiningReservations`
- **Startup Initialization (`Program.cs` + `DbInitializer.cs`):**
  - On startup, relational databases automatically execute `dbContext.Database.MigrateAsync()`.
  - When `"Seed:Enabled": true`, `DbInitializer.SeedAsync` runs `SeedDataAsync`, which checks `if (await db.Users.AnyAsync() || await db.RoomTypes.AnyAsync() || await db.Rooms.AnyAsync()) return;` before inserting demo users (1 Admin, 2 Receptionists, 6 Guests), 5 room types, 10 rooms, 10 reservations, and 4 payments. Re-running or restarting never creates duplicate rows.

---

## 3. JWT Authentication & Role-Based Access Control (RBAC)

- **Configuration (`JwtSettings.cs`):** Validated fail-fast at startup (`Program.cs`) requiring `Jwt:Key` >= 32 characters. Tokens are signed with HMAC-SHA256 (`JwtTokenService.cs`), validating `Issuer`, `Audience`, `Lifetime`, and `IssuerSigningKey`.
- **Authorization Policies (`Policies.cs` & `Roles.cs`):**
  - `Policies.GuestUp`: `Guest`, `Receptionist`, `Admin`
  - `Policies.StaffOnly`: `Receptionist`, `Admin`
  - `Policies.AdminOnly`: `Admin`
- **Unified Auth Error Responses:** `JwtBearerEvents.OnChallenge` (`401`) and `OnForbidden` (`403`) return structured JSON matching `ErrorResponse`.
- **Ownership & Role Rules:**
  - Guests can only view (`GET /api/reservations/{id}`) or cancel their own room and dining reservations; staff can manage any reservation.
  - Only `Admin` can create/edit/delete `RoomTypes`, create/edit/delete `Rooms`, or manage `Users`.
  - Guest accounts cannot be promoted to staff or staff demoted to Guest (`UserService`).

---

## 4. API Endpoints Reference

| Group | Method & Route | Auth Policy | Description |
| --- | --- | --- | --- |
| **Auth** | `POST /api/auth/register` | Public | Register a new `Guest` account and receive a JWT |
| | `POST /api/auth/login` | Public | Authenticate credentials and receive a JWT + user profile |
| | `GET /api/auth/me` | `GuestUp` | Return current authenticated user profile |
| **Availability** | `GET /api/availability` | Public | Query available room types & counts by `checkIn`, `checkOut`, `guests` |
| **Room Types** | `GET /api/room-types` | Public | List active room types (staff/admin may pass `includeInactive=true`) |
| | `GET /api/room-types/{id}` | Public | Get room type details |
| | `POST /api/room-types` | `AdminOnly` | Create a room type |
| | `PUT /api/room-types/{id}` | `AdminOnly` | Update a room type |
| | `DELETE /api/room-types/{id}` | `AdminOnly` | Deactivate a room type (`IsActive = false`) |
| **Rooms** | `GET /api/rooms` | `StaffOnly` | List rooms with optional `roomTypeId` and `status` filters |
| | `GET /api/rooms/{id}` | `StaffOnly` | Get room details |
| | `POST /api/rooms` | `AdminOnly` | Create a room |
| | `PUT /api/rooms/{id}` | `AdminOnly` | Update room number, floor, type, status, or notes |
| | `DELETE /api/rooms/{id}` | `AdminOnly` | Delete a room |
| **Reservations** | `POST /api/reservations` | `GuestUp` | Create a room reservation (assigns available room & generates `HTL-...` code) |
| | `GET /api/reservations/my` | `GuestUp` | List current user's room reservations |
| | `GET /api/reservations` | `StaffOnly` | Search/filter all room reservations (`status`, `checkInFrom`, `checkInTo`, `search`) |
| | `GET /api/reservations/{id}` | `GuestUp` | Get reservation details (enforces ownership for Guests) |
| | `PUT /api/reservations/{id}/cancel` | `GuestUp` | Cancel a confirmed reservation |
| | `PUT /api/reservations/{id}/check-in` | `StaffOnly` | Check in a confirmed reservation |
| | `PUT /api/reservations/{id}/check-out` | `StaffOnly` | Check out a checked-in reservation |
| **Payments** | `GET /api/reservations/{reservationId}/payments` | `StaffOnly` | List payments and remaining balance for a reservation |
| | `POST /api/reservations/{reservationId}/payments` | `StaffOnly` | Record a `Cash` or `Card` payment up to remaining balance |
| **Dining** | `POST /api/dining-reservations` | Public | Reserve a dining table (`terrace`, `rooftop`, `cafe`) with `DIN-...` code |
| | `GET /api/dining-reservations/my` | `GuestUp` | List current user's dining reservations |
| | `GET /api/dining-reservations` | `StaffOnly` | Filter all dining reservations (`status`, `venueId`, `search`) |
| | `PUT /api/dining-reservations/{id}/cancel` | `GuestUp` | Cancel a dining reservation (enforces ownership for Guests) |
| | `PUT /api/dining-reservations/{id}/seat` | `StaffOnly` | Mark a confirmed table reservation as `Seated` |
| | `PUT /api/dining-reservations/{id}/complete` | `StaffOnly` | Mark a table reservation as `Completed` |
| **Dashboard** | `GET /api/dashboard/summary` | `StaffOnly` | Return today's arrivals, departures, occupancy, maintenance, and payments totals |
| **Users** | `GET /api/users` | `AdminOnly` | List users filtered by `role` and `isActive` |
| | `POST /api/users` | `AdminOnly` | Create a `Receptionist` or `Admin` account |
| | `PUT /api/users/{id}` | `AdminOnly` | Update user profile, role, or active status |

---

## 5. Frontend Architecture

Located in `src/frontend/` using ES Modules, Bootstrap 5.3 (bundled locally in `assets/vendor/bootstrap/`), and `css/theme.css`.

- **Environment-Aware API Base (`js/shared/config.js`):** Targets `http://localhost:5255/api` when opened via VS Code Live Server (`127.0.0.1:5500` / `localhost:5500`), and `${window.location.origin}/api` when hosted directly by ASP.NET Core locally or on MonsterASP.NET.
- **Centralized HTTP Client (`js/shared/api.js`):** All API requests go exclusively through `api.js`, automatically attaching `Authorization: Bearer <token>`, parsing unified error payloads, and redirecting to `login.html` on `401`.
- **Full Bilingual EN/AR + RTL/LTR Engine (`js/shared/i18n.js` & `layout.js`):**
  - Contains 425 synchronized keys in `DICT.en` and `DICT.ar`.
  - Toggling `EN | عربي` updates `document.documentElement.lang` / `dir`, swaps `bootstrap.min.css` <-> `bootstrap.rtl.min.css`, translates `<title>` via `titleKey`, updates typography (`Playfair Display` + `Plus Jakarta Sans` for EN; `Cairo` + `Tajawal` for AR), and re-renders active views via `onLangChange`.
- **Luxury Custom Date Range Picker (`js/shared/date-picker.js`):** Shared component across `index.html`, `rooms.html`, `room-details.html`, and `booking.html` displaying formatted dates, night-count badge, dual-month desktop calendar, RTL arrow flipping, max-30-night validation, and `stopPropagation()` + DOM-presence outside-click handling.
- **Guest Portal:** Hero search bar, room showcase, Hotel Info & Amenities cards, Dining & Gastronomy section with curated menus and table reservation modal, availability search, booking confirmation, and My Reservations (room + dining cancellations).
- **Admin & Front-Desk Portal (`admin/`):**
  - `dashboard.html`: 2-row KPI grid (Front Desk & Revenue + Room Inventory with Occupancy Rate progress bar), clickable filter links, Today's Arrivals & Departures quick check-in/out table, Today's Dining & Room Breakdown bar, and high-contrast shortcut pills.
  - `reservations.html`: Tabbed Room & Dining reservation management, filters, status transitions, and payment recording modal.
  - `rooms.html`, `room-types.html`, `users.html`: Full CRUD/status management with role-based UI visibility (`Receptionist` read-only vs. `Admin` full write).

---

## 6. Automated Testing & CI

Test project: `tests/HotelManagement.Tests/HotelManagement.Tests.csproj` (xUnit + EF Core InMemory/SQLite helpers in `TestHelpers/`).

### Test Coverage Breakdown (207 Total Tests)
- **Security (`Security/`):** `AuthorizationAttributesTests`, `JwtTokenServiceTests` — verifies controller/action `[Authorize]` policy attributes and JWT claim/signature generation & validation.
- **Services (`Services/`):**
  - `AuthServiceTests`
  - `AvailabilityServiceTests`
  - `DashboardServiceTests`
  - `DiningReservationServiceTests`
  - `PaymentServiceTests`
  - `BookingRulesTests`, `ReservationCreateTests`, `ReservationQueryTests`, `ReservationCancelTests`, `ReservationCheckInOutTests`
  - `RoomTypeServiceTests`, `RoomServiceTests`, `UserServiceTests`

**Latest Verified Run:**
```bash
dotnet test -c Release --no-restore
# Passed! - Failed: 0, Passed: 207, Skipped: 0, Total: 207
```

**CI Pipeline (`.github/workflows/ci.yml`):** Automatically runs `dotnet restore`, `dotnet build --no-restore`, and `dotnet test --no-build --verbosity normal` on pull requests targeting `develop` or `main`.

---

## 7. Production Deployment (MonsterASP.NET)

1. **Zero-Duplication Publish Bundling:**
   - Locally, `Program.cs` detects `../frontend` via `PhysicalFileProvider` and serves it directly.
   - `HotelManagement.Api.csproj` includes `<Content Include="..\frontend\**" CopyToPublishDirectory="PreserveNewest" LinkBase="wwwroot" />`, so `dotnet publish` / Visual Studio WebDeploy bundles `src/frontend/**` into `wwwroot/` in the publish artifact only.
   - In production, `Directory.Exists("../frontend")` is `false`, so `Program.cs` falls back to `builder.Environment.WebRootFileProvider`.
2. **Production Configuration & CORS:**
   - `appsettings.Production.json` supplies the MonsterASP.NET SQL Server connection string, production `Jwt:Key`, `"Seed": { "Enabled": true }`, and `"Cors:AllowedOrigins"` (`https://nile-view-hotel.runasp.net`, `http://nile-view-hotel.runasp.net`).
   - Both `appsettings.Production.json` and `*.pubxml*` publish profiles are excluded from Git by `.gitignore`.
3. **First-Launch Database Provisioning:**
   - On startup, `Program.cs` runs `dbContext.Database.MigrateAsync()` and `DbInitializer.SeedAsync(app.Services)` so the remote SQL Server schema and demo dataset initialize automatically and idempotently.
