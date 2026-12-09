# Nile View Hotel Management System — 12-Slide DEPI Presentation & Speaker Script

**Live Production Demo:** [https://nile-view-hotel.runasp.net](https://nile-view-hotel.runasp.net)  
**Team Size:** 6 Members (2 slides per member · ~10–12 minutes total + live demo)

---

## Slide Allocation Summary

| Slides | Speaker | Focus Area |
| --- | --- | --- |
| **Slides 1–2** | **Member 1 (Team Lead)** | Project Vision, Architecture & Cloud Deployment |
| **Slides 3–4** | **Member 2 (Backend API)** | Database Design, Domain Rules & REST API Contract |
| **Slides 5–6** | **Member 3 (Guest Frontend)** | Luxury Guest Portal, Bilingual RTL/LTR & Date Picker |
| **Slides 7–8** | **Member 4 (Admin Frontend)** | Operations Dashboard & Front-Desk / Dining Workflows |
| **Slides 9–10** | **Member 5 (QA & Security)** | JWT RBAC Security, 207 Automated Tests & CI |
| **Slides 11–12** | **Member 6 (Docs & Demo Lead)** | Live Demo Walkthrough & Closing / Q&A |

---

## Slide 1 — Title & Problem Statement *(Member 1 — Team Lead)*

- **On-Slide Content:**
  - **Nile View Hotel Management System** — 5-Star Hospitality & Operations Platform
  - Live Production URL: `https://nile-view-hotel.runasp.net`
  - **Problem:** Fragmented room bookings, manual double-booking risks, disconnected restaurant reservations, and single-language guest portals.
  - **Solution:** Unified full-stack platform serving guests (EN/AR) and hotel staff (Receptionists & Admins) from a single cohesive system.
- **Visual Suggestion:** Hero screenshot of `https://nile-view-hotel.runasp.net` showing the navy/gold theme and booking bar, plus a small QR code or URL badge.
- **Speaker Script:**
  > "Good morning, esteemed DEPI evaluation panel. We are excited to present the **Nile View Hotel Management System**, a full-stack hospitality platform already deployed live at `nile-view-hotel.runasp.net`. Many mid-size hotels struggle with disconnected spreadsheets for room availability, front-desk check-ins, payments, and dining tables. Our goal was to build a single, production-ready system that delivers a 5-star bilingual booking experience for guests while giving receptionists and administrators real-time operational control."

---

## Slide 2 — System Architecture & Production Deployment *(Member 1 — Team Lead)*

- **On-Slide Content:**
  - **Backend:** ASP.NET Core 10 Web API, EF Core 10, SQL Server, Global `ExceptionMiddleware`, `IClock` abstraction
  - **Clean Separation:** `src/HotelManagement.Api` & `src/frontend` with zero `wwwroot` duplication in Git
  - **Smart Publish & Startup:** `PhysicalFileProvider` in dev, `LinkBase="wwwroot"` on `dotnet publish`, automatic `MigrateAsync()` + idempotent `DbInitializer` on MonsterASP.NET
- **Visual Suggestion:** Clean 4-layer architecture diagram (`Browser UI` -> `ASP.NET Core Middleware & Static Hosting` -> `Controllers & Services` -> `EF Core & SQL Server`).
- **Speaker Script:**
  > "From an engineering standpoint, we built the backend on ASP.NET Core 10 and SQL Server using clean separation of concerns: middleware, controllers, services, and EF Core configurations. A key highlight is our zero-duplication hosting setup: locally, `Program.cs` serves `src/frontend` directly through `PhysicalFileProvider`; when publishing to MonsterASP.NET, MSBuild automatically bundles the frontend into `wwwroot` without polluting source control. On first boot in production, EF Core runs migrations and idempotent seeding automatically, while secrets stay strictly outside Git."

---

## Slide 3 — Database Schema & Domain Integrity *(Member 2 — Backend API)*

- **On-Slide Content:**
  - **6 Core Tables:** `Users`, `RoomTypes`, `Rooms`, `Reservations`, `Payments`, `DiningReservations`
  - **Business Rules Enforced in Code & DB:**
    - Zero overlapping room bookings (`Confirmed` / `CheckedIn`)
    - Unique booking codes (`HTL-...` for rooms, `DIN-...` for dining)
    - Overpayment prevention (`amount <= remaining balance`)
    - Soft-deactivation for room types & user accounts to preserve audit history
- **Visual Suggestion:** Entity-Relationship Diagram (ERD) showing relationships between `Users`, `RoomTypes`, `Rooms`, `Reservations`, `Payments`, and `DiningReservations`.
- **Speaker Script:**
  > "Moving to the data layer, our SQL Server schema models six core entities managed via EF Core migrations. Beyond foreign-key integrity, our `BookingRules` and `PaymentService` enforce strict hotel invariants: check-out must follow check-in with a 30-night cap, room occupancy checks prevent double-booking across overlapping date ranges, and recorded payments cannot exceed the reservation balance. Room types and users use soft deactivation so historical financial records remain intact."

---

## Slide 4 — REST API Design & Unified Error Contract *(Member 2 — Backend API)*

- **On-Slide Content:**
  - **9 REST Controllers:** `Auth`, `Availability`, `RoomTypes`, `Rooms`, `Reservations`, `Payments`, `DiningReservations`, `Dashboard`, `Users`
  - **Unified Validation & Error JSON (`ErrorResponse`):** `{ status, message, errors }` across `400`, `401`, `403`, `404`, `409`
  - **DTO Isolation:** Strict request/response DTOs separate API contracts from EF Core entities
- **Visual Suggestion:** Swagger UI screenshot or endpoint summary table grouped by Public (`AllowAnonymous`), Guest (`GuestUp`), Staff (`StaffOnly`), and Admin (`AdminOnly`).
- **Speaker Script:**
  > "All backend functionality is exposed across nine REST controllers with dedicated request and response DTOs—never leaking database entities or password hashes. Every validation failure or domain exception—whether a `409 Conflict` from a double booking or a `400` validation error—is normalized by `ExceptionMiddleware` into one predictable JSON structure, allowing the frontend to highlight exact form fields automatically."

---

## Slide 5 — Luxury Guest Experience & Dining Integration *(Member 3 — Guest Frontend)*

- **On-Slide Content:**
  - **Public Journey:** Hero Availability Bar -> Rooms Catalog -> Room Details -> Instant Booking (`booking.html`) -> My Reservations
  - **Hospitality Sections:** *Hotel Info & Amenities* (Spa, Infinity Pool, Concierge, Airport Transfer) + *Dining & Gastronomy* (`Al-Nile Terrace`, `Lotus Rooftop Lounge`, `Corniche Artisan Café`)
  - **Full Persistence:** Both room bookings and dining table bookings persist in SQL Server and sync across Guest and Staff portals
- **Visual Suggestion:** Side-by-side screenshots of the Home hero booking bar and the 3 Dining cards with curated menus.
- **Speaker Script:**
  > "On the guest-facing side, we designed a 5-star hospitality UI using a navy, warm gold, and ivory palette. Guests can search live availability, inspect room capacities and total stay pricing, and confirm reservations in seconds. We also built an integrated Dining & Gastronomy section where visitors can browse venue menus and book tables that persist directly in the database and appear immediately in both the guest's `My Reservations` page and the staff portal."

---

## Slide 6 — Bilingual EN/AR Engine & Custom Date Picker *(Member 3 — Guest Frontend)*

- **On-Slide Content:**
  - **100% Bilingual Coverage:** 425 synchronized translation keys in `i18n.js`
  - **Dynamic RTL/LTR Switching:** Automatically updates `lang` & `dir`, swaps Bootstrap LTR/RTL stylesheets, adjusts fonts (`Playfair Display`/`Plus Jakarta Sans` <-> `Cairo`/`Tajawal`), and localizes dates, currency (`EGP` / `ج.م`), and `<title>` tags
  - **Custom Date-Range Picker (`date-picker.js`):** Dual-month range selection, live night-count badge, past-date blocking, and 30-night validation
- **Visual Suggestion:** Split comparison showing `index.html` in English (LTR) vs. Arabic (RTL) with the dual-month date picker open.
- **Speaker Script:**
  > "A standout frontend feature is our zero-reload bilingual engine. Clicking `EN | عربي` switches document direction, swaps Bootstrap LTR and RTL CSS, updates typography to `Cairo` and `Tajawal`, and re-renders every label, room category, status pill, and currency across 425 translation keys. We also replaced native HTML date inputs with a custom luxury date-range picker component supporting dual-month navigation, live night badges, and RTL layout."

---

## Slide 7 — Admin Operations Dashboard *(Member 4 — Admin Frontend)*

- **On-Slide Content:**
  - **2-Row KPI Grid:**
    - *Daily Front Desk & Revenue:* Arrivals Today, Departures Today, Currently Checked In, Payments Collected Today
    - *Room Inventory:* Available, Occupied, Maintenance, Total Rooms + Occupancy Rate `%` progress bar
  - **Clickable Metrics & High-Contrast Shortcuts:** Every KPI card links straight to the corresponding filtered operational view
- **Visual Suggestion:** Screenshot of `admin/dashboard.html` showing the 2x4 KPI cards, Occupancy progress bar, and unified shortcut buttons.
- **Speaker Script:**
  > "For hotel management, the Operations Dashboard transforms raw counts into an actionable control center. The KPI grid is organized into Front Desk & Revenue on the top row and Room Inventory on the bottom row, complete with a live Occupancy Rate bar and soft tinted status icons. Every metric card is clickable—selecting `Rooms in Maintenance` or `Arrivals Today` opens the exact pre-filtered operational page in one click."

---

## Slide 8 — Actionable Front-Desk, Dining & Inventory Workflows *(Member 4 — Admin Frontend)*

- **On-Slide Content:**
  - **Today's Activity Panel:** Live Arrivals & Departures table with one-click `Check in` / `Check out`, plus a Room Status Breakdown bar and Today's Dining bookings
  - **Reservations & Payments (`reservations.html`):** Tabbed Room & Dining management, multi-criteria filtering, and payment ledger modal (`Cash` / `Card`)
  - **Role-Aware Admin Pages:** `rooms.html`, `room-types.html`, and `users.html` enforce clean UI permissions (`Receptionist` vs. `Admin`)
- **Visual Suggestion:** Screenshot of Today's Activity panel alongside the Reservation Details & Payment modal.
- **Speaker Script:**
  > "Directly below the KPIs, staff see Today's Arrivals and Departures with one-click check-in and check-out actions, alongside a visual room breakdown bar and today's dining bookings. In the Reservations module, receptionists can switch between room and dining tabs, record partial or full payments, and track remaining balances, while administrators manage room categories, room inventory, and staff accounts—all fully translated in both English and Arabic."

---

## Slide 9 — JWT Security & Role-Based Access Control *(Member 5 — QA & Security)*

- **On-Slide Content:**
  - **JWT Bearer Authentication:** HMAC-SHA256 tokens validated on Issuer, Audience, Lifetime, and Signing Key (`32+` chars fail-fast at startup)
  - **3 Authorization Policies:** `GuestUp`, `StaffOnly`, `AdminOnly`
  - **Defense in Depth:** Password complexity enforcement, account active checks (`IsActive`), ownership enforcement on guest endpoints, and zero inline event handlers (`onclick`) / `escapeHtml` XSS protection on the frontend
- **Visual Suggestion:** Permission matrix table mapping all 3 roles (`Guest`, `Receptionist`, `Admin`) against endpoints and UI pages.
- **Speaker Script:**
  > "Security is enforced at every layer. Passwords are salted and hashed with ASP.NET Core's `PasswordHasher`, and startup validation prevents the API from booting without a strong 32-plus-character JWT signing key. Endpoints use explicit policy attributes—`GuestUp`, `StaffOnly`, and `AdminOnly`—backed by service-layer ownership checks so guests can only view or cancel their own bookings. On the frontend, all dynamic HTML is escaped via `escapeHtml` and no inline event handlers are used."

---

## Slide 10 — Automated Testing & GitHub Actions CI *(Member 5 — QA & Security)*

- **On-Slide Content:**
  - **207 Passing xUnit Tests (`HotelManagement.Tests`):**
    - Security tests: `AuthorizationAttributesTests` & `JwtTokenServiceTests`
    - Service tests: Auth, Availability, BookingRules, Reservation lifecycle (Create/Query/Cancel/CheckIn/CheckOut), Payments, Dining, Rooms, RoomTypes, Users, Dashboard
  - **CI Pipeline (`.github/workflows/ci.yml`):** Automated restore, build, and `dotnet test` gate on every pull request to `develop` or `main`
- **Visual Suggestion:** Terminal output showing `Passed! - Failed: 0, Passed: 207, Skipped: 0, Total: 207` alongside the GitHub Actions CI workflow flow.
- **Speaker Script:**
  > "Reliability is backed by 207 automated xUnit tests covering every business service, edge case, and controller authorization attribute. Using `FakeClock` and isolated test databases, we verify overlap conflicts, balance validations, status transitions, and security policies deterministically in under three seconds. Every pull request into `develop` or `main` triggers our GitHub Actions CI pipeline to build and run all 207 tests automatically."

---

## Slide 11 — Live Production Demo Walkthrough *(Member 6 — Docs & Demo Lead)*

- **On-Slide Content:**
  - **Live URL:** `https://nile-view-hotel.runasp.net`
  - **End-to-End Flow:**
    1. Public Home & `EN | عربي` RTL toggle
    2. Custom Date Picker availability search & room booking (`mona@example.com` / `Hotel#12345`)
    3. Dining table booking & `My Reservations` verification
    4. Admin Dashboard (`admin@nileview.example` / `Hotel#12345`), Check-in, Payment recording, & Dining status update
- **Visual Suggestion:** 4-step numbered demo flow banner with QR/link to `https://nile-view-hotel.runasp.net`.
- **Speaker Script *(while clicking live on screen)*:**
  > "Now let's walk through the live deployment at `nile-view-hotel.runasp.net`. First, on the home page, we can toggle seamlessly between English and Arabic—notice the entire layout, navigation, typography, and custom date picker adapt immediately to RTL. Let's pick dates for a 2-night stay, browse available suites, and also reserve a dinner table at Al-Nile Terrace. Next, signing in as Guest `mona@example.com`, both the room and dining bookings appear in My Reservations. Finally, signing in as Admin `admin@nileview.example`, the Operations Dashboard reflects live occupancy, Today's Activity lets us check the guest in and record a payment, and the Reservations dining tab lets staff seat or complete the dinner booking in real time."

---

## Slide 12 — Key Achievements, Team Collaboration & Q&A *(Member 6 — Docs & Demo Lead)*

- **On-Slide Content:**
  - **Complete Delivery:** Full-stack ASP.NET Core 10 + SQL Server + Bilingual EN/AR Frontend
  - **Quality Metrics:** 207/207 passing tests, GitHub Actions CI, clean 6-member repository structure & documentation (`README.md`, `docs/`)
  - **Live & Ready:** Deployed at `https://nile-view-hotel.runasp.net` with secure secret management
  - **Thank You — Questions & Discussion**
- **Visual Suggestion:** Clean summary card with 4 KPI highlights (`6` Entities · `9` API Controllers · `425` Bilingual Keys · `207` Passing Tests) + Live URL.
- **Speaker Script:**
  > "To summarize, our six-member team delivered a cohesive, production-deployed Hotel Management System combining a strongly tested ASP.NET Core 10 API, normalized SQL Server schema, bilingual RTL/LTR guest portal, and actionable front-desk dashboard—supported by full documentation and clean GitHub security practices. Thank you for your time and attention; we welcome any questions from the evaluation panel."

---

## Live Demo Quick-Reference Card (For Presenters)

- **URL:** `https://nile-view-hotel.runasp.net`
- **Password for all seeded demo accounts:** `Hotel#12345`
  - **Admin:** `admin@nileview.example`
  - **Receptionist:** `sara@nileview.example`
  - **Guest:** `mona@example.com`
- **Backup Local Command (if needed offline):** `dotnet run --project src/HotelManagement.Api` -> `http://localhost:5255`
