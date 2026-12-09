# Nile View Hotel Management System — Technical Documentation

**Live Production URL:** [https://nile-view-hotel.runasp.net](https://nile-view-hotel.runasp.net)  
**Target Framework:** .NET 10 (`net10.0`) · **Database:** Microsoft SQL Server · **Frontend:** Vanilla ES Modules + Bootstrap 5 (LTR/RTL)

---

## 1. Project Overview & Target Users

Nile View Hotel is a full-stack hotel operations, room booking, and dining reservation system built with an ASP.NET Core 10 Web API (`src/HotelManagement.Api`) and a modular bilingual English/Arabic static frontend (`src/frontend`).

### Target User Roles (`UserRole` & `Policies`)

| Role | Policy | Scope & Access |
| --- | --- | --- |
| **Guest** | `Policies.GuestUp` | Public catalog browsing, availability search, OTP-verified guest registration, login/password management, room & dining reservation creation, viewing `My Reservations`, and cancelling own eligible `Confirmed` bookings. |
| **Receptionist** | `Policies.StaffOnly` | Operations Dashboard (KPIs, date/range filtering, quick check-in/out & dining actions), searching/filtering all room and dining reservations, creating bookings on behalf of active guests (`GET /api/users/guests`), check-in/check-out/cancel, payment recording (`Cash`/`Card`), dining `seat`/`complete`/`cancel`, and read-only room list access. |
| **Admin** | `Policies.AdminOnly` | Full Receptionist permissions plus `RoomTypes` CRUD & soft deactivation (including `includeInactive=true`), `Rooms` CRUD & maintenance/delete guards, and `Users` management (list/filter, create `Receptionist`/`Admin`, edit profile/role/active status, and safe deletion). |

---

## 2. System Architecture

```text
+-----------------------------------------------------------------------+
|                     Client Browser (Desktop / Mobile)                 |
|      Public Guest Portal (EN/AR)     |    Staff & Admin Portal (EN/AR)|
+--------------------------------------+--------------------------------+
                                       | HTTPS + JSON + Bearer JWT
                                       v
+-----------------------------------------------------------------------+
|                 ASP.NET Core 10 Pipeline (Program.cs)                 |
|  ExceptionMiddleware -> Swagger (Dev) -> HttpsRedirection ->          |
|  StaticFiles (../frontend or wwwroot) -> CORS -> JwtBearer -> RBAC    |
+--------------------------------------+--------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------+
|                       Controllers & DTO Layer                         |
|  Auth | Availability | Dashboard | DiningReservations | Payments |    |
|  Reservations | Rooms | RoomTypes | Users                             |
+--------------------------------------+--------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------+
|                   Services & Domain Rules Layer                       |
|  AuthService, OtpService, AccountHelpers, SmtpEmailSender,            |
|  BookingRules, ReservationService, AvailabilityService,               |
|  PaymentService, DiningReservationService, DashboardService,          |
|  RoomTypeService, RoomService, UserService, IClock/SystemClock        |
+--------------------------------------+--------------------------------+
                                       | EF Core 10 (SqlServer)
                                       v
+-----------------------------------------------------------------------+
|                 SQL Server (AppDbContext + Migrations)                |
|  Users | EmailOtps | RoomTypes | Rooms | Reservations | Payments |    |
|  DiningReservations                                                   |
+-----------------------------------------------------------------------+
```

### Key Architectural Decisions
- **Fail-Fast Configuration Validation (`Program.cs`):** Startup immediately throws if `Jwt:Key` is missing or shorter than 32 characters, or if `ConnectionStrings:DefaultConnection` is missing.
- **Unified Error Handling (`ExceptionMiddleware.cs` & `Program.cs`):**
  - Maps domain exceptions to structured `ErrorResponse` JSON (`{ status, message, errors }`): `ValidationException` (`400`), `UnauthorizedException` (`401`), `ForbiddenException` (`403`), `NotFoundException` (`404`), `ConflictException` (`409`), and unhandled exceptions (`500`).
  - `InvalidModelStateResponseFactory`, `JwtBearerEvents.OnChallenge` (`401`), and `OnForbidden` (`403`) return the same `ErrorResponse` shape with camelCase keys and string-serialized enums (`JsonStringEnumConverter`).
- **Deterministic Time (`IClock` / `SystemClock`):** Services and seeders resolve `Now` and `Today` via `IClock`, allowing deterministic unit tests with `FakeClock`.
- **Modular DI Registrations (`Extensions/`):** Account, user, room, room type, dashboard, payment, and email services are registered via `AddAccountServices()`; availability, room reservation, and dining reservation services are registered via `AddBookingServices()`.
- **Single Source of Truth Frontend (`src/frontend`):** No duplicated `wwwroot/` folder is tracked in Git. Locally, `Program.cs` serves `../frontend` via `PhysicalFileProvider`; during `dotnet publish`, `HotelManagement.Api.csproj` copies `../frontend/**` into the publish output's `wwwroot/`.

---

## 3. Database Schema, Constraints & Migrations

Managed by EF Core 10 (`AppDbContext` in `src/HotelManagement.Api/Data/AppDbContext.cs`) with Fluent API configurations under `src/HotelManagement.Api/Data/Configurations/`.

### Tables (`DbSet<T>`)

| Table (`DbSet`) | Key Columns | Relationships & Constraints |
| --- | --- | --- |
| `Users` | `Id`, `FullName`, `Email`, `PasswordHash`, `Phone`, `Role` (`Guest`, `Receptionist`, `Admin`), `IsActive`, `IsEmailVerified`, `CreatedAt` | Unique email index (`UX_Users_Email`); check constraint `CK_Users_Role`; passwords hashed via ASP.NET Core `IPasswordHasher<User>`. |
| `EmailOtps` | `Id`, `UserId`, `Email`, `Purpose` (`AccountVerification`, `PasswordReset`), `CodeHash`, `CodeSalt`, `CreatedAt`, `ExpiresAt`, `AttemptCount`, `MaxAttempts`, `ConsumedAt` | FK to `Users` (`OnDelete(DeleteBehavior.Cascade)`); check constraints `CK_EmailOtps_Purpose`, `CK_EmailOtps_Attempts`; indexed on `(Email, Purpose, CreatedAt)` and `(UserId, Purpose)`. |
| `RoomTypes` | `Id`, `Name`, `Description`, `PricePerNight`, `MaxGuests`, `ImageUrl`, `IsActive` | 1-to-many with `Rooms`; soft-deactivated (`IsActive = false`) rather than hard-deleted. |
| `Rooms` | `Id`, `RoomNumber`, `Floor`, `RoomTypeId`, `Status` (`Available`, `Maintenance`), `Notes` | Unique `RoomNumber`; FK to `RoomType`. |
| `Reservations` | `Id`, `ReservationCode` (`HTL-XXXXXX`), `GuestUserId`, `RoomId`, `CheckInDate`, `CheckOutDate`, `NumberOfGuests`, `NightlyRate`, `TotalPrice`, `Status` (`Confirmed`, `CheckedIn`, `CheckedOut`, `Cancelled`), `Notes` (max 300), `CreatedAt` | Unique `ReservationCode`; FKs to `User` and `Room` (`OnDelete(DeleteBehavior.Restrict)`); check constraints `CK_Reservations_Dates`, `CK_Reservations_NumberOfGuests`, `CK_Reservations_Status`. |
| `Payments` | `Id`, `ReservationId`, `Amount`, `Method` (`Cash`, `Card`), `PaidAt`, `RecordedByUserId`, `Notes` (max 300) | FKs to `Reservation` and recording staff `User` (`OnDelete(DeleteBehavior.Restrict)`); check constraints `CK_Payments_Amount`, `CK_Payments_Method`. |
| `DiningReservations` | `Id`, `ReservationCode` (`DIN-XXXXXX`), `VenueId`, `VenueName`, `GuestUserId` (nullable), `GuestName`, `ReservationDate`, `ReservationTime`, `PartySize`, `Status` (`Confirmed`, `Seated`, `Completed`, `Cancelled`), `Notes` (max 200), `CreatedAt` | Unique `ReservationCode`; optional FK to `User` (`OnDelete(DeleteBehavior.Restrict)`); check constraints `CK_DiningReservations_PartySize`, `CK_DiningReservations_Status`. |

### EF Core Migrations & Seeding
- **Migrations (`src/HotelManagement.Api/Data/Migrations/`):**
  1. `20261123144630_InitialCreate`
  2. `20261206202632_AddDiningReservations`
  3. `20261209034557_AddEmailVerificationAndOtps`
- **Startup Execution (`Program.cs` & `DbInitializer.cs`):**
  - Relational providers automatically run `await dbContext.Database.MigrateAsync()` on startup.
  - When `"Seed:Enabled": true`, `DbInitializer.SeedDataAsync` exits early if any `Users`, `RoomTypes`, or `Rooms` exist; otherwise it seeds **9 verified users** (1 Admin, 2 Receptionists, 6 Guests sharing demo password `Hotel#12345`), **5 room types** (4 active + 1 inactive *Presidential Suite*), **10 rooms** (`101`–`302`, with `302` in `Maintenance`), **11 room reservations**, **7 payments**, and **4 dining reservations**.

---

## 4. Core Business Rules & Security Details

### Authentication, Validation & Email OTP (`AuthService`, `OtpService`, `AccountHelpers`, `SmtpEmailSender`)
- **Input Validation (`AccountHelpers`):**
  - `FullName`: Regex requires 2–100 chars with at least 2 Unicode letters (letters, spaces, hyphens, apostrophes).
  - `Email`: Trimmed & lowercased, max 150 chars, strict full-domain regex (`user@domain.tld`), case-insensitive unique (`409 Conflict`).
  - `Phone` (optional): 7–20 chars (`0-9`, `+`, `-`, spaces) with at least 7 digits.
  - `Password`: 8–64 chars containing at least one letter and one digit.
- **Account Registration & Verification:**
  - `POST /api/auth/register` always creates `UserRole.Guest` with `IsActive = true`, `IsEmailVerified = false`, returns `201 Created` with `RequiresVerification = true` and an empty `Token`, and dispatches an `AccountVerification` OTP.
  - `POST /api/auth/login` verifies user existence and password hash first (`401 Unauthorized` on mismatch to avoid account enumeration), then checks `IsActive` (`403 Forbidden`) and `IsEmailVerified` (`403 Forbidden`).
  - `POST /api/auth/verify-email` validates the 6-digit OTP, marks `IsEmailVerified = true`, and issues a JWT.
  - `POST /api/auth/resend-verification-otp` returns a generic anti-enumeration `OtpDispatchResponse`, issuing a new OTP only for active unverified accounts.
- **OTP Storage & Verification (`OtpService`):**
  - Generates 6-digit codes via `RandomNumberGenerator.GetInt32(100000, 1000000)`.
  - Stores `SHA-256("{userId}:{purpose}:{code}:{salt}")` with a 16-byte random hex salt; verifies with `CryptographicOperations.FixedTimeEquals`.
  - **10-minute expiry** (`DefaultExpiryMinutes = 10`), **5 max attempts** (`DefaultMaxAttempts = 5`; reaching max attempts sets `ConsumedAt = now`).
  - Issuing a new OTP marks any prior unconsumed OTPs for that user & purpose as consumed.
- **SMTP Delivery & Dev Fallback (`SmtpEmailSender`):**
  - Sends multipart `text/plain` + styled HTML emails via `System.Net.Mail.SmtpClient` using `EmailSettings`.
  - When `Email:SmtpHost` is blank, non-Production logs the simulated email to the server console and Development returns `devOtpCode` in `AuthResponse` / `OtpDispatchResponse`; Production logs a warning and never returns `devOtpCode`.
- **Password Reset & Change Password:**
  - `POST /api/auth/forgot-password`: Anti-enumeration dispatch of `PasswordReset` OTP for active accounts.
  - `POST /api/auth/verify-reset-otp`: Verifies code without consuming (`consume: false`) so the multi-step UI can transition to the new-password form.
  - `POST /api/auth/reset-password`: Verifies and consumes the OTP (`consume: true`), updates `PasswordHash`, and sets `IsEmailVerified = true`.
  - `POST /api/auth/change-password` (`GuestUp`): Verifies `CurrentPassword`, validates `NewPassword`, rejects matching current password, and updates `PasswordHash`.

### Room Reservations, Availability & Payments
- **Stay Date & Capacity Rules (`BookingRules` & `AvailabilityService`):**
  - `CheckInDate >= Today`, `CheckOutDate > CheckInDate`, max stay **30 nights** (`MaxStayNights = 30`).
  - `1 <= NumberOfGuests <= RoomType.MaxGuests`; inactive `RoomTypes` are excluded from availability search and rejected on booking.
  - Overlap check `existingCheckIn < newCheckOut && existingCheckOut > newCheckIn` allows same-day turnover; only `Confirmed` and `CheckedIn` stays block rooms.
- **Room Assignment & Concurrency (`ReservationService`):**
  - Serializes room selection via `SemaphoreSlim BookingLock` and picks the lowest room number among `RoomStatus.Available` unblocked rooms.
  - Snapshots `NightlyRate` and `TotalPrice` at creation; supports `GuestUserId` override only for `StaffOnly` (`403` if a Guest tries to book for someone else); accepts optional `Notes` (max 300 chars).
- **Status Transitions:**
  - `Cancel`: `Confirmed` only. Guests can cancel only their own reservations when `Today <= CheckInDate`; staff can cancel any `Confirmed` reservation. Existing payments are preserved.
  - `CheckIn` (`StaffOnly`): `Confirmed` only, when `Today >= CheckInDate` and `Today < CheckOutDate`.
  - `CheckOut` (`StaffOnly`): `CheckedIn` only; early check-out and unpaid balance are allowed.
- **Payments (`PaymentService`):**
  - `StaffOnly`; rejects `Cancelled` reservations; requires `Amount > 0`, <= 2 decimal places, `Amount <= remaining balance`, and `Method` in `{ Cash, Card }`.

### Dining Reservations (`DiningReservationService`)
- Supported venues: `terrace` (*Al-Nile Terrace*), `rooftop` (*Lotus Rooftop Lounge*), `cafe` (*Corniche Artisan Café*).
- Creation requires `GuestUp`; validates `ReservationDate >= Today`, `ReservationTime` (max 10 chars), `PartySize` 1–12, `GuestName` 2–100 chars, and optional `Notes` (max 200 chars).
- Transitions: `Cancel` (`GuestUp`, owner or staff, from `Confirmed`), `Seat` (`StaffOnly`, from `Confirmed`), `Complete` (`StaffOnly`, from `Confirmed` or `Seated`).

### User, Room & RoomType Guards
- **User Management (`UserService` — `AdminOnly`, except `GET /api/users/guests` which is `StaffOnly`):**
  - `CreateStaffAsync`: Allows `Receptionist` or `Admin` only; enforces email uniqueness (`409`) and password policy.
  - `UpdateAsync`: Blocks self-deactivation, blocks removing own `Admin` role, and blocks switching between `Guest` and staff roles.
  - `DeleteAsync`: Blocks self-deletion (`400`), blocks deleting the last active `Admin` (`409`), blocks deletion if the user has any room reservations, dining reservations, or recorded payments (`409`, recommending deactivation instead), and deletes associated `EmailOtps` before removing the user.
- **Rooms (`RoomService`):** Unique `RoomNumber` (1–10 chars), `Floor` 0–50; blocks setting `Maintenance` while an active (`Confirmed`/`CheckedIn`) reservation ends after today (`409`); blocks deleting any room with reservation history (`409`).
- **Room Types (`RoomTypeService`):** Unique name (case-insensitive), `PricePerNight` in `(0, 100000]` (max 2 decimals), `MaxGuests` in `[1, 10]`; soft-deactivates via `DELETE /api/room-types/{id}`.

### Operations Dashboard (`DashboardService`)
- `GET /api/dashboard/summary` accepts `date` (default `Today`), `range` (`day`/`today`, `last7days`/`7days`, `month`/`thismonth`), and optional `from`/`to` overrides (`to >= from`).
- Supports historical inspection when `selectedDate < Today` (counts `CheckedOut` stays in arrivals, departures, occupancy, and in-house metrics for past dates).
- Returns `Today`, `SelectedDate`, `RangeStart`, `RangeEnd`, `ActiveRange`, room inventory counts (`TotalRooms`, `RoomsInMaintenance`, `RoomsAvailableTonight`, `RoomsOccupiedTonight`), front-desk counts (`ArrivalsToday`, `DeparturesToday`, `CurrentlyCheckedIn`, `UpcomingConfirmed`), revenue totals (`PaymentsCollectedToday`, `PeriodRevenue`, `MonthlyRevenue`), dining totals (`DiningReservationsSelectedDate`, `DiningReservationsInRange`), and `AvailableRoomsByType`.

---

## 5. API Endpoints Reference

| Group | Method & Route | Auth Policy | Description |
| --- | --- | --- | --- |
| **Auth** | `POST /api/auth/register` | Public | Register a `Guest` account (`IsEmailVerified = false`) & send verification OTP (`201`) |
| | `POST /api/auth/login` | Public | Authenticate active, verified user and return JWT + profile |
| | `GET /api/auth/me` | `GuestUp` | Return authenticated user profile |
| | `POST /api/auth/verify-email` | Public | Verify 6-digit registration OTP and return JWT + profile |
| | `POST /api/auth/resend-verification-otp` | Public | Re-issue registration verification OTP |
| | `POST /api/auth/change-password` | `GuestUp` | Change authenticated user's password |
| | `POST /api/auth/forgot-password` | Public | Request 6-digit password reset OTP |
| | `POST /api/auth/verify-reset-otp` | Public | Validate password reset OTP without consuming |
| | `POST /api/auth/reset-password` | Public | Consume reset OTP and set new password |
| **Availability** | `GET /api/availability` | Public | Search available room types & counts (`checkIn`, `checkOut`, `guests`) |
| **Room Types** | `GET /api/room-types` | Public | List active room types (`includeInactive=true` honored for `Admin` only) |
| | `GET /api/room-types/{id}` | Public | Get room type details (`Admin` required for inactive types) |
| | `POST /api/room-types` | `AdminOnly` | Create a room type |
| | `PUT /api/room-types/{id}` | `AdminOnly` | Update a room type |
| | `DELETE /api/room-types/{id}` | `AdminOnly` | Soft-deactivate a room type (`IsActive = false`) |
| **Rooms** | `GET /api/rooms` | `StaffOnly` | List rooms with optional `roomTypeId` and `status` filters |
| | `GET /api/rooms/{id}` | `StaffOnly` | Get room details |
| | `POST /api/rooms` | `AdminOnly` | Create a room |
| | `PUT /api/rooms/{id}` | `AdminOnly` | Update room number, floor, type, status, or notes |
| | `DELETE /api/rooms/{id}` | `AdminOnly` | Delete a room (blocked if reservation history exists) |
| **Reservations** | `POST /api/reservations` | `GuestUp` | Create room reservation (`HTL-...`; staff may supply `guestUserId`) |
| | `GET /api/reservations/my` | `GuestUp` | List current user's room reservations |
| | `GET /api/reservations` | `StaffOnly` | Filter all room reservations (`status`, `checkInFrom`, `checkInTo`, `search`) |
| | `GET /api/reservations/{id}` | `GuestUp` | Get reservation details (enforces owner or staff) |
| | `PUT /api/reservations/{id}/cancel` | `GuestUp` | Cancel a `Confirmed` reservation |
| | `PUT /api/reservations/{id}/check-in` | `StaffOnly` | Check in a `Confirmed` reservation |
| | `PUT /api/reservations/{id}/check-out` | `StaffOnly` | Check out a `CheckedIn` reservation |
| **Payments** | `GET /api/reservations/{reservationId}/payments` | `StaffOnly` | List payments, total paid, and remaining balance |
| | `POST /api/reservations/{reservationId}/payments` | `StaffOnly` | Record a `Cash` or `Card` payment (`201`) |
| **Dining** | `POST /api/dining-reservations` | `GuestUp` | Reserve a dining table (`terrace`, `rooftop`, `cafe`) with `DIN-...` code (`201`) |
| | `GET /api/dining-reservations/my` | `GuestUp` | List current user's dining reservations |
| | `GET /api/dining-reservations` | `StaffOnly` | Filter all dining reservations (`status`, `venueId`, `search`) |
| | `PUT /api/dining-reservations/{id}/cancel` | `GuestUp` | Cancel a `Confirmed` dining reservation (owner or staff) |
| | `PUT /api/dining-reservations/{id}/seat` | `StaffOnly` | Mark a `Confirmed` dining reservation as `Seated` |
| | `PUT /api/dining-reservations/{id}/complete` | `StaffOnly` | Mark a `Confirmed` or `Seated` dining reservation as `Completed` |
| **Dashboard** | `GET /api/dashboard/summary` | `StaffOnly` | Consolidated KPIs with `date`, `range`, `from`, `to` filtering |
| **Users** | `GET /api/users` | `AdminOnly` | List users filtered by `role` and `isActive` |
| | `GET /api/users/guests` | `StaffOnly` | List active `Guest` accounts for staff-assisted booking |
| | `POST /api/users` | `AdminOnly` | Create a `Receptionist` or `Admin` account (`201`) |
| | `PUT /api/users/{id}` | `AdminOnly` | Update user profile, role, or active status |
| | `DELETE /api/users/{id}` | `AdminOnly` | Safely delete user (`204`; enforces self/last-admin/FK guards) |

---

## 6. Frontend Architecture (`src/frontend/`)

Built with native ES Modules, Bootstrap 5.3 (local `assets/vendor/bootstrap/`), and `css/theme.css`:

- **Environment-Aware API Config (`js/shared/config.js`):** Targets `http://localhost:5255/api` when served on Live Server (`127.0.0.1:5500` or `localhost:5500`), and `${window.location.origin}/api` when hosted by ASP.NET Core locally or in production.
- **Centralized API Client (`js/shared/api.js`):** Attaches `Authorization: Bearer <token>`, normalizes error responses, and handles `401` session expiration redirects.
- **Bilingual EN/AR & RTL/LTR Engine (`js/shared/i18n.js` & `layout.js`):**
  - 500+ synchronized keys in `DICT.en` and `DICT.ar`.
  - Toggling `EN | عربي` updates `<html lang>` / `<html dir>`, swaps `bootstrap.min.css` <-> `bootstrap.rtl.min.css`, translates page titles, switches typography (`Playfair Display` + `Plus Jakarta Sans` for EN; `Cairo` + `Tajawal` for AR), and re-renders views via `onLangChange`.
  - Navbar user menu provides the shared **Change Password** modal across both guest and admin pages.
- **Custom Date Range Picker (`js/shared/date-picker.js`):** Shared across `index.html`, `rooms.html`, `room-details.html`, `booking.html`, and `admin/reservations.html` with dual-month desktop view, RTL navigation, and max-30-night validation.
- **Guest Portal:** `index.html` (hero search, room showcase, amenities/policies, dining menus & table booking), `rooms.html`, `room-details.html`, `booking.html`, `my-reservations.html` (room + dining reservations with notes & cancel), `register.html` (strict validation + OTP verification step), `login.html` (inline unverified-account OTP verification), and `forgot-password.html` (3-step OTP reset).
- **Admin & Front-Desk Portal (`admin/`):** `dashboard.html` (date/range filters, 4 KPI cards, selected-date arrivals/departures & dining quick actions, recent/range reservation tabs), `reservations.html` (room & dining tabs, staff booking modal, status actions, payment modal), `rooms.html`, `room-types.html`, and `users.html` (create staff, edit, deactivate, safe delete).

---

## 7. Automated Testing & CI

Test project: `tests/HotelManagement.Tests/HotelManagement.Tests.csproj` (xUnit 2.9.3, Moq 4.21, EF Core InMemory 10, `FakeClock` / `TestDb` helpers in `TestHelpers/`).

### Test Suite Breakdown (264 Total Tests)
- **Security (`Security/`):**
  - `AuthorizationAttributesTests` — Controller/action `[Authorize]` & `[AllowAnonymous]` policy verification
  - `JwtTokenServiceTests` — JWT claim & HMAC-SHA256 signature generation
- **Services (`Services/`):**
  - `Auth/AuthServiceTests`
  - `Availability/AvailabilityServiceTests`
  - `Dashboard/DashboardServiceTests`
  - `Dining/DiningReservationServiceTests`
  - `Email/SmtpEmailSenderTests`
  - `Payments/PaymentServiceTests`
  - `Reservations/`: `BookingRulesTests`, `ReservationCreateTests`, `ReservationQueryTests`, `ReservationCancelTests`, `ReservationCheckInOutTests`
  - `Rooms/RoomServiceTests`
  - `RoomTypes/RoomTypeServiceTests`
  - `Users/UserServiceTests`

**Verified Test Run:**
```bash
dotnet test -c Release --no-restore
# Passed! - Failed: 0, Passed: 264, Skipped: 0, Total: 264
```

**CI Pipeline (`.github/workflows/ci.yml`):** Runs `dotnet restore`, `dotnet build --no-restore`, and `dotnet test --no-build --verbosity normal` on pull requests targeting `develop` or `main`.

---

## 8. Configuration, Deployment & Future Enhancements

### Configuration & Secret Management
- Required secrets: `ConnectionStrings:DefaultConnection` and `Jwt:Key` (minimum 32 characters).
- Optional SMTP settings under `"Email"`: `SmtpHost`, `SmtpPort` (default `587`), `UseSsl` (default `true`), `Username`, `Password`, `FromAddress`, `FromName`.
- Use `dotnet user-secrets` for local development or `Section__Key` environment variables in production (`appsettings.Production.json` and `*.publishsettings` / `*.pubxml` are gitignored).

### Production Deployment (MonsterASP.NET — `https://nile-view-hotel.runasp.net`)
1. `dotnet publish src/HotelManagement.Api/HotelManagement.Api.csproj -c Release -o ./publish` automatically copies `src/frontend/**` into `wwwroot/`.
2. Production supplies `ConnectionStrings__DefaultConnection`, `Jwt__Key`, `Cors__AllowedOrigins__0`, `Seed__Enabled`, and `Email__*` SMTP configuration.
3. Startup executes `dbContext.Database.MigrateAsync()` and idempotent `DbInitializer.SeedAsync` (when `Seed:Enabled` is `true`).

### Future Enhancements
- Online payment gateway integration & refund/void flows for cancelled bookings.
- Rate limiting and per-email cooldowns on authentication and OTP dispatch endpoints.
- Database-level concurrency control (replacing single-instance `SemaphoreSlim`) for multi-instance hosting.
- Automated email confirmations, cancellations, and stay reminders via `IEmailSender`.
- Server-side pagination and sorting across reservations, dining, and user lists.
- Housekeeping room statuses and printable/PDF guest folios.
- Real SQL Server / LocalDB integration tests covering migrations and check constraints end to end.
