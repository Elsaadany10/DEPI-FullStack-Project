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

## 4. Capstone Defense Playbook (Talking Points, Code Flows & Q&A)

### P1 — Team Leader, System Architect, Security & Data Foundation
- **Key Talking Points:**
  - Zero-duplication frontend hosting (`Program.cs` uses `PhysicalFileProvider` on `../frontend` locally, while `HotelManagement.Api.csproj` bundles `..\frontend\**` with `LinkBase="wwwroot"` during `dotnet publish` for MonsterASP.NET).
  - Fail-fast startup configuration checks (`Jwt:Key` >= 32 chars, `ConnectionStrings:DefaultConnection` non-empty) and unified error handling (`ExceptionMiddleware` + `InvalidModelStateResponseFactory` + `JwtBearerEvents.OnChallenge`/`OnForbidden` all returning `ErrorResponse`).
  - Relational schema integrity across 7 tables & 3 EF Core migrations (`DeleteBehavior.Restrict` on reservations/payments/dining to protect financial & booking history; `DeleteBehavior.Cascade` on `EmailOtps`).
  - Cryptographic OTP security (`OtpService` + `SmtpEmailSender`): 6-digit `RandomNumberGenerator`, 16-byte random hex salt + SHA-256 hash, `CryptographicOperations.FixedTimeEquals`, 10-minute expiry, 5-attempt lockout, and multipart HTML/plain-text SMTP with safe non-Production console/`devOtpCode` fallback.
- **Code Flow to Walk Through:**
  - `Program.cs` -> `ExceptionMiddleware.InvokeAsync` -> `JwtTokenService.CreateToken` -> `AuthorizationPolicies.Configure` -> `OtpService.IssueAndSendAsync` / `VerifyAsync` -> `SmtpEmailSender.SendAsync`.
- **Likely Panel Questions:**
  1. *Why use `IClock` instead of `DateTime.UtcNow`?* Enables deterministic testing via `FakeClock` in `TestHelpers` for OTP expiry, check-in date boundaries, and dashboard historical date queries.
  2. *How do you protect secrets in Git while deploying to MonsterASP.NET?* `appsettings.json` holds empty placeholders, local dev uses `dotnet user-secrets` (`UserSecretsId`), and `appsettings.Production.json` / `*.publishsettings` / `*.pubxml*` are gitignored.
  3. *How does `AuthorizationAttributesTests` prevent accidental open endpoints?* Reflection scans every public controller action in `HotelManagement.Api` and asserts an explicit `[Authorize(Policy = ...)]` or `[AllowAnonymous]`.

### P2 — Backend Engineer (Auth, Users, Room Inventory, Payments, Dashboard & Seeding)
- **Key Talking Points:**
  - End-to-end authentication & password lifecycle in `AuthService`: strict `AccountHelpers` validation (`FullName`, strict full-domain `Email`, `Phone`, 8–64 char alphanumeric `Password`), `IPasswordHasher<User>`, anti-enumeration login (`401` on bad credentials before checking `IsActive`/`IsEmailVerified`), `VerifyEmailAsync`, `ChangePasswordAsync`, and 3-step `ForgotPasswordAsync` -> `VerifyResetOtpAsync` (`consume: false`) -> `ResetPasswordAsync` (`consume: true`).
  - Safe Admin User Governance in `UserService`: blocks self-deactivation, blocks self-demotion, prevents converting `Guest` <-> staff roles, and `DeleteAsync` guards against self-delete (`400`), last active `Admin` (`409`), and foreign-key audit history across `Reservations`, `DiningReservations`, and `Payments` (`409`), cleaning up `EmailOtps` for eligible deletions.
  - `RoomTypeService` soft-deactivation (`IsActive = false`), `RoomService` maintenance guard (`409` if active reservation ends after today) and delete guard (`409` if any reservation exists), `PaymentService` overpayment protection (`Amount <= TotalPrice - TotalPaid`, <= 2 decimals), `DashboardService` date/range/past-date KPIs, and idempotent `DbInitializer`.
- **Code Flow to Walk Through:**
  - `AuthController.Register` / `Login` / `VerifyEmail` -> `AuthService` -> `AccountHelpers` -> `IOtpService` -> `UsersController.Delete` -> `UserService.DeleteAsync` -> `DashboardService.GetSummaryAsync`.
- **Likely Panel Questions:**
  1. *Why not hard-delete room types or users with reservations?* Hard-deleting would break historical `Reservations` and `Payments` audit trails (`DeleteBehavior.Restrict`); soft deactivation (`IsActive = false`) preserves historical reporting while blocking new bookings/logins.
  2. *How does the Dashboard handle viewing a past date?* In `DashboardService.GetSummaryAsync`, when `selectedDate < today`, `isPastDate` includes `CheckedOut` reservations so historical occupancy, arrivals, departures, and in-house counts remain accurate.

