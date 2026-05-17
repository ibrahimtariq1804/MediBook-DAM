# Step-by-Step: Creating the Database in SQL Server Management Studio (SSMS)

This guide is for beginners who have downloaded SSMS but have never used it.

---

## Step 1: Open SSMS and Connect

1. Open **SQL Server Management Studio** from the Start menu.
2. In the **Connect to Server** dialog:
   - **Server type:** Database Engine
   - **Server name:** Type `.` (a single dot) or `localhost` or `(local)`
   - **Authentication:** Windows Authentication (default)
3. Click **Connect**.
4. You should see **Object Explorer** on the left with your server name.

---

## Step 2: Create the Database

1. In Object Explorer, find **Databases**.
2. **Right-click** on **Databases**.
3. Click **New Database...**
4. In the dialog:
   - **Database name:** `AppointmentBookingDB`
   - Leave other options as default.
5. Click **OK**.
6. The new database appears under **Databases**. Expand it to see **Tables**, **Views**, etc.

---

## Step 3: Run the SQL Scripts

Each script file must be run in order. Follow this sequence:

### 3.1 Open and Run Script 1

1. In SSMS, go to **File → Open → File** (or press Ctrl+O).
2. Navigate to:
   ```
   c:\Users\momin\OneDrive - Higher Education Commission\Desktop\DAM PROJECT\database\
   ```
3. Select **01_create_schema.sql** and click Open.
4. Press **F5** or click the **Execute** button to run the script.
5. In the **Messages** tab at the bottom, you should see:  
   `Database and schema created successfully.`

### 3.2 Run Script 2 (Tables)

1. **File → Open → File**
2. Open **02_create_tables.sql**
3. Press **F5** to execute.
4. You should see: `All tables created successfully.`

### 3.3 Run Script 3 (Indexes)

1. Open **03_create_indexes.sql**
2. Press **F5**.

### 3.4 Run Script 4 (Stored Procedures)

1. Open **04_stored_procedures.sql**
2. Press **F5**.

### 3.5 Run Script 5 (Triggers)

1. Open **05_triggers.sql**
2. Press **F5**.

### 3.6 Run Script 6 (Seed Data)

1. Open **06_seed_data.sql**
2. Press **F5**.

---

## Step 4: Verify the Database

1. In Object Explorer, expand **AppointmentBookingDB**.
2. Expand **Tables**.
3. Expand **app** (schema).
4. You should see tables like:
   - app.Roles
   - app.Users
   - app.Staff
   - app.Services
   - app.Appointments
   - app.TimeSlots
   - etc.

---

## Alternative: Run All Scripts at Once

1. Open **01_create_schema.sql**.
2. Open **02_create_tables.sql** in a new tab.
3. Copy the entire content of 02 into the bottom of the 01 tab.
4. Repeat for 03, 04, 05, 06.
5. Run the combined script with **F5**.

---

## Troubleshooting

| Error | Solution |
|-------|----------|
| "Cannot connect to server" | Make sure SQL Server service is running. In Services, look for "SQL Server (MSSQLSERVER)" or your instance name. |
| "Login failed" | Use **Windows Authentication** if you don’t have a SQL login. |
| "Database 'AppointmentBookingDB' does not exist" | Run 01_create_schema.sql first. |
| "There is already an object named 'app.Roles'" | Tables already exist. Either drop them or skip 02. |

---

## Next: Configure SQL Server for Your App

If your Next.js app uses **SQL Server Authentication** (username/password):

1. In SSMS: **Security → Logins → Right-click → New Login**
2. Choose **SQL Server authentication**, enter a username (e.g. `appuser`) and password.
3. Under **User Mapping**, select **AppointmentBookingDB** and assign **db_owner** role.
4. Use these credentials in your `.env.local` file.

If you use **Windows Authentication**, you can leave `DATABASE_USER` and `DATABASE_PASSWORD` empty in some setups, but SQL Server authentication is simpler for development.
