# Nile View Hotel — Postman Collection & Environment

This folder contains the Postman v2.1 collection and environment covering all **9 controllers** and **41 REST endpoints** of the Nile View Hotel Management API.

- [Nile_View_Hotel.postman_collection.json](./Nile_View_Hotel.postman_collection.json)
- [Nile_View_Hotel.postman_environment.json](./Nile_View_Hotel.postman_environment.json)

---

## 1. Import into Postman

1. Open Postman and click **Import** (top left).
2. Drag and drop both `Nile_View_Hotel.postman_collection.json` and `Nile_View_Hotel.postman_environment.json` into the import modal.
3. In the top-right Environment selector, choose **Nile View Hotel — Environment**.

---

## 2. Configure Target Server (`baseUrl`)

Update the `baseUrl` variable in the active environment depending on where you are testing:

| Target | `baseUrl` Value | Notes |
| --- | --- | --- |
| **Local API (HTTP)** | `http://localhost:5255` | Default value in the environment file (`dotnet run --project src/HotelManagement.Api`) |
| **Local API (HTTPS)** | `https://localhost:7104` | Use when running the `https` launch profile |
| **Live Production** | `https://nile-view-hotel.runasp.net` | Deployed MonsterASP.NET instance |

> **Security Note:** No real passwords, SMTP credentials, or JWTs are committed in these files. Replace placeholder passwords (`<seed-demo-password>`, `<your-password-8plus-alphanumeric>`, etc.) in request bodies before sending.

---

## 3. Authentication & Auto-Populated Variables

- Collection requests inherit **Bearer Token** auth (`{{token}}`), while public endpoints (`register`, `verify-email`, `login`, `forgot-password`, `availability`, `GET /api/room-types`) are set to `No Auth`.
- Admin-only requests (`RoomTypes` write, `Rooms` write, `Users` CRUD) explicitly reference `{{adminToken}}` so you can keep both a Guest/Receptionist `{{token}}` and an `{{adminToken}}` active at the same time.
- Built-in Postman **Tests** scripts automatically save:
  - `token` and `guestToken` / `receptionistToken` / `adminToken` on `200 OK` login or email verification.
  - `otpCode` when `devOtpCode` is returned in Development mode (`Email:SmtpHost` unconfigured).
  - `roomTypeId`, `roomId`, `reservationId`, `diningReservationId`, and `userId` on `201 Created`.

---

## 4. Suggested Test Sequence

1. **Authenticate:** Run **01. Auth, OTP & Password -> Login — Admin** (and/or **Login — Guest** / **Login — Receptionist**) using your seeded account password.
2. **Public Discovery:** Run **02. Availability -> Search Room Availability** and **03. Room Types -> List Room Types**.
3. **Guest Flows:** Run **05. Room Reservations -> Create Reservation**, **Get My Reservations**, and **07. Dining Reservations -> Create Dining Reservation**.
4. **Staff Front Desk:** Switch `{{token}}` via **Login — Receptionist** and run **08. Operations Dashboard -> Get Dashboard Summary**, **05. Room Reservations -> Check-In Reservation**, and **06. Payments -> Record Payment**.
5. **Admin Governance:** Run **03. Room Types**, **04. Rooms**, and **09. Users** endpoints (`List Users`, `Create Staff User`, `Update User`, `Delete User`).
