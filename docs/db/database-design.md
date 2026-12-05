# Database Design

Owned by **P1** (`T2.02`, Section 5). Schema script is committed at [schema.sql](file:///m:/Project/docs/db/schema.sql).

## Principles
- **5 normalized tables:** `Users`, `RoomTypes`, `Rooms`, `Reservations`, `Payments`.
- **Delete behavior:** All foreign keys use `DeleteBehavior.Restrict` (no cascade deletes).
- **Enums:** Stored as `nvarchar(20)` strings with SQL `CHECK` constraints.
- **Types:** Money uses `decimal(10,2)`, dates use `date` (`DateOnly`), timestamps use `datetime2` (server local time via `IClock`).
- **Availability:** Never stored; computed dynamically from `Reservations` using the overlap rule (`BR-06`).

## Tables & Constraints
1. **Users**
   - `Id` (PK, identity), `FullName` (`nvarchar(100)`), `Email` (`nvarchar(150)`, unique `UX_Users_Email`), `PasswordHash` (`nvarchar(255)`), `Phone` (`nvarchar(20)`, nullable), `Role` (`nvarchar(20)`, `CK_Users_Role`), `IsActive` (`bit`, default `1`), `CreatedAt` (`datetime2`).
2. **RoomTypes**
   - `Id` (PK, identity), `Name` (`nvarchar(60)`, unique `UX_RoomTypes_Name`), `Description` (`nvarchar(500)`, nullable), `PricePerNight` (`decimal(10,2)`, `CK_RoomTypes_PricePerNight > 0`), `MaxGuests` (`int`, `CK_RoomTypes_MaxGuests > 0`), `ImageUrl` (`nvarchar(300)`, nullable), `IsActive` (`bit`, default `1`).
3. **Rooms**
   - `Id` (PK, identity), `RoomNumber` (`nvarchar(10)`, unique `UX_Rooms_RoomNumber`), `Floor` (`int`), `RoomTypeId` (FK -> `RoomTypes`, Restrict, `IX_Rooms_RoomTypeId`), `Status` (`nvarchar(20)`, `CK_Rooms_Status`), `Notes` (`nvarchar(300)`, nullable).
4. **Reservations**
   - `Id` (PK, identity), `ReservationCode` (`nvarchar(20)`, unique `UX_Reservations_ReservationCode`), `GuestUserId` (FK -> `Users`, Restrict, `IX_Reservations_GuestUserId`), `RoomId` (FK -> `Rooms`, Restrict), `CheckInDate` (`date`), `CheckOutDate` (`date`, `CK_Reservations_Dates`), `NumberOfGuests` (`int`, `CK_Reservations_NumberOfGuests > 0`), `NightlyRate` (`decimal(10,2)`), `TotalPrice` (`decimal(10,2)`), `Status` (`nvarchar(20)`, `CK_Reservations_Status`), `Notes` (`nvarchar(300)`, nullable), `CreatedAt` (`datetime2`).
   - Composite indexes: `IX_Reservations_RoomId_Dates (RoomId, CheckInDate, CheckOutDate)` and `IX_Reservations_Status_CheckInDate (Status, CheckInDate)`.
5. **Payments**
   - `Id` (PK, identity), `ReservationId` (FK -> `Reservations`, Restrict, `IX_Payments_ReservationId`), `Amount` (`decimal(10,2)`, `CK_Payments_Amount > 0`), `Method` (`nvarchar(20)`, `CK_Payments_Method`), `PaidAt` (`datetime2`), `RecordedByUserId` (FK -> `Users`, Restrict, `IX_Payments_RecordedByUserId`), `Notes` (`nvarchar(300)`, nullable).