### P3 — Backend Engineer (Availability, Room & Dining Reservations & API Contract)
- **Key Talking Points:**
  - Pure, testable `BookingRules`: `CheckInDate >= Today`, `CheckOutDate > CheckInDate`, max `30` nights, and strict overlap formula `existingCheckIn < newCheckOut && existingCheckOut > newCheckIn` enabling same-day checkout/check-in turnover.
  - Concurrency-safe room assignment in `ReservationService.CreateAsync`: `SemaphoreSlim BookingLock` serializes checking `Available` rooms, filters out `Confirmed`/`CheckedIn` overlaps, selects the lowest `RoomNumber`, snapshots `NightlyRate` and `TotalPrice` at booking time, generates unique `HTL-XXXXXX` codes, and supports staff booking on behalf of guests (`GuestUserId`).
  - Integrated Dining Reservations (`DiningReservationService`): 3 venues (`terrace`, `rooftop`, `cafe`), `GuestUp` authenticated creation (`DIN-XXXXXX`), party size `1`–`12`, notes up to `200` chars, and `Confirmed` -> `Seated` -> `Completed` / `Cancelled` transitions.
- **Code Flow to Walk Through:**
  - `AvailabilityController.Search` -> `AvailabilityService.SearchAsync` -> `ReservationsController.Create` -> `ReservationService.CreateAsync` (showing `BookingLock` + `BookingRules` + `ToDto`).
- **Likely Panel Questions:**
  1. *What happens if two guests book the last Deluxe Suite at the exact same time?* `BookingLock.WaitAsync()` (`SemaphoreSlim(1, 1)`) serializes room selection in a single API instance so the second request sees the new reservation and returns `409 Conflict` instead of double-booking. (For multi-instance scaling, this is listed under Future Enhancements to upgrade to DB-level locking.)
  2. *Why store `NightlyRate` and `TotalPrice` on `Reservation` instead of reading `RoomType.PricePerNight`?* Price snapshots prevent future room-rate changes by an Admin from retroactively altering confirmed guest bills or remaining payment balances.

### P4 — Frontend Core Engineer (Shared JS Platform, EN/AR i18n & Guest Account/Booking)
- **Key Talking Points:**
  - Zero-build ES Module architecture documented in `shared-js-api.md`: all pages route HTTP calls through `api.js` (automatic Bearer JWT header, `ErrorResponse` parsing, `401` redirect with `returnUrl`), environment detection in `config.js` (Live Server `5500` vs. same-origin ASP.NET Core host), and role guards in `auth.js`.
  - Dynamic bilingual EN/AR + RTL/LTR engine (`i18n.js` + `layout.js`): `500+` synchronized translation keys, live language toggle swapping `bootstrap.min.css` <-> `bootstrap.rtl.min.css`, `<html lang/dir>`, typography, localized currency/dates/statuses, and `onLangChange` re-rendering, plus the shared **Change Password** modal in `layout.js`.
  - Complete guest self-service flows: `register.js` (client regex matching `AccountHelpers` + OTP verification step), `login.js` (detecting unverified `403` and opening inline OTP verification/resend), `forgot-password.js` (3-step OTP reset), `booking.js` (stay summary + 300-char notes + `HTL-...` confirmation), and `my-reservations.js` (room + dining tables, balances, notes, and cancellations).
- **Code Flow to Walk Through:**
  - `api.js` (`request()`) -> `i18n.js` (`applyDocumentLang()`, `toggleLang()`) -> `layout.js` (`render()`, Change Password modal) -> `register.js` / `login.js` (OTP handling).
- **Likely Panel Questions:**
  1. *How does the frontend prevent XSS when rendering guest names or notes?* Every dynamic string rendered into `innerHTML` is escaped through `ui.escapeHtml()` (or assigned via `textContent`), and zero inline `onclick` handlers are used.
  2. *What happens if a user refreshes `register.html` mid-verification?* `register.js` syncs `?verifyEmail=...` in the URL via `history.replaceState` so the verification panel stays ready and supports resending the OTP.

### P5 — UI/UX & Public Hospitality Frontend Engineer (Design System, Discovery Pages & Date Picker)
- **Key Talking Points:**
  - Cohesive 5-star Nile Corniche hospitality theme (`theme.css`, `tokens.md`, `styleguide.html`): navy (`#0F233C`) / warm gold / ivory palette, custom typography (`Playfair Display` + `Plus Jakarta Sans` for EN; `Cairo` + `Tajawal` for AR), and responsive Bootstrap 5.3 LTR/RTL layouts.
  - Public guest discovery (`index.html/.js`, `rooms.html/.js`, `room-details.html/.js`): hero availability search, room-type showcase with fallback handling, amenities & hotel policy cards, and *Dining & Gastronomy* venue cards with interactive menu modals and authenticated table booking (`POST /api/dining-reservations`).
  - Custom luxury Date-Range Picker (`date-picker.js`): dual-month desktop calendar, RTL arrow flipping, past-date blocking, live night-count badge, and max-30-night validation shared across guest discovery, booking, and admin booking creation.
  - WCAG-oriented accessibility (`accessibility-check.md`): visible `<label>` bindings, `aria-describedby` field error wiring, `:focus-visible` gold rings, skip-to-content links, and text+badge statuses.
