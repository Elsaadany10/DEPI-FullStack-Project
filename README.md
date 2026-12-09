# Nile View Hotel — Full-Stack Hotel Management System

A full-stack hotel operations, room booking, and dining reservation web application built with ASP.NET Core 10 Web API, Entity Framework Core (SQL Server), and a responsive bilingual (English / Arabic RTL) Bootstrap 5 frontend.

## Live Demo

- **Production URL:** [https://nile-view-hotel.runasp.net](https://nile-view-hotel.runasp.net)

## Tech Stack

- **Backend:** ASP.NET Core (`net10.0`), Entity Framework Core, SQL Server, JWT Bearer Authentication, Swagger / OpenAPI
- **Frontend:** Vanilla ES Modules, Bootstrap 5 (LTR + RTL), custom CSS luxury theme (`src/frontend/css/theme.css`), full EN/AR localization (`src/frontend/js/shared/i18n.js`)
- **Testing:** xUnit (`tests/HotelManagement.Tests`)

## Repository Structure

```text
HotelManagement.slnx
├── src/
│   ├── HotelManagement.Api/          # ASP.NET Core Web API, EF Core DbContext, migrations & seeders
│   │   ├── Controllers/              # Auth, RoomTypes, Rooms, Reservations, DiningReservations, Dashboard, Users
│   │   ├── Data/                     # AppDbContext, EF Core configurations, Migrations, DbInitializer
│   │   ├── Dtos/                     # Request/response DTOs
│   │   ├── Services/                 # Business logic services
│   │   ├── appsettings.Example.json  # Template configuration (safe to commit)
│   │   └── appsettings.Production.json # Production placeholders (gitignored)
│   └── frontend/                     # Single-source-of-truth static frontend (served via API or Live Server)
│       ├── admin/                    # Staff/Admin portal (dashboard, reservations, rooms, room-types, users)
│       ├── assets/                   # Vendor assets (Bootstrap) & room/dining imagery
│       ├── css/                      # Luxury hospitality theme styles
│       └── js/                       # Modular API client, auth, i18n, custom date picker, page scripts
└── tests/
    └── HotelManagement.Tests/        # Unit & security authorization tests
```

> **Note:** `src/frontend` is kept separate from `src/HotelManagement.Api` with no duplicated `wwwroot` directory in source control. At runtime locally, `Program.cs` serves `../frontend` directly; during `dotnet publish`, `HotelManagement.Api.csproj` automatically copies `src/frontend/**` into the publish output's `wwwroot/` folder.

## Local Setup

### 1. Configure Secrets (`dotnet user-secrets`)

From `src/HotelManagement.Api`:

```bash
cd src/HotelManagement.Api
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=(localdb)\\MSSQLLocalDB;Database=HotelManagementDb;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True"
dotnet user-secrets set "Jwt:Key" "replace-with-a-32-plus-character-secret-key"
```

#### Optional: Email / SMTP Configuration (`IEmailSender` for OTP & Password Reset)

The API binds SMTP settings from the `"Email"` configuration section (`appsettings.Example.json` lists all keys):

| Configuration Key | Environment Variable | Default / Notes |
| --- | --- | --- |
| `Email:SmtpHost` | `Email__SmtpHost` | SMTP server host (e.g. `smtp.gmail.com` or hosting SMTP host) |
| `Email:SmtpPort` | `Email__SmtpPort` | `587` |
| `Email:UseSsl` | `Email__UseSsl` | `true` |
| `Email:Username` | `Email__Username` | SMTP login username / sender email |
| `Email:Password` | `Email__Password` | SMTP password or app password |
| `Email:FromAddress` | `Email__FromAddress` | `noreply@nileview.example` |
| `Email:FromName` | `Email__FromName` | `Nile View Hotel` |

To send real emails locally via `dotnet user-secrets`:

```bash
dotnet user-secrets set "Email:SmtpHost" "smtp.gmail.com"
dotnet user-secrets set "Email:SmtpPort" "587"
dotnet user-secrets set "Email:UseSsl" "true"
dotnet user-secrets set "Email:Username" "your-account@gmail.com"
dotnet user-secrets set "Email:Password" "your-16-char-app-password"
dotnet user-secrets set "Email:FromAddress" "your-account@gmail.com"
dotnet user-secrets set "Email:FromName" "Nile View Hotel"
```

> **Development Fallback:** When `Email:SmtpHost` is empty/unconfigured in non-Production environments, `SmtpEmailSender` safely logs the simulated email and OTP code to the server console and returns `devOtpCode` in OTP auth responses so local testing works without an external SMTP server. In Production, `SmtpEmailSender` logs a warning instead of sending if `Email:SmtpHost` is not set.

### 2. Apply Database Migrations

```bash
dotnet ef database update --project src/HotelManagement.Api
```

> Startup migrations and demo seeding also run automatically when `"Seed:Enabled": true` (default in `appsettings.json`).

### 3. Run the Application

```bash
dotnet run --project src/HotelManagement.Api
```

- **Web App & API:** `http://localhost:5255` (or `https://localhost:7104`)
- **Swagger UI (Development):** `http://localhost:5255/swagger`
- **Optional VS Code Live Server:** Opening `src/frontend/index.html` on port `5500` (`127.0.0.1:5500` or `localhost:5500`) automatically targets `http://localhost:5255/api`.

## Production Deployment (MonsterASP.NET)

1. Publish the API (this automatically bundles `src/frontend` into the published `wwwroot` directory):

   ```bash
   dotnet publish src/HotelManagement.Api/HotelManagement.Api.csproj -c Release -o ./publish
   ```

2. Configure production secrets on the server via `appsettings.Production.json` (excluded from Git via `.gitignore`) or hosting environment variables:
   - `ConnectionStrings__DefaultConnection`
   - `Jwt__Key` (at least 32 characters)
   - `Cors__AllowedOrigins__0` (your production HTTPS origin)
   - `Seed__Enabled` (`true` on first launch so `DbInitializer` runs EF Core migrations and seeds initial data automatically)
   - `Email__SmtpHost`, `Email__SmtpPort`, `Email__UseSsl`, `Email__Username`, `Email__Password`, `Email__FromAddress`, `Email__FromName` (required in Production so registration OTP and password reset emails are delivered via SMTP)

## Demo Credentials

When seeded via `DbInitializer`, all demo accounts share the password **`Hotel#12345`**:

| Role | Email | Notes |
| --- | --- | --- |
| **Admin** | `admin@nileview.example` | Full dashboard, reservations, rooms, room types, and user management |
| **Receptionist** | `sara@nileview.example` | Dashboard, reservations check-in/out/payments, dining tables, room inventory |
| **Receptionist** | `omar@nileview.example` | Front desk operations account |
| **Guest** | `mona@example.com` | Public browsing, room booking, dining reservations, my-reservations |

## Running Tests

From the repository root:

```bash
dotnet test
```
