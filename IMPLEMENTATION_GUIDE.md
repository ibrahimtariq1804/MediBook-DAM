# Complete Implementation Guide
## Multi-User Appointment Booking Management System

This guide walks you through every step to build the full system: SQL Server backend + Next.js frontend (SaaS-style).

---

## PART 1: SQL SERVER & SSMS SETUP

### Step 1.1: Verify SQL Server Installation

1. **Open SQL Server Management Studio (SSMS)**
2. **Connect to your server:**
   - Server type: `Database Engine`
   - Server name: `.` or `localhost` or `(local)` (use `.` if unsure)
   - Authentication: `Windows Authentication` (or `SQL Server Authentication` if you set it up)
3. Click **Connect**
4. If you see Object Explorer on the left, you’re connected.

### Step 1.2: Create the Database

1. In Object Explorer, right-click **Databases**
2. Click **New Database...**
3. Fill in:
   - **Database name:** `AppointmentBookingDB`
   - **Owner:** leave default
4. Under **Initial Size (MB)** for the data file, you can set `50` or leave default.
5. Click **OK**
6. The database appears under Databases.

### Step 1.3: Run the Database Scripts

1. Open the file: `database/01_create_schema.sql`
2. At the top, ensure: `USE AppointmentBookingDB;` (or your database name)
3. Press **F5** or click **Execute**
4. Repeat for:
   - `database/02_create_tables.sql`
   - `database/03_create_indexes.sql`
   - `database/04_stored_procedures.sql`
   - `database/05_triggers.sql`
   - `database/06_seed_data.sql`

Or run them in a single script by copying all into one file.

---

## PART 2: NEXT.JS FRONTEND SETUP

### Step 2.1: Prerequisites

- Node.js 18+ installed
- npm or yarn

### Step 2.2: Create Next.js App

```bash
cd "c:\Users\momin\OneDrive - Higher Education Commission\Desktop\DAM PROJECT"
npx create-next-app@latest appointment-booking-app --typescript --tailwind --eslint --app --src-dir
```

Follow prompts (App Router: Yes, src directory: Yes).

### Step 2.3: Install Backend Dependencies

Dependencies are already in `package.json`. Run:

```bash
cd appointment-booking-app
npm install
```

### Step 2.4: Environment Variables

1. Create `.env.local` in the project root:

```
DATABASE_SERVER=localhost
DATABASE_NAME=AppointmentBookingDB
DATABASE_USER=sa
DATABASE_PASSWORD=YourPassword
NEXTAUTH_SECRET=generate-a-random-string-here
NEXTAUTH_URL=http://localhost:3000
```

2. Replace values with your SQL Server credentials and a real `NEXTAUTH_SECRET`.

### Step 2.5: Run the Application

```bash
npm run dev
```

Open http://localhost:3000

---

## PART 3: PROJECT ARCHITECTURE OVERVIEW

```
DAM PROJECT/
├── database/                    # SQL Server scripts
│   ├── 01_create_schema.sql
│   ├── 02_create_tables.sql
│   ├── 03_create_indexes.sql
│   ├── 04_stored_procedures.sql
│   ├── 05_triggers.sql
│   └── 06_seed_data.sql
├── appointment-booking-app/     # Next.js app
│   ├── src/
│   │   ├── app/                 # Pages and routes
│   │   ├── components/          # UI components
│   │   ├── lib/                 # DB, auth, utils
│   │   └── types/               # TypeScript types
│   └── ...
└── IMPLEMENTATION_GUIDE.md      # This file
```

---

## PART 4: CONFIGURING SQL SERVER FOR REMOTE CONNECTIONS (Optional)

If Next.js runs on a different machine or you use SQL Authentication:

1. Enable **SQL Server Authentication** in SQL Server Configuration Manager.
2. Enable **TCP/IP** for the instance.
3. Restart SQL Server service.
4. Create a SQL user: Security → Logins → New Login.
5. In database: Security → Users → add your login and assign `db_owner` role.

---

## PART 5: TROUBLESHOOTING

| Issue | Solution |
|-------|----------|
| "Cannot connect to server" | Use `.` or `localhost`; ensure SQL Server service is running |
| "Login failed for user" | Enable SQL Authentication or use Windows auth and run SSMS as admin |
| "Database does not exist" | Run `01_create_schema.sql` first; check database name |
| Connection refused from Next.js | Check `DATABASE_SERVER`, firewall, SQL port (default 1433) |

---

## PART 6: DEVELOPMENT WORKFLOW

1. **Database:** Design and run scripts in SSMS. Test with sample data.
2. **API:** Implement API routes in Next.js that call SQL (via mssql).
3. **Frontend:** Build pages and components that call those APIs.
4. **Auth:** Use NextAuth.js for login, session, and roles.

---

## PART 7: SET ADMIN PASSWORD (One-Time)

The seed data uses a placeholder password hash. After running the database scripts and before logging in as admin:

1. Copy `.env.example` to `.env.local` and fill in your database credentials.
2. Run:

```bash
cd appointment-booking-app
npm install dotenv
node scripts/seed-admin-password.js
```

3. You can now log in with `admin@booking.com` / `Admin@123`.

For regular users, register via the app—their passwords will be hashed correctly.

---

## NEXT STEPS AFTER SETUP

1. Run all database scripts in order.
2. Test connection from Next.js using `lib/db.ts`.
3. Implement auth (login, register, session).
4. Implement CRUD for Users, Appointments, TimeSlots, etc.
5. Add concurrency experiments and performance tests as per your proposal.