- **Code Flow to Walk Through:**
  - `theme.css` tokens -> `date-picker.js` (`createDateRangePicker`) -> `index.js` (room showcase, availability redirect, dining menu & table reserve modal) -> `rooms.js` (`GET /api/availability`).
- **Likely Panel Questions:**
  1. *Why build a custom `date-picker.js` instead of using `<input type="date">`?* Native date inputs cannot show dual-month check-in/check-out ranges, live night counts, or consistent RTL luxury styling across browsers and languages.
  2. *How do anonymous users book a dining table from the home page?* Clicking *Reserve Table* checks `auth.isLoggedIn()`; if unauthenticated, `index.js` prompts a confirmation dialog and redirects to `login.html?returnUrl=...#dining`, returning the user directly to the dining section after login.

### P6 — Staff/Admin Operations Portal, Technical Docs & QA/Demo Lead
- **Key Talking Points:**
  - Actionable Operations Dashboard (`admin/dashboard.html/.js`): `Today` / `Last 7 Days` / `This Month` presets + custom date selector, 4-card KPI grid (Front Desk, Available Rooms by Type, Occupancy % with segmented room breakdown bar, Revenue & Dining), selected-date Arrivals & Departures with one-click Check-In/Check-Out, Dining table quick Seat/Complete, **Past & Recent** vs. **In Selected Range** reservation tabs, and role-aware shortcuts (`Admin`-only links hidden from `Receptionist`).
  - Full Front-Desk & Admin Workflows: `admin/reservations.html/.js` (Room & Dining tabs, multi-filter search, staff-assisted booking modal using `GET /api/users/guests`, payment ledger modal recording `Cash`/`Card` up to remaining balance), `rooms.html/.js` (Receptionist read-only vs. Admin CRUD/Maintenance), `room-types.html/.js` (Admin CRUD & deactivate), and `users.html/.js` (Admin create staff, edit/deactivate, and safe delete with `409` conflict messaging).
  - Comprehensive technical & presentation documentation (`README.md`, `PROJECT_DOCUMENTATION.md`, `PRESENTATION_OUTLINE.md`) and live production demo orchestration (`https://nile-view-hotel.runasp.net`).
- **Code Flow to Walk Through:**
  - `admin/dashboard.js` (`loadDashboard()`, `renderConsolidatedCards()`, `onActivityAction()`) -> `admin/reservations.js` (payment modal & staff booking) -> `admin/users.js` (safe delete confirmation & `409` warning handling).
- **Likely Panel Questions:**
  1. *How does the admin UI enforce `Receptionist` vs. `Admin` differences?* `auth.requireRole('Receptionist', 'Admin')` guards dashboard/reservations/rooms, while `admin/rooms.js` and `dashboard.js` hide write/admin-only controls from Receptionists, and `room-types.html` / `users.html` enforce `auth.requireRole('Admin')`—backed server-side by `[Authorize(Policy = Policies.AdminOnly)]`.
  2. *What happens in the UI if an Admin tries to delete a user who has past reservations or recorded payments?* `admin/users.js` calls `DELETE /api/users/{id}`, catches the `409 Conflict` response from `UserService.DeleteAsync`, and displays a `warning` alert recommending account deactivation instead.

---

## 5. Team Integration Contracts & CI Governance

- **Backend DI Isolation:** `Program.cs` delegates service registration to `AddAccountServices()` (**P1**/**P2**) and `AddBookingServices()` (**P1**/**P3**) to avoid merge conflicts.
- **API Contract First:** Endpoint routes, DTO shapes, and `ErrorResponse` semantics are governed by [api-contract.md](./api-contract.md) and `.github/ISSUE_TEMPLATE/contract-change.md`.
- **Frontend Shared Layer Rule:** Page scripts (**P4**, **P5**, **P6**) import helpers exclusively from `src/frontend/js/shared/` ([shared-js-api.md](./frontend/shared-js-api.md)) and never invoke raw `fetch()` directly.
- **Automated Quality Gate:** Every pull request to `develop` or `main` must pass `.github/workflows/ci.yml` (`dotnet restore`, `dotnet build --no-restore`, `dotnet test --no-build`).
