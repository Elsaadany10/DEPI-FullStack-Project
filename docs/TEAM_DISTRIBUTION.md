# Nile View Hotel Management System — Team Ownership Distribution & Defense Guide

**Project:** Nile View Hotel Management System ([https://nile-view-hotel.runasp.net](https://nile-view-hotel.runasp.net))  
**Team Size:** 6 Members (**P1**–**P6**)  
**Scope Baseline:** Full current repository (`212` tracked source, test, asset, diagram, CI, and documentation files; `264` passing xUnit tests).

---

## 1. Evolution from Initial Execution Plan to Delivered System

> **Note on Baseline Reference:** `Hotel_Management_Execution_Plan.pdf` is not committed in the repository; the initial plan baseline below reflects the early-phase execution artifacts preserved in [decisions.md](./decisions.md), [database-design.md](./db/database-design.md), and [api-contract.md](./api-contract.md).

| Dimension | Initial Execution Plan Baseline | Current Delivered Codebase | Primary Owners |
| --- | --- | --- | --- |
| **Database Schema** | 5 tables (`Users`, `RoomTypes`, `Rooms`, `Reservations`, `Payments`), single `InitialCreate` migration | **7 tables** (+ `DiningReservations`, `EmailOtps` + `Users.IsEmailVerified`), **3 EF Core migrations** | **P1** (Schema/Models/Migrations), **P2** (`DbInitializer`), **P3** (Dining domain) |
| **API Surface** | 27 REST endpoints across 8 controllers | **41 REST endpoints** across **9 controllers** (+ `DiningReservationsController`, 6 OTP/password endpoints, `GET /api/users/guests`, `DELETE /api/users/{id}`) | **P2** (Auth/Admin/Ops), **P3** (Availability/Room/Dining) |
| **Auth & Security** | Basic register/login/me + JWT RBAC (`GuestUp`, `StaffOnly`, `AdminOnly`) | Strict regex validation (`AccountHelpers`), **6-digit salted SHA-256 Email OTP** (`10m` expiry, `5` attempts), **SMTP delivery + dev fallback**, **Forgot/Verify/Reset/Change Password** | **P1** (JWT, RBAC, `OtpService`, `SmtpEmailSender`), **P2** (`AuthService`, `AuthController`) |
| **Operations Dashboard** | Today's basic counts | Date (`date`), preset (`day`, `last7days`, `month`), & custom `from`/`to` filtering, historical past-date occupancy, period/monthly revenue, dining counts, quick actions | **P2** (`DashboardService`), **P6** (`admin/dashboard.html/.js`) |
| **Frontend Experience** | English-only static Bootstrap 5 pages via Live Server | **Bilingual EN/AR + RTL/LTR** engine (`500+` keys in `i18n.js`), Bootstrap LTR/RTL swap, luxury custom date-range picker, dining menus & table booking, forgot/verify UI, safe user delete UI | **P4** (Shared JS, i18n, Account/Booking), **P5** (Design System, Public Discovery, Date Picker), **P6** (Admin Portal) |
| **Testing & Hosting** | Local API + Live Server (`5500`) | **264 passing xUnit tests** across 16 test files, GitHub Actions CI, single-source `../frontend` -> `wwwroot` publish bundling on **MonsterASP.NET** | **P1** (Hosting, CI, Security/Email tests), **P2** & **P3** (Service unit tests) |

---

## 2. Team Summary & Effort Balance

| Member | Role Title | Core Ownership Area | Tracked Files | Text Lines (approx.) | Unit Test Suites | Diagrams |
| --- | --- | --- | ---: | ---: | --- | --- |
| **P1** | **Team Leader, Architect, Security & Data Foundation** | Solution/CI/GitHub, `Program.cs`, `Common/`, `Security/`, `Models/`, `AppDbContext`, Configurations, 3 Migrations, `Extensions/`, `OtpService`, `SmtpEmailSender`, `TestHelpers/`, Security & Email tests | 84 | ~5,200+ | `AuthorizationAttributesTests`, `JwtTokenServiceTests`, `SmtpEmailSenderTests` | `system-architecture`, `erd` |
| **P2** | **Backend Engineer — Accounts, Inventory, Payments, Dashboard & Seeding** | 6 Controllers (`Auth`, `Users`, `RoomTypes`, `Rooms`, `Payments`, `Dashboard`), their DTOs & Services, `AccountHelpers`, `DbInitializer` | 43 | ~5,196 | `AuthServiceTests`, `UserServiceTests`, `RoomTypeServiceTests`, `RoomServiceTests`, `PaymentServiceTests`, `DashboardServiceTests` | `sequence-auth-otp` |
| **P3** | **Backend Engineer — Booking Engine, Dining & API Contract** | 3 Controllers (`Availability`, `Reservations`, `DiningReservations`), their DTOs & Services, `BookingRules`, `api-contract.md`, `.http` tests | 28 | ~3,682 | `AvailabilityServiceTests`, `BookingRulesTests`, `ReservationCreateTests`, `ReservationQueryTests`, `ReservationCancelTests`, `ReservationCheckInOutTests`, `DiningReservationServiceTests` | `sequence-room-booking`, `class-diagram` |
| **P4** | **Frontend Core & Guest Account/Booking Engineer** | Shared JS platform (`api.js`, `auth.js`, `config.js`, `i18n.js`, `layout.js`, `ui.js`), Guest auth/OTP/password/booking/my-reservations pages, `shared-js-api.md` | 17 | ~3,892 | Frontend manual/E2E verification of Auth, OTP & Booking flows | — |
| **P5** | **UI/UX, Public Discovery & Accessibility Engineer** | `theme.css`, `styleguide.html`, Bootstrap vendor & image assets, `index`, `rooms`, `room-details`, `date-picker.js`, design tokens & accessibility checklist | 27 | ~3,120 | Accessibility & RTL/LTR visual verification | `use-case` |
| **P6** | **Admin Portal, Documentation & QA/Demo Lead** | Complete `admin/` portal (`dashboard`, `reservations`, `rooms`, `room-types`, `users` HTML + JS), `README.md`, `PROJECT_DOCUMENTATION.md`, `PRESENTATION_OUTLINE.md`, Postman/QA deliverables | 13 (+ 5 deliverable dirs) | ~4,052 | Live production walkthrough, Postman & QA artifacts | — |
| **Total** | **6 Members** | **100% Repository Coverage (Zero Overlap)** | **212** | **~25,100+** | **16 Test Files (264 Tests)** | **6 `.mmd` + 6 `.png`** |

---

## 3. Complete File & Folder Ownership Matrix

Every tracked file and directory in the repository is assigned to a single primary owner (`P1`–`P6`). Gitignored artifacts (`bin/`, `obj/`, `.vs/`, `.git/`, `publish/`, `publish-profiles/`, `PublishProfiles/`, `appsettings.Production.json`, `*.user`, `*.pubxml*`, `*.publishsettings`) are excluded from source control.

### P1 — Team Leader, System Architect, Security & Data Foundation (84 files)

| Category | Exact Paths |
| --- | --- |
| **Solution, Root & CI/GitHub** | `.editorconfig`, `.gitignore`, `HotelManagement.slnx`, `tree.txt`, `.github/pull_request_template.md`, `.github/workflows/ci.yml`, `.github/ISSUE_TEMPLATE/bug.md`, `.github/ISSUE_TEMPLATE/contract-change.md`, `.github/ISSUE_TEMPLATE/schema-change.md`, `.github/ISSUE_TEMPLATE/theme-request.md` |
| **API Host, Build & Config** | `src/HotelManagement.Api/HotelManagement.Api.csproj`, `src/HotelManagement.Api/Program.cs`, `src/HotelManagement.Api/appsettings.json`, `src/HotelManagement.Api/appsettings.Development.json`, `src/HotelManagement.Api/appsettings.Example.json`, `src/HotelManagement.Api/Properties/launchSettings.json` |
| **Common Pipeline & Exceptions** | `src/HotelManagement.Api/Common/IClock.cs`, `src/HotelManagement.Api/Common/SystemClock.cs`, `src/HotelManagement.Api/Common/Middleware/ExceptionMiddleware.cs`, `src/HotelManagement.Api/Common/Exceptions/ConflictException.cs`, `src/HotelManagement.Api/Common/Exceptions/ForbiddenException.cs`, `src/HotelManagement.Api/Common/Exceptions/NotFoundException.cs`, `src/HotelManagement.Api/Common/Exceptions/UnauthorizedException.cs`, `src/HotelManagement.Api/Common/Exceptions/ValidationException.cs`, `src/HotelManagement.Api/Dtos/Common/ErrorResponse.cs` |
| **Security & JWT / RBAC** | `src/HotelManagement.Api/Security/AuthorizationPolicies.cs`, `src/HotelManagement.Api/Security/ClaimsPrincipalExtensions.cs`, `src/HotelManagement.Api/Security/CurrentUser.cs`, `src/HotelManagement.Api/Security/JwtSettings.cs`, `src/HotelManagement.Api/Security/JwtTokenService.cs`, `src/HotelManagement.Api/Security/Policies.cs`, `src/HotelManagement.Api/Security/Roles.cs` |
| **DI Extensions** | `src/HotelManagement.Api/Extensions/AccountServiceRegistration.cs`, `src/HotelManagement.Api/Extensions/BookingServiceRegistration.cs` |
| **Domain Models & Enums** | `src/HotelManagement.Api/Models/User.cs`, `EmailOtp.cs`, `RoomType.cs`, `Room.cs`, `Reservation.cs`, `Payment.cs`, `DiningReservation.cs`, `src/HotelManagement.Api/Models/Enums/UserRole.cs`, `OtpPurpose.cs`, `RoomStatus.cs`, `ReservationStatus.cs`, `PaymentMethod.cs`, `DiningReservationStatus.cs` |
| **EF Core Context, Configs & Migrations** | `src/HotelManagement.Api/Data/AppDbContext.cs`, `AppDbContextFactory.cs`, `src/HotelManagement.Api/Data/Configurations/UserConfiguration.cs`, `EmailOtpConfiguration.cs`, `RoomTypeConfiguration.cs`, `RoomConfiguration.cs`, `ReservationConfiguration.cs`, `PaymentConfiguration.cs`, `DiningReservationConfiguration.cs`, `src/HotelManagement.Api/Data/Migrations/20261123144630_InitialCreate.cs`, `20261123144630_InitialCreate.Designer.cs`, `20261206202632_AddDiningReservations.cs`, `20261206202632_AddDiningReservations.Designer.cs`, `20261209034557_AddEmailVerificationAndOtps.cs`, `20261209034557_AddEmailVerificationAndOtps.Designer.cs`, `AppDbContextModelSnapshot.cs` |
| **OTP & SMTP Email Core** | `src/HotelManagement.Api/Services/Auth/IOtpService.cs`, `src/HotelManagement.Api/Services/Auth/OtpService.cs`, `src/HotelManagement.Api/Services/Email/EmailSettings.cs`, `src/HotelManagement.Api/Services/Email/IEmailSender.cs`, `src/HotelManagement.Api/Services/Email/SmtpEmailSender.cs` |
| **Test Infrastructure & Security/Email Tests** | `tests/HotelManagement.Tests/HotelManagement.Tests.csproj`, `tests/HotelManagement.Tests/TestHelpers/FakeClock.cs`, `TestData.cs`, `TestDb.cs`, `tests/HotelManagement.Tests/Security/AuthorizationAttributesTests.cs`, `JwtTokenServiceTests.cs`, `tests/HotelManagement.Tests/Services/Email/SmtpEmailSenderTests.cs` |
| **Architecture & Governance Docs** | `docs/decisions.md`, `docs/db/database-design.md`, `docs/db/schema.sql`, `docs/testing/security-checklist.md`, `docs/TEAM_DISTRIBUTION.md`, `docs/diagrams/system-architecture.mmd`, `docs/diagrams/system-architecture.png`, `docs/diagrams/erd.mmd`, `docs/diagrams/erd.png` |

### P2 — Backend Engineer: Auth, Users, Inventory, Payments, Dashboard & Seeding (43 files)

| Category | Exact Paths |
| --- | --- |
| **Controllers (6)** | `src/HotelManagement.Api/Controllers/AuthController.cs`, `UsersController.cs`, `RoomTypesController.cs`, `RoomsController.cs`, `PaymentsController.cs`, `DashboardController.cs` |
| **DTOs (15)** | `src/HotelManagement.Api/Dtos/Auth/` (`AuthResponse.cs`, `LoginRequest.cs`, `OtpAndPasswordDtos.cs`, `RegisterRequest.cs`), `Dtos/Users/` (`CreateStaffRequest.cs`, `UpdateUserRequest.cs`, `UserDto.cs`), `Dtos/RoomTypes/` (`RoomTypeDto.cs`, `RoomTypeRequest.cs`), `Dtos/Rooms/` (`RoomDto.cs`, `RoomRequest.cs`), `Dtos/Payments/` (`CreatePaymentRequest.cs`, `PaymentDto.cs`, `PaymentListDto.cs`), `Dtos/Dashboard/DashboardSummaryDto.cs` |
| **Services (13)** | `src/HotelManagement.Api/Services/Auth/` (`AccountHelpers.cs`, `AuthService.cs`, `IAuthService.cs`), `Services/Users/` (`IUserService.cs`, `UserService.cs`), `Services/RoomTypes/` (`IRoomTypeService.cs`, `RoomTypeService.cs`), `Services/Rooms/` (`IRoomService.cs`, `RoomService.cs`), `Services/Payments/` (`IPaymentService.cs`, `PaymentService.cs`), `Services/Dashboard/` (`IDashboardService.cs`, `DashboardService.cs`) |
| **Database Seeding** | `src/HotelManagement.Api/Data/DbInitializer.cs` (and `src/HotelManagement.Api/Data/Seed/`) |
| **Unit Tests (6 suites)** | `tests/HotelManagement.Tests/Services/Auth/AuthServiceTests.cs`, `Services/Users/UserServiceTests.cs`, `Services/RoomTypes/RoomTypeServiceTests.cs`, `Services/Rooms/RoomServiceTests.cs`, `Services/Payments/PaymentServiceTests.cs`, `Services/Dashboard/DashboardServiceTests.cs` |
| **Diagram (2)** | `docs/diagrams/sequence-auth-otp.mmd`, `docs/diagrams/sequence-auth-otp.png` |

### P3 — Backend Engineer: Availability, Room & Dining Reservations & API Contract (28 files)

| Category | Exact Paths |
| --- | --- |
| **Controllers (3)** | `src/HotelManagement.Api/Controllers/AvailabilityController.cs`, `ReservationsController.cs`, `DiningReservationsController.cs` |
| **DTOs (5)** | `src/HotelManagement.Api/Dtos/Availability/AvailabilityDtos.cs`, `src/HotelManagement.Api/Dtos/Reservations/` (`CreateReservationRequest.cs`, `ReservationDto.cs`, `ReservationFilter.cs`), `src/HotelManagement.Api/Dtos/Dining/DiningDtos.cs` |
| **Services (7)** | `src/HotelManagement.Api/Services/Availability/` (`IAvailabilityService.cs`, `AvailabilityService.cs`), `src/HotelManagement.Api/Services/Reservations/` (`BookingRules.cs`, `IReservationService.cs`, `ReservationService.cs`), `src/HotelManagement.Api/Services/Dining/` (`IDiningReservationService.cs`, `DiningReservationService.cs`) |
| **Unit Tests (7 suites)** | `tests/HotelManagement.Tests/Services/Availability/AvailabilityServiceTests.cs`, `Services/Reservations/` (`BookingRulesTests.cs`, `ReservationCreateTests.cs`, `ReservationQueryTests.cs`, `ReservationCancelTests.cs`, `ReservationCheckInOutTests.cs`), `Services/Dining/DiningReservationServiceTests.cs` |
| **Contract, HTTP & Diagrams (6)** | `src/HotelManagement.Api/HotelManagement.Api.http`, `docs/api-contract.md`, `docs/diagrams/sequence-room-booking.mmd`, `docs/diagrams/sequence-room-booking.png`, `docs/diagrams/class-diagram.mmd`, `docs/diagrams/class-diagram.png` |

### P4 — Frontend Core Engineer: Shared JS Platform, EN/AR i18n & Guest Account/Booking Flows (17 files)

| Category | Exact Paths |
| --- | --- |
| **Shared JS Platform (6)** | `src/frontend/js/shared/api.js`, `src/frontend/js/shared/auth.js`, `src/frontend/js/shared/config.js`, `src/frontend/js/shared/i18n.js`, `src/frontend/js/shared/layout.js`, `src/frontend/js/shared/ui.js` |
| **Guest Account & Auth Pages (6)** | `src/frontend/register.html`, `src/frontend/js/pages/register.js`, `src/frontend/login.html`, `src/frontend/js/pages/login.js`, `src/frontend/forgot-password.html`, `src/frontend/js/pages/forgot-password.js` |
| **Guest Booking & Reservations Pages (4)** | `src/frontend/booking.html`, `src/frontend/js/pages/booking.js`, `src/frontend/my-reservations.html`, `src/frontend/js/pages/my-reservations.js` |
| **Frontend Contract Doc (1)** | `docs/frontend/shared-js-api.md` |

### P5 — UI/UX & Public Hospitality Frontend Engineer: Design System, Discovery Pages & Date Picker (27 files)

| Category | Exact Paths |
| --- | --- |
| **Styles, Styleguide & Vendor (6)** | `src/frontend/css/theme.css`, `src/frontend/styleguide.html`, `src/frontend/assets/vendor/bootstrap/` (`bootstrap.bundle.min.js`, `bootstrap.min.css`, `bootstrap.rtl.min.css`, `VERSION.txt`) |
| **Media Assets (8)** | `src/frontend/assets/img/rooms/` (`single.jpg`, `double.jpg`, `family.jpg`, `deluxe.jpg`, `presidential.jpg`), `src/frontend/assets/img/dining/` (`terrace.jpg`, `rooftop.jpg`, `cafe.jpg`) |
| **Public Discovery & Date Picker (7)** | `src/frontend/index.html`, `src/frontend/js/pages/index.js`, `src/frontend/rooms.html`, `src/frontend/js/pages/rooms.js`, `src/frontend/room-details.html`, `src/frontend/js/pages/room-details.js`, `src/frontend/js/shared/date-picker.js` |
| **Design, Accessibility & Use Case (6)** | `docs/design/tokens.md`, `docs/design/credits.md`, `docs/design/figma-link.md`, `docs/testing/accessibility-check.md`, `docs/diagrams/use-case.mmd`, `docs/diagrams/use-case.png` |

### P6 — Staff/Admin Operations Portal, Technical Docs & QA/Demo Lead (13 files + 5 deliverable folders)

| Category | Exact Paths |
| --- | --- |
| **Admin Portal HTML (5)** | `src/frontend/admin/dashboard.html`, `src/frontend/admin/reservations.html`, `src/frontend/admin/rooms.html`, `src/frontend/admin/room-types.html`, `src/frontend/admin/users.html` |
| **Admin Portal JS (5)** | `src/frontend/js/pages/admin/dashboard.js`, `src/frontend/js/pages/admin/reservations.js`, `src/frontend/js/pages/admin/rooms.js`, `src/frontend/js/pages/admin/room-types.js`, `src/frontend/js/pages/admin/users.js` |
| **Core Docs & Presentation (3)** | `README.md`, `docs/PROJECT_DOCUMENTATION.md`, `docs/PRESENTATION_OUTLINE.md` |
| **QA & Deliverable Folders (5)** | `docs/postman/`, `docs/presentation/`, `docs/process/`, `docs/requirements/`, `docs/screenshots/` |

---

## 4. Capstone Defense Walkthrough (P1–P6)

Each member below has a structured 4-part walkthrough: **(1) What Your Part Does**, **(2) Step-by-Step Code Flow Through Your Files**, **(3) Key Technical Points to Highlight**, and **(4) Likely Panel Questions**.

---

### P1 — Team Leader, System Architect, Security & Data Foundation

#### 1. What Your Part Does
Builds the entire architectural, security, database, email-OTP infrastructure, and CI backbone of the platform. P1 ensures the application boots safely with validated secrets, serves both the API and static frontend without duplicating `wwwroot/`, enforces JWT/RBAC policies across all endpoints, models all 7 SQL Server tables and 3 EF Core migrations, and verifies cryptographic Email OTP delivery and security attributes automatically.

#### 2. Step-by-Step Code Flow Through Your Files
1. **Application Boot & Hosting (`Program.cs` & `HotelManagement.Api.csproj`):**
   - Binds `JwtSettings` and `EmailSettings` from configuration and fails fast if `Jwt:Key` is missing/`< 32` characters or `ConnectionStrings:DefaultConnection` is empty.
   - Registers `IClock` (`SystemClock`), `ITokenService` (`JwtTokenService`), `AddAccountServices()`, and `AddBookingServices()`.
   - Configures unified `400` validation (`InvalidModelStateResponseFactory`) and `401`/`403` JWT events returning `ErrorResponse`, plus `ExceptionMiddleware` mapping domain exceptions (`400`, `401`, `403`, `404`, `409`, `500`).
   - Serves `../frontend` via `PhysicalFileProvider` locally; during `dotnet publish`, `HotelManagement.Api.csproj` copies `..\frontend\**` into `wwwroot/` (`LinkBase="wwwroot"`). On startup, runs `dbContext.Database.MigrateAsync()` for relational DBs.
2. **JWT & RBAC Authorization (`Security/`):**
   - `JwtTokenService.CreateToken(User)` signs HMAC-SHA256 tokens containing `sub`, `NameIdentifier`, `email`, `Role`, and `role` claims.
   - `AuthorizationPolicies.Configure` registers `GuestUp` (`Guest`, `Receptionist`, `Admin`), `StaffOnly` (`Receptionist`, `Admin`), and `AdminOnly` (`Admin`).
   - Controllers extract the caller identity via `ClaimsPrincipalExtensions.ToCurrentUser()` into `CurrentUser`.
3. **Database Schema & Migrations (`Models/`, `Data/AppDbContext.cs`, `Data/Configurations/`, `Data/Migrations/`):**
   - Defines all 7 entities (`User`, `EmailOtp`, `RoomType`, `Room`, `Reservation`, `Payment`, `DiningReservation`) and 6 string-converted enums with SQL `CHECK` constraints (`CK_*`) and unique indexes (`UX_*`).
   - Applies `DeleteBehavior.Restrict` on `Reservations`, `Payments`, and `DiningReservations` to protect audit trails, and `DeleteBehavior.Cascade` on `EmailOtps`.
   - Tracks schema evolution cleanly across `InitialCreate` -> `AddDiningReservations` -> `AddEmailVerificationAndOtps`.
4. **Cryptographic OTP & SMTP Pipeline (`OtpService.cs` & `Services/Email/SmtpEmailSender.cs`):**
   - `OtpService.IssueAndSendAsync` invalidates prior unconsumed OTPs for the same user & purpose, generates a 6-digit code via `RandomNumberGenerator.GetInt32(100000, 1000000)`, hashes `"{userId}:{purpose}:{code}:{salt}"` with SHA-256 and a 16-byte random hex salt, sets 10-minute expiry (`MaxAttempts = 5`), and calls `IEmailSender.SendAsync`.
   - `SmtpEmailSender.SendAsync` sends multipart `text/plain` + styled HTML via `SmtpClient` when `Email:SmtpHost` is set; otherwise non-Production logs the simulated email and Development returns `devOtpCode`.
   - `OtpService.VerifyAsync` compares hashes in constant time via `CryptographicOperations.FixedTimeEquals` and locks/consumes the OTP after 5 failed attempts.
5. **Security, Email & CI Verification (`tests/HotelManagement.Tests/`, `.github/workflows/ci.yml`):**
   - `TestDb`, `FakeClock`, and `TestData` enable deterministic in-memory unit testing across all services; `AuthorizationAttributesTests`, `JwtTokenServiceTests`, and `SmtpEmailSenderTests` verify security policies, token claims, and email MIME construction on every PR in GitHub Actions.

#### 3. Key Technical Points to Highlight
- **Zero-duplication single-source frontend:** No `wwwroot/` folder is tracked in Git, yet both local dev and MonsterASP.NET production serve the exact same `src/frontend/` assets.
- **Defense-in-depth OTP & Auth:** Salted SHA-256 OTP hashes + constant-time comparison + `Jwt:Key` fail-fast check + reflection-based `AuthorizationAttributesTests` guaranteeing no controller action is accidentally left unannotated.
- **Clean merge isolation:** Splitting DI into `AccountServiceRegistration` and `BookingServiceRegistration` and separating `Data/Configurations/` per entity kept 6 developers shipping in parallel without conflicts.

#### 4. Likely Panel Questions
1. *Why use `IClock` instead of `DateTime.UtcNow`?* Enables deterministic testing via `FakeClock` in `TestHelpers` for OTP expiry, check-in date boundaries, and dashboard historical date queries.
2. *How do you protect secrets in Git while deploying to MonsterASP.NET?* `appsettings.json` holds empty placeholders, local dev uses `dotnet user-secrets` (`UserSecretsId`), and `appsettings.Production.json` / `*.publishsettings` / `*.pubxml*` are gitignored.
3. *How does `AuthorizationAttributesTests` prevent accidental open endpoints?* Reflection scans every public controller action in `HotelManagement.Api` and asserts an explicit `[Authorize(Policy = ...)]` or `[AllowAnonymous]`.

---

### P2 — Backend Engineer (Auth, User Management, Room Inventory, Payments, Dashboard & Seeding)

#### 1. What Your Part Does
Implements all account lifecycle, staff/guest governance, room and category administration, payment ledger recording, operational KPI reporting, and idempotent database seeding across 6 REST controllers (`Auth`, `Users`, `RoomTypes`, `Rooms`, `Payments`, `Dashboard`) and 6 xUnit test suites.

#### 2. Step-by-Step Code Flow Through Your Files
1. **Registration, Login, OTP & Password Flows (`AuthController.cs` -> `AuthService.cs` -> `AccountHelpers.cs`):**
   - `POST /api/auth/register`: Validates `FullName`, strict full-domain `Email`, optional `Phone`, and 8–64 char alphanumeric `Password` via `AccountHelpers`; enforces case-insensitive email uniqueness (`409`); creates `User` (`Role = Guest`, `IsActive = true`, `IsEmailVerified = false`) hashed with `IPasswordHasher<User>`; calls `IOtpService.IssueAndSendAsync`; returns `201` with `RequiresVerification = true` and empty `Token`.
   - `POST /api/auth/login`: Checks user existence and password hash first (`401` on mismatch to block enumeration), then enforces `IsActive` (`403`) and `IsEmailVerified` (`403`) before issuing a JWT.
   - `POST /api/auth/verify-email` & `resend-verification-otp`: Verifies the 6-digit OTP (`consume: true`), flips `IsEmailVerified = true`, and returns a JWT.
   - `POST /api/auth/forgot-password` -> `verify-reset-otp` (`consume: false`) -> `reset-password` (`consume: true`) + authenticated `change-password` (`GuestUp`): Handles self-service password recovery and updates while keeping `ForgotPasswordAsync` anti-enumeration safe.
2. **Admin User Governance & Safe Deletion (`UsersController.cs` -> `UserService.cs`):**
   - `GET /api/users` (`AdminOnly`) filters by `role` and `isActive`; `GET /api/users/guests` (`StaffOnly`) supplies active guests for staff-assisted bookings.
   - `CreateStaffAsync` creates `Receptionist`/`Admin` accounts (`409` on duplicate email). `UpdateAsync` blocks self-deactivation, blocks removing one's own `Admin` role, and forbids `Guest` <-> staff role conversion.
   - `DeleteAsync` enforces: no self-deletion (`400`), cannot delete last active `Admin` (`409`), and cannot delete users linked to `Reservations`, `DiningReservations`, or `Payments` (`409`, recommending deactivation instead), while removing `EmailOtps` for eligible deletions.
3. **Room Types, Rooms & Payments (`RoomTypesController`, `RoomsController`, `PaymentsController`):**
   - `RoomTypeService` validates unique names, prices `(0, 100000]` (max 2 decimals), `MaxGuests` `[1, 10]`, hides inactive types from non-admins, and soft-deactivates via `DELETE /api/room-types/{id}`.
   - `RoomService` validates unique `RoomNumber` and `Floor` `0–50`, blocks setting `Maintenance` if an active (`Confirmed`/`CheckedIn`) reservation ends after today (`409`), and blocks deletion if any reservation history exists (`409`).
   - `PaymentService.AddAsync` (`StaffOnly`) rejects `Cancelled` reservations, validates `Method` (`Cash`/`Card`), enforces `Amount > 0` with <= 2 decimals, and blocks overpayment (`Amount <= TotalPrice - TotalPaid`).
4. **Operations Dashboard & Seeding (`DashboardController.cs` -> `DashboardService.cs` & `DbInitializer.cs`):**
   - `GetSummaryAsync(date, range, from, to)` resolves `day`/`last7days`/`month` presets and custom `from`/`to` overrides, calculates room inventory breakdown by active `RoomType`, arrivals/departures/in-house/upcoming counts, date/period/monthly revenue, and dining counts—including historical `CheckedOut` stays when `selectedDate < today`.
   - `DbInitializer.SeedDataAsync` idempotently seeds 9 verified users (password `Hotel#12345`), 5 room types, 10 rooms, 11 reservations, 7 payments, and 4 dining reservations.

#### 3. Key Technical Points to Highlight
- **Anti-enumeration & audit safety:** Login never reveals whether an unknown email exists, `ForgotPassword`/`ResendVerificationOtp` return generic messages, and `UserService.DeleteAsync` + `RoomTypeService.DeactivateAsync` preserve financial & reservation integrity.
- **Time-aware Dashboard KPIs:** Supports both live operational day views and historical date/range auditing in a single consolidated DTO (`DashboardSummaryDto`).

#### 4. Likely Panel Questions
1. *Why not hard-delete room types or users with reservations?* Hard-deleting would break historical `Reservations` and `Payments` audit trails (`DeleteBehavior.Restrict`); soft deactivation (`IsActive = false`) preserves historical reporting while blocking new bookings/logins.
2. *How does the Dashboard handle viewing a past date?* In `DashboardService.GetSummaryAsync`, when `selectedDate < today`, `isPastDate` includes `CheckedOut` reservations so historical occupancy, arrivals, departures, and in-house counts remain accurate.

---

### P3 — Backend Engineer (Availability, Room & Dining Reservations & API Contract)

#### 1. What Your Part Does
Owns the core hospitality booking engines, domain pricing/overlap rules, REST API contract (`docs/api-contract.md`), and the largest share of business-logic unit tests (7 test suites covering availability, booking rules, room reservation lifecycle, and dining table bookings).

#### 2. Step-by-Step Code Flow Through Your Files
1. **Domain Rules & Public Availability (`BookingRules.cs` & `AvailabilityController.cs` -> `AvailabilityService.cs`):**
   - `GET /api/availability?checkIn=&checkOut=&guests=` validates `guests >= 1` and invokes `BookingRules.ValidateStayDates` (`CheckInDate >= Today`, `CheckOutDate > CheckInDate`, `MaxStayNights = 30`).
   - Queries active `RoomTypes` where `MaxGuests >= guests`, collects their `Available` rooms, filters out rooms blocked by overlapping `Confirmed` or `CheckedIn` reservations via `BookingRules.Overlaps` (`existingCheckIn < newCheckOut && existingCheckOut > newCheckIn`), and computes `AvailableRooms` + `TotalPrice` (`nights * PricePerNight`).
2. **Concurrency-Safe Room Reservation Lifecycle (`ReservationsController.cs` -> `ReservationService.cs`):**
   - `POST /api/reservations` (`GuestUp`) validates dates and guest authorization (`GuestUserId` override allowed only for `StaffOnly`, returning `403` if a Guest targets another user).
   - Acquires `BookingLock.WaitAsync()` (`SemaphoreSlim(1, 1)`), loads active `RoomType` (`400` if inactive or `NumberOfGuests > MaxGuests`), finds `Available` rooms not overlapping `Confirmed`/`CheckedIn` bookings, selects the lowest `RoomNumber` (`409 Conflict` if sold out), generates a unique `HTL-XXXXXX` code, snapshots `NightlyRate` and `TotalPrice`, saves `Status = Confirmed` with optional `Notes` (up to 300 chars), and releases `BookingLock` in `finally`.
   - Enforces lifecycle transitions: `CancelAsync` (`Confirmed` only; Guests limited to own bookings when `Today <= CheckInDate`; Staff unrestricted; preserves recorded payments), `CheckInAsync` (`StaffOnly`, `Confirmed` -> `CheckedIn` when `Today >= CheckInDate && Today < CheckOutDate`), and `CheckOutAsync` (`StaffOnly`, `CheckedIn` -> `CheckedOut`, allowing early check-out and unpaid balance).
3. **Dining Reservations (`DiningReservationsController.cs` -> `DiningReservationService.cs`):**
   - `POST /api/dining-reservations` (`GuestUp`) validates venue (`terrace`, `rooftop`, `cafe`), `ReservationDate >= Today`, `ReservationTime`, `PartySize` (`1`–`12`), `GuestName` (`2`–`100` chars), and optional `Notes` (max `200` chars), generating a unique `DIN-XXXXXX` code.
   - `GetMyAsync` (`GuestUp`), `ListAllAsync` (`StaffOnly` with `status`/`venueId`/`search`), `CancelAsync` (`GuestUp` owner or staff), `SeatAsync` (`StaffOnly`: `Confirmed` -> `Seated`), and `CompleteAsync` (`StaffOnly`: `Confirmed`/`Seated` -> `Completed`).

#### 3. Key Technical Points to Highlight
- **Same-day turnover & double-booking protection:** Strict inequality in `BookingRules.Overlaps` allows check-in on another guest's check-out day while `BookingLock` prevents concurrent race conditions on the last available room.
- **Immutable pricing snapshot:** Copying `NightlyRate` and `TotalPrice` onto `Reservation` insulates existing bookings from future Admin rate edits.
- **Pure unit-testable domain rules:** Separating `BookingRules` from EF Core lets edge cases (30-night limit, leap/month boundaries, turnover) run instantaneously in `BookingRulesTests`.

#### 4. Likely Panel Questions
1. *What happens if two guests book the last Deluxe Suite at the exact same time?* `BookingLock.WaitAsync()` (`SemaphoreSlim(1, 1)`) serializes room selection in a single API instance so the second request sees the new reservation and returns `409 Conflict` instead of double-booking. (For multi-instance scaling, this is listed under Future Enhancements to upgrade to DB-level locking.)
2. *Why store `NightlyRate` and `TotalPrice` on `Reservation` instead of reading `RoomType.PricePerNight`?* Price snapshots prevent future room-rate changes by an Admin from retroactively altering confirmed guest bills or remaining payment balances.

---

### P4 — Frontend Core Engineer (Shared JS Platform, EN/AR i18n & Guest Account/Booking)

#### 1. What Your Part Does
Provides the shared Vanilla ES Module client runtime used by every page in `src/frontend/`, the zero-reload bilingual English/Arabic (`RTL`/`LTR`) localization engine, and all authenticated guest account & transactional booking pages (`register`, `login`, `forgot-password`, `booking`, `my-reservations`).

#### 2. Step-by-Step Code Flow Through Your Files
1. **Shared API, Auth & Layout Runtime (`js/shared/config.js`, `api.js`, `auth.js`, `i18n.js`, `layout.js`, `ui.js`):**
   - `config.js` resolves `API_BASE_URL` automatically (`http://localhost:5255/api` on Live Server port `5500`, or `${window.location.origin}/api` when hosted by ASP.NET Core locally/in production).
   - `api.js` (`request()`) attaches `Authorization: Bearer <token>`, parses unified `ErrorResponse` payloads into `ApiError`, and clears stale sessions + redirects to `login.html?returnUrl=...` on `401`.
   - `auth.js` manages `localStorage` (`hm_token`, `hm_user`) and enforces `requireLogin()` / `requireRole(...roles)` (rendering an accessible `403` panel if unauthorized).
   - `i18n.js` holds `500+` synchronized `DICT.en` / `DICT.ar` keys; `toggleLang()` + `applyDocumentLang()` swaps `bootstrap.min.css` <-> `bootstrap.rtl.min.css`, sets `<html lang/dir>`, localizes room types/venues/dates/currency, and notifies `onLangChange` subscribers.
   - `layout.js` (`render()`) builds role-aware navigation, language toggle, footer, and the shared **Change Password** modal (`POST /api/auth/change-password`); `ui.js` handles `escapeHtml()`, `showFieldErrors()`, `confirm()`, and `toast()`.
2. **Guest Registration, OTP Verification & Password Recovery (`register.js`, `login.js`, `forgot-password.js`):**
   - `register.js` validates inputs with regexes matching `AccountHelpers`, submits `POST /api/auth/register`, clears any session, switches to the 6-digit OTP verification form (syncing `?verifyEmail=` in URL and displaying `devOtpCode` in dev fallback mode), and submits `POST /api/auth/verify-email` to save the JWT and redirect.
   - `login.js` submits `POST /api/auth/login`; if the API returns `403` for an unverified email, it automatically opens an inline verification & resend OTP panel (`POST /api/auth/resend-verification-otp`).
   - `forgot-password.js` orchestrates the 3-step recovery UI (`auth/forgot-password` -> `auth/verify-reset-otp` -> `auth/reset-password`) with client confirmation matching before redirecting to `login.html`.
3. **Room Booking & My Reservations (`booking.js` & `my-reservations.js`):**
   - `booking.js` enforces `auth.requireLogin()`, loads `room-types/{id}`, wires the date picker and live night/price summary + optional 300-char notes, submits `POST /api/reservations`, and renders the `HTL-...` confirmation card.
   - `my-reservations.js` fetches `reservations/my` and `dining-reservations/my` in parallel, displays status badges, notes, and total/paid/balance columns, and triggers `PUT /api/reservations/{id}/cancel` or `PUT /api/dining-reservations/{id}/cancel` after confirmation.

#### 3. Key Technical Points to Highlight
- **Zero-build modular architecture:** Native ES Modules (`type="module"`) keep the frontend lightweight and maintainable without bundlers, governed by `docs/frontend/shared-js-api.md`.
- **Zero-reload EN/AR + RTL/LTR engine:** Instant stylesheet, direction, typography, and live component re-rendering across every guest and admin screen.
- **XSS-safe DOM rendering:** All API-supplied text passes through `ui.escapeHtml()` or `textContent` with zero inline event handlers.

#### 4. Likely Panel Questions
1. *How does the frontend prevent XSS when rendering guest names or notes?* Every dynamic string rendered into `innerHTML` is escaped through `ui.escapeHtml()` (or assigned via `textContent`), and zero inline `onclick` handlers are used.
2. *What happens if a user refreshes `register.html` mid-verification?* `register.js` syncs `?verifyEmail=...` in the URL via `history.replaceState` so the verification panel stays ready and supports resending the OTP.

---

### P5 — UI/UX & Public Hospitality Frontend Engineer (Design System, Discovery Pages & Date Picker)

#### 1. What Your Part Does
Designs and implements the luxury Nile Corniche visual system (`theme.css`, `tokens.md`, `styleguide.html`), local Bootstrap & media assets, the shared custom date-range picker (`date-picker.js`), public guest discovery and dining booking pages (`index`, `rooms`, `room-details`), WCAG accessibility compliance, and the system Use Case diagram.

#### 2. Step-by-Step Code Flow Through Your Files
1. **Design Tokens & Visual System (`docs/design/tokens.md`, `css/theme.css`, `styleguide.html`):**
   - Defines the navy (`#0F233C`), warm gold (`#C8963E`), and ivory palette, card elevations, status badge styles, KPI panels, and dual-script typography rules (`Playfair Display` / `Plus Jakarta Sans` vs. `Cairo` / `Tajawal`) on top of local Bootstrap `5.3.3` LTR/RTL stylesheets.
2. **Custom Date Range Picker (`js/shared/date-picker.js`):**
   - `createDateRangePicker()` renders a responsive dual-month desktop calendar popup, blocks past dates, flips prev/next arrows automatically in RTL mode, computes `diffNights()`, displays a live night-count badge, and enforces the 30-night maximum stay rule (`BR-03`).
3. **Public Guest Discovery & Dining Table Booking (`index.html/.js`, `rooms.html/.js`, `room-details.html/.js`):**
   - `index.js`: Loads active room categories via `GET /api/room-types`, wires the hero search bar (`onSearchSubmit`) to redirect to `rooms.html?checkIn=...&checkOut=...&guests=...`, renders Hotel Info & Amenities cards, and renders 3 Dining venues (`terrace`, `rooftop`, `cafe`) with curated menu modals (`data-dining-action="menu"`) and table reservation modals (`POST /api/dining-reservations`, prompting `login.html?returnUrl=...#dining` for unauthenticated guests).
   - `rooms.js`: Reads URL query params (`checkIn`, `checkOut`, `guests`); if dates are present, calls `GET /api/availability` (`searchAvailability`) to show live room counts and total stay pricing, otherwise calls `GET /api/room-types` (`loadAllRoomTypes`), attaching clean image-error fallbacks.
   - `room-details.js`: Loads `GET /api/room-types/{id}` (plus `GET /api/availability` when dates are supplied) and passes selected dates/guests smoothly to `booking.html`.

#### 3. Key Technical Points to Highlight
- **Purpose-built luxury Date-Range Picker:** Shared across 5 pages (`index`, `rooms`, `room-details`, `booking`, and `admin/reservations`) with RTL support, live night calculation, and 30-night validation that native `<input type="date">` lacks.
- **Accessibility & Asset Self-Containment:** Local Bootstrap vendor files (`assets/vendor/bootstrap/`), WCAG-compliant contrast & `:focus-visible` outlines (`docs/testing/accessibility-check.md`), and graceful image fallbacks.
- **Seamless Dining-to-Login Return Flow:** Anonymous visitors browsing menus are guided through login and returned directly to `#dining`.

#### 4. Likely Panel Questions
1. *Why build a custom `date-picker.js` instead of using `<input type="date">`?* Native date inputs cannot show dual-month check-in/check-out ranges, live night counts, or consistent RTL luxury styling across browsers and languages.
2. *How do anonymous users book a dining table from the home page?* Clicking *Reserve Table* checks `auth.isLoggedIn()`; if unauthenticated, `index.js` prompts a confirmation dialog and redirects to `login.html?returnUrl=...#dining`, returning the user directly to the dining section after login.

---

### P6 — Staff/Admin Operations Portal, Technical Docs & QA/Demo Lead

#### 1. What Your Part Does
Builds the entire Staff & Admin operational portal (`src/frontend/admin/*` and `js/pages/admin/*`) enabling real-time hotel operations, leads the comprehensive project & presentation documentation (`README.md`, `PROJECT_DOCUMENTATION.md`, `PRESENTATION_OUTLINE.md`), and owns Postman/QA verification and the live production walkthrough on `https://nile-view-hotel.runasp.net`.

#### 2. Step-by-Step Code Flow Through Your Files
1. **Operations Dashboard (`admin/dashboard.html` & `js/pages/admin/dashboard.js`):**
   - `init()` enforces `auth.requireRole('Receptionist', 'Admin')` and injects `room-types.html` / `users.html` shortcuts only when `auth.hasRole('Admin')`.
   - `loadDashboard()` fetches `GET /api/dashboard/summary` (with `date` & `range`: `day`, `last7days`, `month`), `GET /api/reservations`, and `GET /api/dining-reservations` in parallel via `Promise.all`.
   - `renderConsolidatedCards()` renders the 4 KPI panels (Front Desk, Available Rooms by Type, Occupancy % + segmented `Available`/`Occupied`/`Maintenance` bar, Revenue & Dining); `renderSelectedDateActivity()` and `renderSelectedDateDining()` provide one-click Check-In, Check-Out, Seat, and Complete actions; `renderRecentReservations()` toggles between **Past & Recent** and **In Selected Range** views.
2. **Front-Desk Reservations & Payment Ledger (`admin/reservations.html` & `js/pages/admin/reservations.js`):**
   - Manages tabbed **Room** and **Dining** queues with multi-field filters, status actions (`check-in`, `check-out`, `cancel`, `seat`, `complete`), a **New Reservation** modal loading active guests from `GET /api/users/guests` + `GET /api/room-types`, and a **Reservation Details & Payments** modal (`GET`/`POST /api/reservations/{id}/payments` for `Cash`/`Card`).
3. **Room Inventory, Room Types & Safe User Management (`admin/rooms.js`, `room-types.js`, `users.js`):**
   - `admin/rooms.js` hides Admin write actions from `Receptionist` while letting `Admin` create/edit rooms, toggle `Maintenance`, or delete unbooked rooms.
   - `admin/room-types.js` (`Admin` only) lists active + inactive categories (`includeInactive=true`) and supports create/edit/soft-deactivate.
   - `admin/users.js` (`Admin` only) filters users, creates `Receptionist`/`Admin` staff, disables converting `Guest` <-> staff roles in the edit modal, and handles safe `DELETE /api/users/{id}` with clear `409 Conflict` warning alerts when reservations or payment audit history exist.
4. **Documentation & Live Demo (`README.md`, `docs/PROJECT_DOCUMENTATION.md`, `docs/PRESENTATION_OUTLINE.md`):**
   - Synthesizes architecture, database schema, all 41 API endpoints, setup/secrets, MonsterASP.NET deployment, test metrics (`264/264`), and presenter demo scripts.

#### 3. Key Technical Points to Highlight
- **Role-aware progressive disclosure:** Receptionists get full front-desk speed without clutter or access to Admin-only user/room-type controls, backed by server-side RBAC.
- **Actionable KPI-to-workflow UX:** Every dashboard metric, arrival/departure row, and dining booking connects straight to live API mutations or pre-filtered operational queues.
- **End-to-end production readiness:** Live demo verified on `https://nile-view-hotel.runasp.net` with bilingual EN/AR switching across every admin screen.

#### 4. Likely Panel Questions
1. *How does the admin UI enforce `Receptionist` vs. `Admin` differences?* `auth.requireRole('Receptionist', 'Admin')` guards dashboard/reservations/rooms, while `admin/rooms.js` and `dashboard.js` hide write/admin-only controls from Receptionists, and `room-types.html` / `users.html` enforce `auth.requireRole('Admin')`—backed server-side by `[Authorize(Policy = Policies.AdminOnly)]`.
2. *What happens in the UI if an Admin tries to delete a user who has past reservations or recorded payments?* `admin/users.js` calls `DELETE /api/users/{id}`, catches the `409 Conflict` response from `UserService.DeleteAsync`, and displays a `warning` alert recommending account deactivation instead.

---

## 5. Team Integration Contracts & CI Governance

- **Backend DI Isolation:** `Program.cs` delegates service registration to `AddAccountServices()` (**P1**/**P2**) and `AddBookingServices()` (**P1**/**P3**) to avoid merge conflicts.
- **API Contract First:** Endpoint routes, DTO shapes, and `ErrorResponse` semantics are governed by [api-contract.md](./api-contract.md) and `.github/ISSUE_TEMPLATE/contract-change.md`.
- **Frontend Shared Layer Rule:** Page scripts (**P4**, **P5**, **P6**) import helpers exclusively from `src/frontend/js/shared/` ([shared-js-api.md](./frontend/shared-js-api.md)) and never invoke raw `fetch()` directly.
- **Automated Quality Gate:** Every pull request to `develop` or `main` must pass `.github/workflows/ci.yml` (`dotnet restore`, `dotnet build --no-restore`, `dotnet test --no-build`).
