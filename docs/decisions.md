# Decision Log

Maintained by **P1 (Team Leader)** (`T1.12`, `T5.10`).

## 1. Scope Freeze (MVP)
- **MVP (must ship):** Authentication (`register`, `login`, `me`, client `logout`), Admin CRUD for room types (soft-deactivation only) and rooms (`Available` / `Maintenance`, delete protection), public browse & availability search, Guest booking with automatic room assignment and `SemaphoreSlim` double-booking lock, Guest view/cancel own reservations, Staff reservation filters, check-in, check-out, cancel, manual payments, Admin user/staff management, role-aware frontend, and Staff dashboard with today's counts.
- **Out of scope:** Online payment gateway, email/SMS notifications, chat, AI features, multi-hotel support, file upload (uses `imageUrl`), guest reviews.
- **Optional features (`T5.10`):** **None** — team prioritizes a polished, fully tested MVP.

## 2. Instructor Approvals (`A20`)
- Project idea (**Hotel Management System — Nile View Hotel**) approved by instructor.
- **Bootstrap 5** (`5.3.3`, pinned local copy in `src/frontend/assets/vendor/bootstrap/`, unmodified) approved by instructor.

## 3. Confirmed Assumptions (`A1`–`A22`)
- **A1 (Version note):** Target framework updated to **.NET 10 / EF Core 10** (`net10.0` in `.csproj` and `.github/workflows/ci.yml`) to match the team's installed SDK.
- **A2:** Each member runs SQL Server LocalDB or Express locally.
- **A3:** Single hotel, single currency (`EGP`), single server local time via `IClock`.
- **A4:** Single API instance; in-process `SemaphoreSlim` booking lock (known limitation documented for README/presentation).
- **A5:** Role hierarchy via policies (`GuestUp`, `StaffOnly`, `AdminOnly`).
- **A6:** Guests cancel own `Confirmed` reservation only strictly before check-in date; Staff can cancel any `Confirmed` reservation.
- **A7:** Check-in allowed when `today >= checkInDate && today < checkOutDate`.
- **A8:** Early check-out allowed without price change; freed dates become bookable.
- **A9:** Manual payments recorded by Staff only; no refund logic on cancellation.
- **A10:** Password >= 8 chars with letter and digit; email trimmed and lower-cased.
- **A11:** Deactivated users cannot log in; existing JWTs remain valid until expiry.
- **A12:** Admin cannot self-deactivate or self-demote; Guest and Staff roles cannot be converted between each other.
- **A13:** Room cannot enter `Maintenance` if an active (`Confirmed`/`CheckedIn`) reservation ends after today (`409`).
- **A14:** Frontend served via VS Code Live Server on port `5500`; API runs on `http://localhost:5255`.
- **A15:** Bootstrap `5.3.3` local copy only; no CDN, icon fonts, or web fonts.
- **A16:** Lowest free room number assigned; reservation code format `HTL-XXXXXX` (excluding `0, O, 1, I`).
- **A17:** Check-out allowed with unpaid balance; payments allowed after check-out.
- **A18–A19:** List endpoints return all matching rows; a guest may hold multiple/overlapping reservations.
- **A21:** Payment amounts allow at most 2 decimal places (`400` otherwise).
- **A22:** JWT stored in `localStorage`; frontend never inserts untrusted text into `innerHTML` unescaped.
