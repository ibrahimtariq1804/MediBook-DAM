# Appointment Booking System — DAM Project

## 1. Project Overview

This is a **full-stack Appointment Booking System** built as a Database Administration & Management (DAM) course project. It demonstrates real-world database design, performance optimization, and concurrency control using **SQL Server** as the backend database and **Next.js** as the web framework.

Users can register, log in, browse available services and doctors, pick a time slot, and book an appointment — all backed by stored procedures, triggers, indexes, and audit logging in SQL Server.

---

## 2. Technology Stack

| Layer | Technology |
|---|---|
| **Database** | Microsoft SQL Server (MSSQL) |
| **Backend** | Next.js 16 API Routes (Node.js) |
| **Frontend** | React 19, Tailwind CSS |
| **Authentication** | NextAuth.js v5 (Auth.js) with JWT sessions |
| **ORM / Driver** | `mssql` npm package (Tedious driver) |
| **Password Hashing** | bcryptjs |
| **Validation** | Zod schema validation |

---

## 3. Database Design

### 3.1 Schema

All database objects live under the **`app` schema** (e.g., `app.Users`, `app.Appointments`). Using a custom schema keeps application tables separate from system tables and improves organization.

### 3.2 Tables (9 Tables — 3NF Normalized)

The database follows **Third Normal Form (3NF)** — every non-key column depends on the primary key, the whole key, and nothing but the key.

```
app.Roles              →  Reference table (Customer, Staff, Admin)
app.Users              →  Registered users (FK → Roles)
app.Staff              →  Doctors/service providers (FK → Users)
app.Services           →  Available services (consultation, lab test, etc.)
app.StaffServices      →  Many-to-many: which staff offers which services
app.TimeSlots          →  Available time slots per staff per day
app.Appointments       →  Core booking table (FK → Users, Staff, Services, TimeSlots)
app.Payments           →  Payment records per appointment
app.AuditLogs          →  Audit trail for tracking changes
```

### 3.3 Entity-Relationship Summary

```
Roles (1) ──── (M) Users
Users (1) ──── (M) Appointments
Staff (1) ──── (M) Appointments
Staff (M) ──── (M) Services        [via StaffServices junction table]
Staff (1) ──── (M) TimeSlots
Services (1) ── (M) Appointments
TimeSlots (1) ── (1) Appointments
Appointments (1) ── (M) Payments
```

### 3.4 Key Constraints

- **Primary Keys**: Every table has an `IDENTITY(1,1)` auto-incrementing primary key.
- **Foreign Keys**: Enforce referential integrity (e.g., a user cannot be deleted if they have appointments).
- **Unique Constraints**: `Email` in Users, `RoleName` in Roles, `(StaffId, ServiceId)` in StaffServices.
- **Check Constraints**: Email format validation, positive duration/price, valid appointment status values, end time > start time.
- **Default Values**: `CreatedAt` defaults to `GETDATE()`, `Status` defaults to `'Scheduled'`, `IsActive` defaults to `1`.

---

## 4. Key DAM Concepts Demonstrated

### 4.1 Stored Procedures

