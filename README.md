# Nile View Hotel — Full-Stack Hotel Management System

A full-stack hotel operations, room booking, and dining reservation web application built with **ASP.NET Core 10 Web API**, **Entity Framework Core (SQL Server)**, and a responsive bilingual (**English / Arabic RTL**) **Bootstrap 5** frontend.

- **Live Production URL:** [https://nile-view-hotel.runasp.net](https://nile-view-hotel.runasp.net)
- **Full Technical Reference:** [docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md)

---

## 1. Project Overview & Target Users

Nile View Hotel serves both public guests and internal hotel staff from a unified web application with JWT-based Role-Based Access Control (RBAC):

| Role | Policy | Capabilities |
| --- | --- | --- |
| **Guest** | `GuestUp` | Browse rooms, amenities, and dining menus; search availability by date range and guest count; self-register with Email OTP verification; sign in, change password, or reset forgotten password via OTP; create room (`HTL-XXXXXX`) and dining (`DIN-XXXXXX`) reservations with optional notes; view **My Reservations** (room + dining, totals/paid/balance) and cancel eligible `Confirmed` bookings. |
| **Receptionist** | `StaffOnly` | Access the **Operations Dashboard** (date/range filters, consolidated KPIs, quick check-in/out and dining seat/complete actions); search and filter all room and dining reservations; create room bookings for active guests; check in, check out, or cancel `Confirmed` room reservations; record `Cash`/`Card` payments; seat/complete/cancel dining reservations; inspect rooms inventory (read-only). |
| **Admin** | `AdminOnly` | Full Receptionist capabilities plus creating, editing, and soft-deactivating **Room Types** (and viewing inactive types); creating, editing, setting `Maintenance`, and deleting **Rooms** (guarded against reservation history); listing, filtering, creating `Receptionist`/`Admin` staff accounts, editing profiles/roles/active status, and safely deleting **Users**. |

### Use Case Diagram
![Use Case Diagram](./docs/diagrams/use-case.png)  
Mermaid source: [./docs/diagrams/use-case.mmd](./docs/diagrams/use-case.mmd)

---

## 2. Core Features & Implemented Business Rules

### Room Reservations & Availability
- **Stay Date Rules (`BookingRules`):** `CheckInDate >= Today`, `CheckOutDate > CheckInDate`, and maximum stay length of **30 nights**.
- **Capacity & Room Status:** `1 <= NumberOfGuests <= RoomType.MaxGuests`; inactive `RoomTypes` and `Maintenance` rooms cannot be booked.
- **Overlap & Same-Day Turnover:** Strict inequality (`existingCheckIn < newCheckOut && existingCheckOut > newCheckIn`) allows a new booking to check in on the exact day an existing booking checks out. Only `Confirmed` and `CheckedIn` reservations block rooms.
- **Concurrency & Auto-Assignment:** `ReservationService` uses a single-instance `SemaphoreSlim` lock (`BookingLock`) during booking creation and automatically assigns the lowest available room number for the selected room type.
- **Rate Snapshot & Notes:** Stores `NightlyRate` and `TotalPrice` (`nights * nightlyRate`) at booking time so future rate updates do not alter existing reservations; supports optional guest notes up to **300 characters**.
- **Lifecycle & Cancellation:**
  - `Confirmed` -> `CheckedIn` (staff only, allowed when `Today >= CheckInDate` and `Today < CheckOutDate`).
  - `CheckedIn` -> `CheckedOut` (staff only; early check-out and unpaid balances are permitted).
  - `Confirmed` -> `Cancelled`: Guests may cancel their own `Confirmed` reservation on or before `CheckInDate`; staff may cancel any `Confirmed` reservation. Recorded payments remain in payment history (no refund workflow).

#### Sequence Diagram: Room Availability & Reservation Creation
![Room Availability and Reservation Creation Sequence](./docs/diagrams/sequence-room-booking.png)  
Mermaid source: [./docs/diagrams/sequence-room-booking.mmd](./docs/diagrams/sequence-room-booking.mmd)

### Payments
- Staff record `Cash` or `Card` payments against non-cancelled reservations (`POST /api/reservations/{reservationId}/payments`).
- Validates `Amount > 0`, up to 2 decimal places, and `Amount <= remaining balance` (`TotalPrice - TotalPaid`), auditing `PaidAt` and `RecordedByUserId`.

### Dining Reservations
- Three venues (`terrace` — *Al-Nile Terrace*, `rooftop` — *Lotus Rooftop Lounge*, `cafe` — *Corniche Artisan Café*) with curated menus and table booking on the guest portal.
- Requires authentication (`Policies.GuestUp`; anonymous visitors are prompted to sign in and returned to `#dining`).
- Validates `ReservationDate >= Today`, required `ReservationTime`, `PartySize` (1–12), `GuestName` (2–100 chars), and optional `Notes` (up to 200 chars).
- Supports `Confirmed` -> `Seated` -> `Completed` (staff) and `Confirmed` -> `Cancelled` (owner guest or staff).

### Registration Validation, Email OTP & Password Flows
- **Strict Registration Validation (`AccountHelpers` & `register.js`):**
  - Self-registration creates `Guest` accounts only (`IsActive = true`, `IsEmailVerified = false`).
  - `FullName`: 2–100 chars, at least 2 Unicode letters (letters, spaces, hyphens, apostrophes).
  - `Email`: Trimmed, lowercased, max 150 chars, strict full-domain format (`user@domain.tld`), case-insensitive uniqueness (`409 Conflict`).
  - `Phone` (optional): 7–20 chars (`0-9`, `+`, `-`, spaces) with at least 7 digits.
  - `Password`: 8–64 chars with at least one letter and one digit, hashed via ASP.NET Core `IPasswordHasher<User>`.
- **Email OTP Verification via SMTP (`OtpService` & `SmtpEmailSender`):**
  - Issues cryptographically random 6-digit codes stored as salted SHA-256 hashes (`EmailOtps`) and verified in constant time (`FixedTimeEquals`).
  - **10-minute expiry** and **max 5 verification attempts** (locks/consumes OTP on limit); issuing a new OTP invalidates prior unconsumed OTPs for the same user and purpose.
  - Sends multipart `text/plain` + styled HTML emails via `SmtpClient`. When `Email:SmtpHost` is unconfigured in non-Production environments, simulated emails are logged to the console and Development returns `devOtpCode` in OTP dispatch responses.
  - Unverified logins return `403` and trigger an inline verification & resend panel on `login.html`.
- **Forgot Password & Change Password:**
  - 3-step OTP reset flow on `forgot-password.html` (`POST /api/auth/forgot-password` -> `verify-reset-otp` -> `reset-password`, which also marks `IsEmailVerified = true`).
  - Authenticated **Change Password** modal accessible from the navbar user menu (`POST /api/auth/change-password`), verifying the current password and rejecting reuse of the same password.

#### Sequence Diagram: Guest Registration & Email OTP Verification
![Guest Registration and Email OTP Verification Sequence](./docs/diagrams/sequence-auth-otp.png)  
Mermaid source: [./docs/diagrams/sequence-auth-otp.mmd](./docs/diagrams/sequence-auth-otp.mmd)

### Admin User Management, Room Guards & Operations Dashboard
- **User Management (`UserService` & `admin/users.html`):**
  - Filter by `role` and `isActive`; create `Receptionist` or `Admin` accounts; update profile/role/active state.
  - Role guards: Admins cannot deactivate themselves or remove their own `Admin` role; `Guest` accounts cannot be promoted to staff and staff cannot be demoted to `Guest`.
  - **Safe Deletion (`DELETE /api/users/{id}`):** Blocks self-deletion (`400`), blocks deleting the last active `Admin` (`409`), and blocks deleting users who have room reservations, dining reservations, or recorded payment audit entries (`409`, instructing to deactivate instead). Cleans up user `EmailOtps` before deleting eligible accounts.
- **Room & Room Type Guards:** Room types are soft-deactivated (`IsActive = false`) rather than deleted. Rooms block `Maintenance` status when an active stay ends after today (`409`) and block deletion if any reservation history exists (`409`).
- **Operations Dashboard (`DashboardService` & `admin/dashboard.html`):**
  - `GET /api/dashboard/summary` supports `date`, `range` (`day`, `last7days`, `month`), and `from`/`to` overrides, with historical past-date support (`selectedDate < today`).
  - Displays a 4-card KPI grid (**Front Desk**, **Available Rooms by Type**, **Occupancy & Room Status** with segmented bar, and **Revenue & Dining**), selected-date arrivals/departures quick actions, dining quick actions, and **Past & Recent** / **In Selected Range** reservation tabs.

---

## 3. System Architecture, Folder Structure & Tech Stack

### Tech Stack
- **Backend:** `.NET 10` (`net10.0`), ASP.NET Core Web API, Entity Framework Core 10 (SQL Server), JWT Bearer Authentication (HMAC-SHA256, fail-fast 32+ char key validation), Swashbuckle Swagger/OpenAPI (Development), `ExceptionMiddleware` unified `ErrorResponse`, `IClock` / `SystemClock`.
- **Frontend:** Vanilla ES Modules (no build step), Bootstrap 5 (local LTR + RTL bundles), custom luxury theme (`src/frontend/css/theme.css`), bilingual EN/AR + RTL/LTR localization (`src/frontend/js/shared/i18n.js`, 500+ synchronized keys), custom date-range picker (`src/frontend/js/shared/date-picker.js`).
- **Testing & CI:** xUnit 2.9.3, Moq 4.21, EF Core InMemory 10, `FakeClock`; GitHub Actions CI (`.github/workflows/ci.yml`) running restore, build, and test on PRs to `develop` and `main`.

### Repository Structure

```text
HotelManagement.slnx
├── .github/workflows/ci.yml          # Automated build & unit test CI pipeline
├── docs/                             # Technical docs, API contract, DB schema, design tokens, checklists
│   ├── PROJECT_DOCUMENTATION.md      # Detailed architecture, schema, endpoints & rules reference
│   ├── TEAM_DISTRIBUTION.md          # 6-member file ownership matrix & defense guide
│   ├── api-contract.md
│   ├── db/                           # database-design.md & schema.sql
│   ├── design/                       # tokens.md, figma-link.md, credits.md
│   ├── diagrams/                     # Mermaid sources (.mmd) & high-res PNG exports
│   ├── frontend/                     # shared-js-api.md
│   └── testing/                      # accessibility-check.md & security-checklist.md
├── src/
│   ├── HotelManagement.Api/          # ASP.NET Core 10 Web API
│   │   ├── Common/                   # IClock, SystemClock, exceptions, ExceptionMiddleware
│   │   ├── Controllers/              # Auth, Availability, Dashboard, DiningReservations, Payments, Reservations, Rooms, RoomTypes, Users
│   │   ├── Data/                     # AppDbContext, Fluent configurations, Migrations (3), DbInitializer
│   │   ├── Dtos/                     # Request & response DTOs
│   │   ├── Extensions/               # AccountServiceRegistration & BookingServiceRegistration
│   │   ├── Models/                   # Domain entities & enums
│   │   ├── Security/                 # JwtSettings, JwtTokenService, Policies, Roles, ClaimsPrincipalExtensions
│   │   ├── Services/                 # Auth, Availability, Dashboard, Dining, Email, Payments, Reservations, Rooms, RoomTypes, Users
│   │   ├── appsettings.json          # Non-secret defaults
│   │   └── appsettings.Example.json  # Configuration template (replace values with your own secrets)
│   └── frontend/                     # Static EN/AR frontend (single source of truth)
│       ├── admin/                    # dashboard.html, reservations.html, rooms.html, room-types.html, users.html
│       ├── assets/                   # Local Bootstrap 5 vendor CSS/JS & room/dining imagery
│       ├── css/theme.css             # Custom hospitality styles
│       ├── js/shared/                # api.js, auth.js, config.js, date-picker.js, i18n.js, layout.js, ui.js
│       └── js/pages/                 # Guest & admin page controllers
└── tests/
    └── HotelManagement.Tests/        # xUnit unit & security test suite (264 tests)
```

> **Single-Source Frontend Serving:** Locally, `Program.cs` serves `src/frontend` directly via `PhysicalFileProvider`. During `dotnet publish`, `HotelManagement.Api.csproj` copies `src/frontend/**` into `wwwroot/` automatically so no duplicate `wwwroot` folder is tracked in Git.

### Architecture & Design Diagrams

| Diagram | Preview / Image | Mermaid Source |
| --- | --- | --- |
| **System Architecture** | [./docs/diagrams/system-architecture.png](./docs/diagrams/system-architecture.png) | [./docs/diagrams/system-architecture.mmd](./docs/diagrams/system-architecture.mmd) |
| **Entity Relationship Diagram (ERD)** | [./docs/diagrams/erd.png](./docs/diagrams/erd.png) | [./docs/diagrams/erd.mmd](./docs/diagrams/erd.mmd) |
| **Use Case Diagram** | [./docs/diagrams/use-case.png](./docs/diagrams/use-case.png) | [./docs/diagrams/use-case.mmd](./docs/diagrams/use-case.mmd) |
| **Sequence: Registration & Email OTP** | [./docs/diagrams/sequence-auth-otp.png](./docs/diagrams/sequence-auth-otp.png) | [./docs/diagrams/sequence-auth-otp.mmd](./docs/diagrams/sequence-auth-otp.mmd) |
| **Sequence: Availability & Room Booking** | [./docs/diagrams/sequence-room-booking.png](./docs/diagrams/sequence-room-booking.png) | [./docs/diagrams/sequence-room-booking.mmd](./docs/diagrams/sequence-room-booking.mmd) |
| **Domain & Service Class Diagram** | [./docs/diagrams/class-diagram.png](./docs/diagrams/class-diagram.png) | [./docs/diagrams/class-diagram.mmd](./docs/diagrams/class-diagram.mmd) |

#### System Architecture
![System Architecture](./docs/diagrams/system-architecture.png)  
Mermaid source: [./docs/diagrams/system-architecture.mmd](./docs/diagrams/system-architecture.mmd)

#### Entity Relationship Diagram (ERD)
![Entity Relationship Diagram](./docs/diagrams/erd.png)  
Mermaid source: [./docs/diagrams/erd.mmd](./docs/diagrams/erd.mmd)

#### Domain & Service Class Diagram
![Domain & Service Class Diagram](./docs/diagrams/class-diagram.png)  
Mermaid source: [./docs/diagrams/class-diagram.mmd](./docs/diagrams/class-diagram.mmd)

---

## 4. Setup, Configuration, Deployment & Tests

### Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- SQL Server (LocalDB, SQL Server Express, or Docker/remote SQL Server)

### Local Configuration (`dotnet user-secrets` or Environment Variables)

Never commit real database credentials, JWT signing keys, or SMTP passwords. Configure required secrets locally using `dotnet user-secrets` from `src/HotelManagement.Api`:

```bash
cd src/HotelManagement.Api

dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=(localdb)\\MSSQLLocalDB;Database=HotelManagementDb;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True"
dotnet user-secrets set "Jwt:Key" "replace-with-a-32-plus-character-secret-key"
```

#### Optional SMTP Configuration (Email OTP & Password Reset)
The `Email` section in `appsettings.json` / `appsettings.Example.json` binds to `EmailSettings`:

| Setting Key | Environment Variable | Purpose / Default |
| --- | --- | --- |
| `Email:SmtpHost` | `Email__SmtpHost` | SMTP server hostname (leave empty in Development to use console + `devOtpCode` fallback) |
| `Email:SmtpPort` | `Email__SmtpPort` | SMTP port (default `587`) |
| `Email:UseSsl` | `Email__UseSsl` | Enable SSL/TLS (`true`) |
| `Email:Username` | `Email__Username` | SMTP login username |
| `Email:Password` | `Email__Password` | SMTP password or app password |
| `Email:FromAddress` | `Email__FromAddress` | Sender address (default `noreply@nileview.example`) |
| `Email:FromName` | `Email__FromName` | Sender display name (default `Nile View Hotel`) |

To enable real SMTP delivery locally:

```bash
dotnet user-secrets set "Email:SmtpHost" "smtp.example.com"
dotnet user-secrets set "Email:SmtpPort" "587"
dotnet user-secrets set "Email:UseSsl" "true"
dotnet user-secrets set "Email:Username" "your-smtp-user@example.com"
dotnet user-secrets set "Email:Password" "your-smtp-app-password"
dotnet user-secrets set "Email:FromAddress" "no-reply@example.com"
dotnet user-secrets set "Email:FromName" "Nile View Hotel"
```

### Database Migration & Running Locally

```bash
# Optional manual migration (Program.cs also runs MigrateAsync on startup for relational DBs)
dotnet ef database update --project src/HotelManagement.Api

# Run API + Frontend
dotnet run --project src/HotelManagement.Api
```

- **App & API:** `http://localhost:5255` (HTTPS profile: `https://localhost:7104`)
- **Swagger UI (Development):** `http://localhost:5255/swagger`
- **Live Server Support:** Opening `src/frontend/index.html` on port `5500` (`127.0.0.1:5500` or `localhost:5500`) automatically targets `http://localhost:5255/api` via `src/frontend/js/shared/config.js`.

### Demo Accounts

When `"Seed:Enabled": true` (default in `appsettings.json`), `DbInitializer` idempotently seeds 9 verified accounts (all sharing password **`Hotel#12345`**), 5 room types, 10 rooms, 11 room reservations, 7 payments, and 4 dining reservations:

| Role | Email | Notes |
| --- | --- | --- |
| **Admin** | `admin@nileview.example` | Full operations, rooms, room types, and user management |
| **Receptionist** | `sara@nileview.example` | Front-desk dashboard, check-in/out, payments, dining |
| **Receptionist** | `omar@nileview.example` | Front-desk operations account |
| **Guest** | `mona@example.com` | Verified guest account (also seeded: `karim@example.com`, `laila@example.com`, `hany@example.com`, `dina@example.com`, `youssef@example.com`) |

### Deployment (`https://nile-view-hotel.runasp.net`)

1. Publish the application (automatically bundles `src/frontend/**` into `wwwroot/`):

   ```bash
   dotnet publish src/HotelManagement.Api/HotelManagement.Api.csproj -c Release -o ./publish
   ```

2. Supply production settings via environment variables or a gitignored `appsettings.Production.json`:
   - `ConnectionStrings__DefaultConnection`
   - `Jwt__Key` (32+ characters)
   - `Cors__AllowedOrigins__0` (e.g. `https://nile-view-hotel.runasp.net`)
   - `Seed__Enabled` (`true` on first launch for automatic EF Core migrations and idempotent demo seeding)
   - `Email__SmtpHost`, `Email__SmtpPort`, `Email__UseSsl`, `Email__Username`, `Email__Password`, `Email__FromAddress`, `Email__FromName`

### Running Unit Tests

From the repository root:

```bash
dotnet test -c Release
```

Verified test suite: **264 passing tests (0 failed, 0 skipped)** across Security (`AuthorizationAttributesTests`, `JwtTokenServiceTests`) and all Service/Rule suites (`AuthServiceTests`, `AvailabilityServiceTests`, `DashboardServiceTests`, `DiningReservationServiceTests`, `SmtpEmailSenderTests`, `PaymentServiceTests`, `BookingRulesTests`, `ReservationCreateTests`, `ReservationQueryTests`, `ReservationCancelTests`, `ReservationCheckInOutTests`, `RoomServiceTests`, `RoomTypeServiceTests`, `UserServiceTests`).

---

## 5. Team & Ownership Distribution

Developed by a 6-member team (**P1**–**P6**) with strict separation across architecture/security/data, backend services, guest frontend, UI/UX, and admin/documentation deliverables:

| Member | Role & Focus |
| --- | --- |
| **P1** | Team Leader, System Architect, Security & Data Foundation (`Program.cs`, `Common/`, `Security/`, `Models/`, `AppDbContext`, Configurations, Migrations, `OtpService`, `SmtpEmailSender`, `TestHelpers/`, Security/Email tests, CI) |
| **P2** | Backend Engineer — Accounts, User Management, Room Inventory, Payments, Dashboard & `DbInitializer` |
| **P3** | Backend Engineer — Availability, Room & Dining Reservations, `BookingRules` & API Contract |
| **P4** | Frontend Core Engineer — Shared JS Platform, EN/AR `i18n.js`, Guest Account, OTP, Password & Booking Pages |
| **P5** | UI/UX & Public Discovery Engineer — `theme.css`, Bootstrap Vendor Assets, Home/Rooms/Details, `date-picker.js` & Accessibility |
| **P6** | Staff/Admin Operations Portal, Technical Documentation & QA/Demo Lead (`admin/*`, `README.md`, `PROJECT_DOCUMENTATION.md`, `PRESENTATION_OUTLINE.md`) |

See [docs/TEAM_DISTRIBUTION.md](./docs/TEAM_DISTRIBUTION.md) for the complete 212-file ownership matrix and capstone defense talking points.

---

## 6. Future Enhancements

Potential improvements planned beyond the current implementation:

- **Online Payment Gateway & Refunds:** Integrate card tokenization/checkout and support partial/full refund or void workflows when reservations are cancelled.
- **Endpoint Rate Limiting & Cooldowns:** Add ASP.NET Core rate limiting and per-email resend cooldowns on login, registration, OTP verification, and password-reset routes.
- **Multi-Instance Booking Concurrency:** Replace the single-instance `SemaphoreSlim` lock with SQL Server transactional isolation or optimistic concurrency tokens for horizontal scaling.
- **Transactional Booking Notifications:** Send automated confirmation, cancellation, and pre-arrival reminder emails via `IEmailSender` for room and dining reservations.
- **Server-Side Pagination & Sorting:** Add paging metadata (`page`, `pageSize`, `totalCount`) to admin reservation, dining, and user listing endpoints.
- **Housekeeping & Printable Folios:** Expand `RoomStatus` with housekeeping states (e.g., `Cleaning`, `Inspected`) and generate printable/PDF guest invoices and payment receipts.
- **Database Integration Tests:** Complement the fast EF InMemory unit tests with SQL Server / LocalDB integration tests verifying SQL check constraints and migrations end to end.
