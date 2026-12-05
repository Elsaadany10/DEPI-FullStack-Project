# API Contract v1 (`contract-v1`)

Authoritative contract for backend and frontend (`T2.01`, Section 6.4).
- JSON property naming: `camelCase`
- Enums: serialized as strings
- Dates: `yyyy-MM-dd` (`DateOnly`), Timestamps: ISO-8601 local (`DateTime`)
- Unified error shape on `400`, `401`, `403`, `404`, `409`, `500`:
  ```json
  { "status": 400, "message": "Validation failed.", "errors": { "field": ["Message."] } }
  ```
  (`errors` is `null` when not field-specific.)

## Endpoint Summary (27 Endpoints)

| # | Method & Path | Access | Success | Main Errors |
|---|---|---|---|---|
| 1 | `POST /api/auth/register` | Public | `201` | `400, 409` |
| 2 | `POST /api/auth/login` | Public | `200` | `400, 401, 403` |
| 3 | `GET /api/auth/me` | `GuestUp` | `200` | `401, 404` |
| 4 | `GET /api/users` (`?role=&isActive=`) | `AdminOnly` | `200` | `401, 403` |
| 5 | `POST /api/users` | `AdminOnly` | `201` | `400, 401, 403, 409` |
| 6 | `PUT /api/users/{id}` | `AdminOnly` | `200` | `400, 401, 403, 404, 409` |
| 7 | `GET /api/room-types` (`?includeInactive=`) | Public (Admin sees inactive) | `200` | — |
| 8 | `GET /api/room-types/{id}` | Public (Admin sees inactive) | `200` | `404` |
| 9 | `POST /api/room-types` | `AdminOnly` | `201` | `400, 401, 403, 409` |
| 10 | `PUT /api/room-types/{id}` | `AdminOnly` | `200` | `400, 401, 403, 404, 409` |
| 11 | `DELETE /api/room-types/{id}` (deactivates) | `AdminOnly` | `204` | `401, 403, 404` |
| 12 | `GET /api/rooms` (`?roomTypeId=&status=`) | `StaffOnly` | `200` | `401, 403` |
| 13 | `GET /api/rooms/{id}` | `StaffOnly` | `200` | `401, 403, 404` |
| 14 | `POST /api/rooms` | `AdminOnly` | `201` | `400, 401, 403, 409` |
| 15 | `PUT /api/rooms/{id}` | `AdminOnly` | `200` | `400, 401, 403, 404, 409` |
| 16 | `DELETE /api/rooms/{id}` | `AdminOnly` | `204` | `401, 403, 404, 409` |
| 17 | `GET /api/availability?checkIn=&checkOut=&guests=` | Public | `200` | `400` |
| 18 | `POST /api/reservations` | `GuestUp` | `201` | `400, 401, 404, 409` |
| 19 | `GET /api/reservations/my` | `GuestUp` | `200` | `401` |
| 20 | `GET /api/reservations` (`?status=&checkInFrom=&checkInTo=&search=`) | `StaffOnly` | `200` | `400, 401, 403` |
| 21 | `GET /api/reservations/{id}` | `GuestUp` (Owner or Staff) | `200` | `401, 403, 404` |
| 22 | `PUT /api/reservations/{id}/cancel` | `GuestUp` (Owner or Staff) | `200` | `400, 401, 403, 404` |
| 23 | `PUT /api/reservations/{id}/check-in` | `StaffOnly` | `200` | `400, 401, 403, 404` |
| 24 | `PUT /api/reservations/{id}/check-out` | `StaffOnly` | `200` | `400, 401, 403, 404` |
| 25 | `POST /api/reservations/{id}/payments` | `StaffOnly` | `201` | `400, 401, 403, 404` |
| 26 | `GET /api/reservations/{id}/payments` | `StaffOnly` | `200` | `401, 403, 404` |
| 27 | `GET /api/dashboard/summary` | `StaffOnly` | `200` | `401, 403` |

## Payload Shapes

### Auth
- `RegisterRequest`: `{ fullName, email, password, phone? }`
- `LoginRequest`: `{ email, password }`
- `AuthResponse`: `{ token, user: UserDto }`

### Users
- `UserDto`: `{ id, fullName, email, phone, role, isActive, createdAt }`
- `CreateStaffRequest`: `{ fullName, email, password, phone?, role }` (`Receptionist` | `Admin`)
- `UpdateUserRequest`: `{ fullName, phone?, role, isActive }`

### RoomTypes
- `RoomTypeDto`: `{ id, name, description, pricePerNight, maxGuests, imageUrl, isActive }`
- `RoomTypeRequest`: `{ name, description?, pricePerNight, maxGuests, imageUrl?, isActive }`

### Rooms
- `RoomDto`: `{ id, roomNumber, floor, roomTypeId, roomTypeName, status, notes }`
- `RoomRequest`: `{ roomNumber, floor, roomTypeId, status, notes? }` (`Available` | `Maintenance`)

### Availability
- `AvailabilityResponse`: `{ checkIn, checkOut, nights, guests, results: AvailableRoomTypeDto[] }`
- `AvailableRoomTypeDto`: `{ roomTypeId, name, description, pricePerNight, maxGuests, imageUrl, availableRooms, totalPrice }`

### Reservations
- `CreateReservationRequest`: `{ roomTypeId, checkInDate, checkOutDate, numberOfGuests, notes? }`
- `ReservationDto`:
  ```json
  {
    "id": 15,
    "reservationCode": "HTL-7K3Q9X",
    "status": "Confirmed",
    "checkInDate": "2030-05-10",
    "checkOutDate": "2030-05-13",
    "nights": 3,
    "numberOfGuests": 2,
    "nightlyRate": 1200.00,
    "totalPrice": 3600.00,
    "totalPaid": 0.00,
    "balance": 3600.00,
    "notes": "Late arrival",
    "createdAt": "2030-04-28T10:20:00",
    "room": { "id": 5, "roomNumber": "201", "floor": 2, "roomTypeName": "Double Room" },
    "guest": { "id": 7, "fullName": "Mona Adel", "email": "mona@example.com", "phone": "0100 000 0005" }
  }
  ```

### Payments
- `CreatePaymentRequest`: `{ amount, method, notes? }` (`Cash` | `Card`)
- `PaymentDto`: `{ id, reservationId, amount, method, paidAt, recordedBy: { id, fullName }, notes }`
- `PaymentListDto`: `{ reservationId, totalPrice, totalPaid, balance, payments: PaymentDto[] }`

### Dashboard
- `DashboardSummaryDto`: `{ today, totalRooms, roomsInMaintenance, roomsAvailableTonight, roomsOccupiedTonight, arrivalsToday, departuresToday, currentlyCheckedIn, upcomingConfirmed, paymentsCollectedToday }`
