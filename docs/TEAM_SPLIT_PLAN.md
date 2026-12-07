# 6-Member Team GitHub Split & Handover Plan

**Project:** Nile View Hotel Management System  
**GitHub Repository:** `https://github.com/Elsaadany10/Hotel-Management-System-Project.git`  
**Live Production URL:** [https://nile-view-hotel.runasp.net](https://nile-view-hotel.runasp.net)  
**Workflow:** Direct sequential commits on `develop` -> Single final Pull Request (`develop` -> `main`)

---

## 1. Prerequisites for Every Member (Run Before First Commit)

1. Clone the target repository (or point an existing clone to the new origin):
   ```bash
   git clone https://github.com/Elsaadany10/Hotel-Management-System-Project.git
   cd Hotel-Management-System-Project
   ```
   *(If updating an existing local repository remote:)*
   ```bash
   git remote set-url origin https://github.com/Elsaadany10/Hotel-Management-System-Project.git
   ```

2. **Configure Git identity to match your GitHub account** so GitHub attributes your commits and contributions properly:
   ```bash
   git config user.name "Your GitHub Name"
   git config user.email "your-github-email@example.com"
   ```

---

## 2. Ownership Matrix (Zero File Overlap)

Every tracked file in the repository is assigned to a single owner, committed sequentially onto `develop` in dependency order (**Member 1 -> Member 2 -> Member 5 -> Member 3 -> Member 4 -> Member 6**):

| Order | Member | Role | Assigned Paths |
| --- | --- | --- | --- |
| **1** | **Member 1** | Team Lead — Core Backend, Security, Data & Cloud *(3 commits)* | `HotelManagement.slnx`, `.gitignore`, `.editorconfig`, `.github/**`, `Program.cs`, `HotelManagement.Api.csproj`, `HotelManagement.Api.http`, `launchSettings.json`, `appsettings.json`, `appsettings.Development.json`, `appsettings.Example.json`, `Common/**`, `Security/**`, `Extensions/**`, `Data/**`, `Models/**`, `Services/**` |
| **2** | **Member 2** | Backend API — Controllers & DTOs | `src/HotelManagement.Api/Controllers/**`, `src/HotelManagement.Api/Dtos/**` |
| **3** | **Member 5** | QA Engineer — Security & Automated Tests | `tests/HotelManagement.Tests/**` (207 xUnit tests + helpers) |
| **4** | **Member 3** | Frontend — Guest Portal, Design System & Shared JS | `src/frontend/css/**`, `src/frontend/assets/**`, `src/frontend/js/shared/**`, public `.html` pages (`index.html`, `rooms.html`, `room-details.html`, `booking.html`, `my-reservations.html`, `login.html`, `register.html`, `styleguide.html`), `src/frontend/js/pages/*.js` |
| **5** | **Member 4** | Frontend — Admin & Front-Desk Portal | `src/frontend/admin/*.html`, `src/frontend/js/pages/admin/*.js` |
| **6** | **Member 6** | Documentation & Presentation Lead | `README.md`, `docs/**` |

---

## 3. Sequential `develop` Workflow & Copy-Paste Git Commands

Follow the exact order below so each push builds cleanly on the previous member's work.

### Step 1 — Member 1 (Team Lead — 3 Commits on `develop`)

Member 1 creates and pushes the `develop` branch with 3 logical commits covering infrastructure/project config, EF Core data & models, and security/services:

```bash
git checkout -b develop

# Commit 1: Solution, CI/CD, API Host, Hosting & Common Middleware
git add HotelManagement.slnx .gitignore .editorconfig .github/ \
  src/HotelManagement.Api/HotelManagement.Api.csproj \
  src/HotelManagement.Api/HotelManagement.Api.http \
  src/HotelManagement.Api/Program.cs \
  src/HotelManagement.Api/Properties/launchSettings.json \
  src/HotelManagement.Api/appsettings.json \
  src/HotelManagement.Api/appsettings.Development.json \
  src/HotelManagement.Api/appsettings.Example.json \
  src/HotelManagement.Api/Common/ \
  src/HotelManagement.Api/Extensions/
git status
git commit -m "chore(core): setup solution, CI workflow, startup pipeline, middleware, and production bundling"

# Commit 2: EF Core Models, Configurations, Migrations & Idempotent Seeder
git add src/HotelManagement.Api/Models/ src/HotelManagement.Api/Data/
git status
git commit -m "feat(data): implement domain models, EF Core configurations, migrations, and idempotent DbInitializer"

# Commit 3: JWT Security & Business Services Layer
git add src/HotelManagement.Api/Security/ src/HotelManagement.Api/Services/
git status
git commit -m "feat(services): implement JWT security policies and core hotel/dining business services"

git push -u origin develop
```

---

### Step 2 — Member 2 (Backend API — Controllers & DTOs)

```bash
git checkout develop && git pull origin develop

git add src/HotelManagement.Api/Controllers/ src/HotelManagement.Api/Dtos/
git status
git commit -m "feat(api): add REST controllers and request/response DTOs for rooms, bookings, dining, payments, and users"
git push origin develop
```

---

### Step 3 — Member 5 (QA & Automated Tests)

*(Pushed right after Controllers & DTOs so `dotnet test` verifies all 207 tests compile and pass immediately on `develop`.)*

```bash
git checkout develop && git pull origin develop

git add tests/
git status
git commit -m "test: add 207 unit and RBAC security tests covering services and controller policies"
git push origin develop
```

---

### Step 4 — Member 3 (Guest Frontend UI, Bilingual Engine & Custom Date Picker)

```bash
git checkout develop && git pull origin develop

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
git push origin develop
```

---

### Step 5 — Member 4 (Admin & Front-Desk Operations UI)

```bash
git checkout develop && git pull origin develop

git add src/frontend/admin/ src/frontend/js/pages/admin/
git status
git commit -m "feat(admin): implement bilingual operations dashboard, reservations, dining management, rooms, and user controls"
git push origin develop
```

---

### Step 6 — Member 6 (Documentation & Presentation)

```bash
git checkout develop && git pull origin develop

git add README.md docs/
git status
git commit -m "docs: add technical documentation, 6-member split plan, and 12-slide presentation outline"
git push origin develop
```

---

## 4. Final Pull Request (`develop` -> `main`)

Once Member 6 finishes pushing to `develop`:
1. Open a **single Pull Request** on GitHub (`https://github.com/Elsaadany10/Hotel-Management-System-Project/pulls`) from **`develop` -> `main`**.
2. Wait for the **CI workflow** (`.github/workflows/ci.yml`) to pass `dotnet restore`, `dotnet build --no-restore`, and `dotnet test --no-build` (207 passing tests).
3. Merge the Pull Request into `main`.

---

## 5. Security & Secrets Verification Before Every Push

`.gitignore` strictly excludes deployment credentials and local IDE/build artifacts:
- `**/appsettings.Production.json` — excludes production SQL Server connection strings and JWT keys
- `*.pubxml` and `*.user` — excludes Visual Studio WebDeploy/FTP publish profiles (`src/HotelManagement.Api/Properties/PublishProfiles/*.pubxml*`)
- `bin/`, `obj/`, `.vs/`, `.vscode/`, `TestResults/`

Run this check before committing to confirm secrets are ignored and unstaged:

```bash
git status
git check-ignore -v \
  src/HotelManagement.Api/appsettings.Production.json \
  src/HotelManagement.Api/Properties/PublishProfiles/site115103-WebDeploy.pubxml \
  src/HotelManagement.Api/Properties/PublishProfiles/site115103-WebDeploy.pubxml.user
```

Never run `git add -A` when local scratch files (such as `tree.txt`) exist in the working directory; always stage only your assigned paths above.