Stored procedures encapsulate business logic on the database side, providing **security** (users don't access tables directly), **performance** (pre-compiled execution plans), and **maintainability**.

| Procedure | Purpose |
|---|---|
| `app.usp_RegisterUser` | Creates a new user account; checks for duplicate email; returns `UserId` or `ErrorMessage` via OUTPUT parameters |
| `app.usp_GetUserByEmail` | Retrieves user by email for login authentication |
| `app.usp_BookAppointment` | Books an appointment inside a **transaction** — verifies slot availability, prevents double-booking, marks slot as booked |
| `app.usp_CancelAppointment` | Cancels an appointment inside a **transaction** — updates status and frees the time slot |
| `app.usp_GetAvailableSlots` | Returns unbooked time slots for a given staff member and date |
| `app.usp_GetUserAppointments` | Fetches a user's appointments with staff/service details (JOIN query) |

### 4.2 Transactions & Concurrency Control

The `usp_BookAppointment` and `usp_CancelAppointment` procedures use **explicit transactions** (`BEGIN TRANSACTION` / `COMMIT` / `ROLLBACK`) with `TRY...CATCH` blocks.

**Why this matters:**
- **Atomicity**: Either the entire booking succeeds (appointment inserted + slot marked booked) or nothing changes.
- **Consistency**: The database never ends up in a state where a slot is booked but no appointment exists, or vice versa.
- **Double-booking prevention**: The procedure checks `IsBooked = 1` before inserting. If two users try to book the same slot simultaneously, only one will succeed.

```sql
BEGIN TRANSACTION;
    -- Check if slot is already booked
    IF EXISTS (SELECT 1 FROM app.TimeSlots WHERE TimeSlotId = @TimeSlotId AND IsBooked = 1)
    BEGIN
        SET @ErrorMessage = 'This time slot is already booked.';
        ROLLBACK TRANSACTION;
        RETURN;
    END
    -- Insert appointment and mark slot
    INSERT INTO app.Appointments (...) VALUES (...);
    UPDATE app.TimeSlots SET IsBooked = 1 WHERE TimeSlotId = @TimeSlotId;
COMMIT TRANSACTION;
```

### 4.3 Triggers

Triggers are automatic actions fired by the database engine when data changes.

| Trigger | Event | Purpose |
|---|---|---|
| `trg_Appointments_PreventOverlap` | AFTER INSERT on Appointments | Prevents overlapping appointments for the same staff member on the same date by checking time ranges. Raises an error and rolls back if overlap detected. |
| `trg_Users_UpdatedAt` | AFTER UPDATE on Users | Automatically sets the `UpdatedAt` timestamp whenever a user record is modified. |
| `trg_Appointments_Audit` | AFTER INSERT, UPDATE, DELETE on Appointments | Logs every change to the `AuditLogs` table — records the action type (INSERT/UPDATE/DELETE) and the affected record ID. |

### 4.4 Indexing & Performance Optimization

Indexes speed up queries by creating sorted data structures (B-tree) that SQL Server can search efficiently instead of scanning entire tables.

| Index | Column(s) | Why |
|---|---|---|
| `IX_Users_Email` | `Users(Email)` | Fast login lookup by email |
| `IX_Users_RoleId` | `Users(RoleId)` | Filter users by role (admin dashboard) |
| `IX_Appointments_UserId` | `Appointments(UserId)` | Fast retrieval of a user's appointments |
| `IX_Appointments_StaffId` | `Appointments(StaffId)` | Staff schedule queries |
| `IX_Appointments_AppointmentDate` | `Appointments(AppointmentDate)` | Date-range queries |
| `IX_Appointments_Status` | `Appointments(Status)` | Filter by status |
| `IX_Appointments_StaffId_AppointmentDate` | `Appointments(StaffId, AppointmentDate)` | **Composite index** — covers the most common query pattern: "show me staff X's appointments on date Y" |
| `IX_TimeSlots_StaffId_SlotDate` | `TimeSlots(StaffId, SlotDate)` | Available slot lookups |
| `IX_TimeSlots_IsBooked` | `TimeSlots(IsBooked) WHERE IsBooked = 0` | **Filtered index** — only indexes unbooked slots, making available-slot queries very fast |
| `IX_Payments_AppointmentId` | `Payments(AppointmentId)` | Payment lookups by appointment |
| `IX_AuditLogs_TableName_Timestamp` | `AuditLogs(TableName, Timestamp DESC)` | Audit trail queries sorted by most recent |

### 4.5 Audit Logging

The `app.AuditLogs` table records every INSERT, UPDATE, and DELETE on the Appointments table. This provides:
- **Accountability**: Know who changed what and when.
- **Debugging**: Trace issues by reviewing the change history.
- **Compliance**: Many real-world systems require audit trails for regulatory purposes.

### 4.6 Normalization (3NF)

The schema is in **Third Normal Form**:

- **1NF**: All columns contain atomic (single) values. No repeating groups.
- **2NF**: Every non-key column depends on the entire primary key (no partial dependencies). Junction table `StaffServices` handles the many-to-many relationship properly.
- **3NF**: No transitive dependencies. For example, `RoleName` is stored in the `Roles` table, not repeated in `Users` — Users only stores `RoleId`.

---

## 5. Application Architecture

### 5.1 Project Structure

```
appointment-booking-app/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── page.tsx            # Landing page
│   │   ├── login/page.tsx      # Login form
│   │   ├── register/page.tsx   # Registration form
│   │   ├── dashboard/page.tsx  # User's appointment list
│   │   ├── book/page.tsx       # Booking flow (service → staff → date → slot)
│   │   ├── layout.tsx          # Root layout with session provider
│   │   ├── providers.tsx       # NextAuth SessionProvider wrapper
│   │   └── api/                # Backend API routes
│   │       ├── auth/
│   │       │   ├── register/route.ts      # POST /api/auth/register
│   │       │   └── [...nextauth]/route.ts # NextAuth login/session endpoints
│   │       ├── appointments/
│   │       │   ├── route.ts               # GET (list) & POST (book)
│   │       │   └── [id]/route.ts          # DELETE (cancel)
│   │       ├── services/route.ts          # GET available services
│   │       ├── staff/route.ts             # GET staff for a service
│   │       └── slots/route.ts             # GET available time slots
│   ├── lib/
│   │   ├── db.ts               # SQL Server connection pool
│   │   └── auth.ts             # NextAuth configuration
│   └── types/
│       └── index.ts            # TypeScript interfaces
├── .env.local                  # Database credentials & secrets
└── package.json
```

### 5.2 How the App Works (User Flow)

```
1. REGISTER  →  User fills form  →  POST /api/auth/register  →  Calls usp_RegisterUser  →  User saved in app.Users
2. LOGIN     →  User enters credentials  →  NextAuth calls usp_GetUserByEmail  →  bcrypt compares password  →  JWT session created
3. BROWSE    →  Dashboard loads  →  GET /api/appointments  →  Calls usp_GetUserAppointments  →  Shows appointment list
4. BOOK      →  Step-by-step:
               a. Select Service  →  GET /api/services  →  Reads app.Services
               b. Select Staff    →  GET /api/staff?serviceId=X  →  JOINs Staff + StaffServices
               c. Select Date     →  GET /api/slots?staffId=X&date=Y  →  Calls usp_GetAvailableSlots
               d. Confirm         →  POST /api/appointments  →  Calls usp_BookAppointment (inside transaction)
5. CANCEL    →  DELETE /api/appointments/:id  →  Calls usp_CancelAppointment (inside transaction)  →  Frees the time slot
```

### 5.3 Authentication Flow

1. User submits email + password to NextAuth.
2. The `authorize` callback calls `app.usp_GetUserByEmail` stored procedure.
3. `bcrypt.compare()` checks the plain password against the stored hash.
4. If valid, a **JWT token** is created containing `userId`, `email`, `name`, and `roleId`.
5. The token is stored in an HTTP-only cookie and sent with every request.
6. API routes call `auth()` to verify the session before executing database operations.

### 5.4 Database Connection (Connection Pooling)

The app uses a **connection pool** (max 10 connections) to SQL Server. Instead of opening a new connection for every request:

- Connections are **reused** from the pool, reducing overhead.
- Idle connections are automatically closed after 30 seconds.
- This is critical for performance under concurrent users.

---

## 6. SQL Scripts Execution Order

Run these scripts in SQL Server Management Studio (SSMS) in order:

| # | File | What It Does |
|---|---|---|
| 1 | `01_create_schema.sql` | Creates the database and `app` schema |
| 2 | `02_create_tables.sql` | Creates all 9 tables with constraints |
| 3 | `03_create_indexes.sql` | Creates indexes for performance |
| 4 | `04_stored_procedures.sql` | Creates all 6 stored procedures |
| 5 | `05_triggers.sql` | Creates 3 triggers (overlap prevention, audit, auto-timestamp) |
| 6 | `06_seed_data.sql` | Inserts sample roles, users, services, staff, and time slots |

---

## 7. Potential Viva Questions & Answers

**Q: Why did you use stored procedures instead of inline SQL?**
A: Stored procedures provide better security (parameterized, no SQL injection), performance (pre-compiled execution plans), and maintainability (business logic lives in the database, not scattered across app code).

**Q: How does your system prevent double booking?**
A: Two layers of protection: (1) The `usp_BookAppointment` stored procedure checks `IsBooked = 1` inside a transaction before inserting. (2) The `trg_Appointments_PreventOverlap` trigger checks for time overlaps after insert and rolls back if detected.

**Q: What is a transaction and why did you use it?**
A: A transaction groups multiple operations into a single atomic unit. In booking, we need to both INSERT an appointment AND UPDATE the time slot. If either fails, ROLLBACK undoes everything, preventing inconsistent state.

**Q: Explain the ACID properties in context of your project.**
A: **Atomicity** — booking either fully succeeds or fully rolls back. **Consistency** — constraints (FK, CHECK) ensure valid data at all times. **Isolation** — concurrent bookings don't interfere with each other. **Durability** — once committed, the booking persists even if the server crashes.

**Q: Why is your schema in 3NF? Give an example.**
A: Role information is stored in the `Roles` table, and `Users` only has `RoleId` (foreign key). If we stored `RoleName` directly in Users, updating a role name would require changing every user row — that's a transitive dependency violating 3NF.

**Q: What is a filtered index and why did you use one?**
A: `IX_TimeSlots_IsBooked` only indexes rows where `IsBooked = 0`. Since most queries look for available (unbooked) slots, this index is smaller and faster than indexing all rows.

**Q: What is a composite index?**
A: `IX_Appointments_StaffId_AppointmentDate` indexes two columns together. Queries filtering on both `StaffId` AND `AppointmentDate` can use this single index instead of scanning two separate ones.

**Q: How does the audit trigger work?**
A: The `trg_Appointments_Audit` trigger fires after INSERT, UPDATE, or DELETE on the Appointments table. It uses the special `inserted` and `deleted` pseudo-tables to determine the action type and logs it to `AuditLogs`.

**Q: How does password security work?**
A: Passwords are hashed using bcrypt (with 10 salt rounds) before storage. During login, `bcrypt.compare()` checks the plain password against the hash. The actual password is never stored.

**Q: What is connection pooling and why is it important?**
A: Instead of opening a new database connection for every request (expensive), the pool maintains reusable connections. This reduces latency and resource usage, especially under concurrent load.

---

## 8. Team / Credits

- **Course**: Database Administration & Management (DAM)
- **Database**: SQL Server with T-SQL stored procedures, triggers, and indexes
- **Frontend**: Next.js 16 + React 19 + Tailwind CSS
- **Authentication**: NextAuth.js v5 with JWT sessions and bcrypt password hashing
