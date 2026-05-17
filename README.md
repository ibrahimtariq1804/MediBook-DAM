# Appointment Booking Management System
**Database Performance Optimization & Concurrency Control — DAM Project**

---

## Quick Start

### 1. Database (SQL Server + SSMS)

1. Open **SQL Server Management Studio** and connect (use `.` or `localhost` as server name).
2. Run the scripts in `database/` **in order**:
   - `01_create_schema.sql`
   - `02_create_tables.sql`
   - `03_create_indexes.sql`
   - `04_stored_procedures.sql`
   - `05_triggers.sql`
   - `06_seed_data.sql`
   - `07_concurrency_experiments.sql` (optional — DAM experiments)
   - `08_index_performance.sql` (optional — index before/after)
   - `09_normalization_demo.sql` (optional — 3NF vs denormalized)
   - `10_backup_recovery.sql` (optional — backups; create `C:\Backups` first)
   - `11_new_trigger_payment_refund.sql` (auto-refund on cancellation)

Or run everything via `database/RUN_ALL.sql` (SQLCMD mode in SSMS).

**Beginner?** See [STEP_BY_STEP_SSMS.md](STEP_BY_STEP_SSMS.md) for a detailed walkthrough.

### 2. Next.js App

```bash
cd appointment-booking-app
cp .env.example .env.local
# Edit .env.local with your SQL Server credentials

npm install
npm run dev
```

### 3. Set Admin Password (One-Time)

```bash
node scripts/seed-admin-password.js
# Login: admin@booking.com / Admin@123
```

### 4. Use the App

- Open http://localhost:3000
- Register a new account or sign in as admin
- Book appointments from the dashboard

---

## Project Structure

| Folder / File | Purpose |
|---------------|---------|
| `database/` | SQL Server scripts (schema, tables, indexes, stored procedures, triggers, seed data) |
| `appointment-booking-app/` | Next.js frontend + API |
| `STEP_BY_STEP_SSMS.md` | Step-by-step guide for SSMS beginners |
| `IMPLEMENTATION_GUIDE.md` | Full implementation reference |

---

## Features

- User registration and login (NextAuth)
- Book appointments (service → staff → date → time slot)
- View and cancel appointments
- Concurrency control via transactions and stored procedures
- Triggers to prevent overlapping appointments
- Audit logging for appointments
- Auto-refund trigger: cancelling an appointment refunds completed payments (`trg_AutoRefundOnCancellation`)

---

## For Your DAM Experiments

Use this system to:

1. **Concurrency & Isolation** — Test different isolation levels in `usp_BookAppointment`.
2. **Indexing** — Compare query plans with/without indexes (`03_create_indexes.sql`).
3. **Normalization** — Current schema is 3NF; create a denormalized variant to compare.
4. **Backup & Recovery** — Use SQL Server backup tools and measure recovery time.
