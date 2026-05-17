-- =============================================
-- 03: Create Indexes for Performance Optimization
-- Idempotent: safe to re-run when indexes already exist
-- =============================================

USE AppointmentBookingDB;
GO

-- Users: frequent lookup by email (login)
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Users_Email' AND object_id = OBJECT_ID(N'app.Users')
)
    CREATE NONCLUSTERED INDEX IX_Users_Email ON app.Users(Email);

-- Users: filter by role (admin dashboard)
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Users_RoleId' AND object_id = OBJECT_ID(N'app.Users')
)
    CREATE NONCLUSTERED INDEX IX_Users_RoleId ON app.Users(RoleId);

-- Appointments: most frequent queries
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Appointments_UserId' AND object_id = OBJECT_ID(N'app.Appointments')
)
    CREATE NONCLUSTERED INDEX IX_Appointments_UserId ON app.Appointments(UserId);

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Appointments_StaffId' AND object_id = OBJECT_ID(N'app.Appointments')
)
    CREATE NONCLUSTERED INDEX IX_Appointments_StaffId ON app.Appointments(StaffId);

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Appointments_AppointmentDate' AND object_id = OBJECT_ID(N'app.Appointments')
)
    CREATE NONCLUSTERED INDEX IX_Appointments_AppointmentDate ON app.Appointments(AppointmentDate);

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Appointments_Status' AND object_id = OBJECT_ID(N'app.Appointments')
)
    CREATE NONCLUSTERED INDEX IX_Appointments_Status ON app.Appointments(Status);

-- Composite index: staff + date
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Appointments_StaffId_AppointmentDate' AND object_id = OBJECT_ID(N'app.Appointments')
)
    CREATE NONCLUSTERED INDEX IX_Appointments_StaffId_AppointmentDate
        ON app.Appointments(StaffId, AppointmentDate);

-- TimeSlots: staff + date
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_TimeSlots_StaffId_SlotDate' AND object_id = OBJECT_ID(N'app.TimeSlots')
)
    CREATE NONCLUSTERED INDEX IX_TimeSlots_StaffId_SlotDate
        ON app.TimeSlots(StaffId, SlotDate);

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_TimeSlots_IsBooked' AND object_id = OBJECT_ID(N'app.TimeSlots')
)
    CREATE NONCLUSTERED INDEX IX_TimeSlots_IsBooked
        ON app.TimeSlots(IsBooked) WHERE IsBooked = 0;

-- Payments: link to appointments
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Payments_AppointmentId' AND object_id = OBJECT_ID(N'app.Payments')
)
    CREATE NONCLUSTERED INDEX IX_Payments_AppointmentId ON app.Payments(AppointmentId);

-- AuditLogs: table + time
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_AuditLogs_TableName_Timestamp' AND object_id = OBJECT_ID(N'app.AuditLogs')
)
    CREATE NONCLUSTERED INDEX IX_AuditLogs_TableName_Timestamp
        ON app.AuditLogs(TableName, Timestamp DESC);

PRINT 'Indexes verified/created successfully.';
GO
