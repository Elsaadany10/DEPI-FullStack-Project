# 6-Member Team GitHub Split & Handover Plan

**Project:** Nile View Hotel Management System  
**Live Production URL:** [https://nile-view-hotel.runasp.net](https://nile-view-hotel.runasp.net)  
**Base Branch:** `develop` (merged into `main` for final release)

---

## 1. Ownership Matrix (Zero File Overlap)

Every tracked file in the repository is assigned to a single owner so all 6 team members can commit cleanly on feature branches and merge into `develop` without merge conflicts.

| Member | Role | Primary Ownership |
| --- | --- | --- |
| **Member 1** | Team Lead — Core Backend, Security, Data & Cloud | `HotelManagement.slnx`, `.gitignore`, `.editorconfig`, `.github/**`, `Program.cs`, `HotelManagement.Api.csproj`, `appsettings*.json` (non-secret), `Common/**`, `Security/**`, `Extensions/**`, `Data/**`, `Models/**`, `Services/**`, MonsterASP.NET deployment |
| **Member 2** | Backend API — Controllers & Contracts | `src/HotelManagement.Api/Controllers/**`, `src/HotelManagement.Api/Dtos/**` |
| **Member 3** | Frontend — Guest Portal, Design System & Shared JS | `src/frontend/css/**`, `src/frontend/assets/**`, `src/frontend/js/shared/**`, public HTML pages (`index.html`, `rooms.html`, `room-details.html`, `booking.html`, `my-reservations.html`, `login.html`, `register.html`, `styleguide.html`), `src/frontend/js/pages/*.js` |
| **Member 4** | Frontend — Admin & Front-Desk Portal | `src/frontend/admin/*.html`, `src/frontend/js/pages/admin/*.js` |
| **Member 5** | QA Engineer — Security & Automated Testing | `tests/HotelManagement.Tests/**` (207 xUnit tests + helpers) |
| **Member 6** | Documentation & Presentation Lead | `README.md`, `docs/**` |

---

## 2. Exact File Assignments & Copy-Paste Git Commands

> **Prerequisite for every member:** Clone the repository, ensure you are synced with `origin/develop`, and verify secrets are never staged.

### Member 1 — Team Lead (Core Backend, Data, Security, Services, CI/CD & Cloud)

**Assigned Paths:**
- `HotelManagement.slnx`, `.gitignore`, `.editorconfig`
- `.github/workflows/ci.yml`, `.github/pull_request_template.md`, `.github/ISSUE_TEMPLATE/`
- `src/HotelManagement.Api/HotelManagement.Api.csproj`, `src/HotelManagement.Api/HotelManagement.Api.http`, `src/HotelManagement.Api/Program.cs`, `src/HotelManagement.Api/Properties/launchSettings.json`
- `src/HotelManagement.Api/appsettings.json`, `src/HotelManagement.Api/appsettings.Development.json`, `src/HotelManagement.Api/appsettings.Example.json`
- `src/HotelManagement.Api/Common/`
- `src/HotelManagement.Api/Security/`
- `src/HotelManagement.Api/Extensions/`
- `src/HotelManagement.Api/Data/`
- `src/HotelManagement.Api/Models/`
- `src/HotelManagement.Api/Services/`

**Git Commands:**
```bash
git checkout -b feat/core-backend-data-deploy
git add HotelManagement.slnx .gitignore .editorconfig .github/ \
  src/HotelManagement.Api/HotelManagement.Api.csproj \
  src/HotelManagement.Api/HotelManagement.Api.http \
  src/HotelManagement.Api/Program.cs \
  src/HotelManagement.Api/Properties/launchSettings.json \
  src/HotelManagement.Api/appsettings.json \
  src/HotelManagement.Api/appsettings.Development.json \
  src/HotelManagement.Api/appsettings.Example.json \
  src/HotelManagement.Api/Common/ \
  src/HotelManagement.Api/Security/ \
  src/HotelManagement.Api/Extensions/ \
  src/HotelManagement.Api/Data/ \
  src/HotelManagement.Api/Models/ \
  src/HotelManagement.Api/Services/
git status
git commit -m "feat(core): implement domain models, EF Core data layer, JWT security, business services, and deployment config"
git push -u origin feat/core-backend-data-deploy
```

---

### Member 2 — Backend API (Controllers & DTOs)

**Assigned Paths:**
- `src/HotelManagement.Api/Controllers/AuthController.cs`
- `src/HotelManagement.Api/Controllers/AvailabilityController.cs`
- `src/HotelManagement.Api/Controllers/DashboardController.cs`
- `src/HotelManagement.Api/Controllers/DiningReservationsController.cs`
- `src/HotelManagement.Api/Controllers/PaymentsController.cs`
- `src/HotelManagement.Api/Controllers/ReservationsController.cs`
- `src/HotelManagement.Api/Controllers/RoomTypesController.cs`
- `src/HotelManagement.Api/Controllers/RoomsController.cs`
- `src/HotelManagement.Api/Controllers/UsersController.cs`
- `src/HotelManagement.Api/Dtos/` (`Auth/`, `Availability/`, `Common/`, `Dashboard/`, `Dining/`, `Payments/`, `Reservations/`, `RoomTypes/`, `Rooms/`, `Users/`)

**Git Commands:**
```bash
git checkout -b feat/api-controllers-dtos
git add src/HotelManagement.Api/Controllers/ src/HotelManagement.Api/Dtos/
git status
git commit -m "feat(api): add REST controllers and request/response DTOs for bookings, dining, payments, and admin management"
git push -u origin feat/api-controllers-dtos
```

---

### Member 3 — Guest Frontend UI, Bilingual Engine & Custom Date Picker

**Assigned Paths:**
- `src/frontend/css/theme.css`
- `src/frontend/assets/` (`img/rooms/`, `img/dining/`, `vendor/bootstrap/`)
- `src/frontend/js/shared/` (`api.js`, `auth.js`, `config.js`, `date-picker.js`, `i18n.js`, `layout.js`, `ui.js`)
- `src/frontend/index.html`, `src/frontend/rooms.html`, `src/frontend/room-details.html`, `src/frontend/booking.html`, `src/frontend/my-reservations.html`, `src/frontend/login.html`, `src/frontend/register.html`, `src/frontend/styleguide.html`
- `src/frontend/js/pages/index.js`, `src/frontend/js/pages/rooms.js`, `src/frontend/js/pages/room-details.js`, `src/frontend/js/pages/booking.js`, `src/frontend/js/pages/my-reservations.js`, `src/frontend/js/pages/login.js`, `src/frontend/js/pages/register.js`

**Git Commands:**
```bash
git checkout -b feat/guest-frontend-bilingual-ui
git add src/frontend/css/ src/frontend/assets/ src/frontend/js/shared/ \
  src/frontend/index.html src/frontend/rooms.html src/frontend/room-details.html \
  src/frontend/booking.html src/frontend/my-reservations.html src/frontend/login.html \
  src/frontend/register.html src/frontend/styleguide.html \
  src/frontend/js/pages/index.js src/frontend/js/pages/rooms.js \
  src/frontend/js/pages/room-details.js src/frontend/js/pages/booking.js \
  src/frontend/js/pages/my-reservations.js src/frontend/js/pages/login.js \
  src/frontend/js/pages/register.js
git status
git commit -m "feat(frontend): build bilingual EN/AR guest portal, dining booking UI, and custom date-range picker"
git push -u origin feat/guest-frontend-bilingual-ui
```

---

### Member 4 — Admin & Front-Desk Operations UI

**Assigned Paths:**
- `src/frontend/admin/dashboard.html`
- `src/frontend/admin/reservations.html`
- `src/frontend/admin/room-types.html`
- `src/frontend/admin/rooms.html`
- `src/frontend/admin/users.html`
- `src/frontend/js/pages/admin/dashboard.js`
- `src/frontend/js/pages/admin/reservations.js`
- `src/frontend/js/pages/admin/room-types.js`
- `src/frontend/js/pages/admin/rooms.js`
- `src/frontend/js/pages/admin/users.js`

**Git Commands:**
```bash
git checkout -b feat/admin-operations-dashboard
git add src/frontend/admin/ src/frontend/js/pages/admin/
git status
git commit -m "feat(admin): implement bilingual operations dashboard, reservations, dining management, rooms, and user controls"
git push -u origin feat/admin-operations-dashboard
```

---

### Member 5 — Automated Tests (`tests/`)

**Assigned Paths:**
- `tests/HotelManagement.Tests/HotelManagement.Tests.csproj`
- `tests/HotelManagement.Tests/TestHelpers/` (`FakeClock.cs`, `TestData.cs`, `TestDb.cs`)
- `tests/HotelManagement.Tests/Security/` (`AuthorizationAttributesTests.cs`, `JwtTokenServiceTests.cs`)
- `tests/HotelManagement.Tests/Services/` (`Auth/`, `Availability/`, `Dashboard/`, `Dining/`, `Payments/`, `Reservations/`, `RoomTypes/`, `Rooms/`, `Users/`)

**Git Commands:**
```bash
git checkout -b test/automated-unit-security-suite
git add tests/
git status
git commit -m "test: add 207 unit and RBAC security tests covering all services and controllers"
git push -u origin test/automated-unit-security-suite
```

---

### Member 6 — Documentation & Evaluation Materials

**Assigned Paths:**
- `README.md`
- `docs/` (`api-contract.md`, `decisions.md`, `TEAM_SPLIT_PLAN.md`, `PROJECT_DOCUMENTATION.md`, `PRESENTATION_OUTLINE.md`, `db/`, `design/`, `frontend/`, `testing/`)

**Git Commands:**
```bash
git checkout -b docs/project-handover-presentation
git add README.md docs/
git status
git commit -m "docs: add technical documentation, 6-member split plan, and 12-slide presentation script"
git push -u origin docs/project-handover-presentation
```

---

## 3. Recommended PR Merge Order

Merge pull requests into `develop` in dependency order so GitHub Actions CI (`.github/workflows/ci.yml`) stays green at every step:

1. **Member 1** (`feat/core-backend-data-deploy`)
2. **Member 2** (`feat/api-controllers-dtos`)
3. **Member 5** (`test/automated-unit-security-suite`) — verifies full solution compiles and all 207 tests pass on CI
4. **Member 3** (`feat/guest-frontend-bilingual-ui`)
5. **Member 4** (`feat/admin-operations-dashboard`)
6. **Member 6** (`docs/project-handover-presentation`)

After all PRs are merged into `develop`, open a release PR from `develop` -> `main`.

---

## 4. Security & Secrets Verification Before Pushing

`.gitignore` strictly excludes sensitive local/deployment files:
- `**/appsettings.Production.json` (line 486) — keeps production SQL Server connection strings and JWT signing keys off GitHub
- `*.pubxml` (line 195) & `*.user` (line 12) — keeps Visual Studio WebDeploy/FTP publish credentials (`src/HotelManagement.Api/Properties/PublishProfiles/*.pubxml*`) off GitHub
- `bin/`, `obj/`, `.vs/`, `.vscode/`, `TestResults/`

Run this check before any `git commit` or `git push`:

```bash
git status
git check-ignore -v \
  src/HotelManagement.Api/appsettings.Production.json \
  src/HotelManagement.Api/Properties/PublishProfiles/site115103-WebDeploy.pubxml \
  src/HotelManagement.Api/Properties/PublishProfiles/site115103-WebDeploy.pubxml.user
```

Never use `git add -A` if you have unreviewed local scratch files (`tree.txt` or `.env`); prefer the explicit paths above and always review `git status` before committing.
