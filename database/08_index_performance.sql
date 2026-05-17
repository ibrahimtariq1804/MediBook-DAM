-- =============================================================================
-- Index Performance Experiment — Before/After Comparison
-- Appointment Booking Management System — DAM Project
-- =============================================================================
-- PURPOSE:
--   Measure query cost with SET STATISTICS IO/TIME before and after creating
--   non-clustered indexes on app.Appointments.
--
-- PREREQUISITES:
--   Scripts 01–06 executed; app.Appointments contains seed data.
--
-- HOW TO READ RESULTS:
--   Open the Messages tab in SSMS after each SELECT. Compare "logical reads"
--   and "SQL Server Execution Times" between Section 1 vs 3 and Section 5 vs 5.
-- =============================================================================

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

USE AppointmentBookingDB;
GO

-- Enable performance counters for the entire experiment
SET STATISTICS TIME ON;   -- Prints CPU time and elapsed time per statement
SET STATISTICS IO ON;     -- Prints logical reads / physical reads per table access
GO

PRINT '=== Index Performance Experiment — Before/After Comparison ===';
PRINT 'Started at: ' + CONVERT(VARCHAR(30), GETDATE(), 120);
GO

-- =============================================================================
-- PREP: Remove indexes that would invalidate the "without index" baseline
--       (including indexes created by 03_create_indexes.sql on the same columns)
-- =============================================================================
PRINT '';
PRINT '--- PREP: Dropping target indexes if they already exist (safe re-run) ---';

IF EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Appointments_UserID'
      AND object_id = OBJECT_ID(N'app.Appointments')
)
    DROP INDEX IX_Appointments_UserID ON app.Appointments;

IF EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Appointments_StaffID_Date'
      AND object_id = OBJECT_ID(N'app.Appointments')
)
    DROP INDEX IX_Appointments_StaffID_Date ON app.Appointments;

-- Script 03 may have created equivalent indexes under different names — drop those too
IF EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Appointments_UserId'
      AND object_id = OBJECT_ID(N'app.Appointments')
)
    DROP INDEX IX_Appointments_UserId ON app.Appointments;

IF EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Appointments_StaffId_AppointmentDate'
      AND object_id = OBJECT_ID(N'app.Appointments')
)
    DROP INDEX IX_Appointments_StaffId_AppointmentDate ON app.Appointments;

PRINT 'Baseline indexes removed. Section 1 will run without UserId / StaffId+Date NC indexes.';
GO

-- =============================================================================
-- SECTION 1: Query app.Appointments by UserID WITHOUT supporting index
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'SECTION 1: SELECT by UserId — WITHOUT index';
PRINT '===========================================';

DECLARE @Section1_UserId INT = 2;  -- Ashir Ijaz (seed data)

SELECT
    a.AppointmentId,
    a.UserId,
    a.StaffId,
    a.AppointmentDate,
    a.StartTime,
    a.EndTime,
    a.Status
FROM app.Appointments a
WHERE a.UserId = @Section1_UserId       -- No NC index on UserId at this point
  AND a.Status <> N'Cancelled'
ORDER BY a.AppointmentDate DESC, a.StartTime;
-- EXPECTED: Higher logical reads on app.Appointments (clustered index scan or lookup)
GO

-- =============================================================================
-- SECTION 2: CREATE NONCLUSTERED INDEX on UserId (IF NOT EXISTS)
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'SECTION 2: CREATE INDEX IX_Appointments_UserID';
PRINT '===========================================';

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Appointments_UserID'
      AND object_id = OBJECT_ID(N'app.Appointments')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_Appointments_UserID
        ON app.Appointments (UserId)   -- Physical column: UserId (same as UserID)
        INCLUDE (AppointmentDate, StartTime, EndTime, Status);  -- Covering index

    PRINT 'Created IX_Appointments_UserID on app.Appointments(UserId).';
END
ELSE
    PRINT 'IX_Appointments_UserID already exists — skipped CREATE.';
GO

-- =============================================================================
-- SECTION 3: Same UserId query — compare STATISTICS IO/TIME to Section 1
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'SECTION 3: SELECT by UserId — WITH index (compare to Section 1)';
PRINT '===========================================';

DECLARE @Section3_UserId INT = 2;

SELECT
    a.AppointmentId,
    a.UserId,
    a.StaffId,
    a.AppointmentDate,
    a.StartTime,
    a.EndTime,
    a.Status
FROM app.Appointments a
WHERE a.UserId = @Section3_UserId
  AND a.Status <> N'Cancelled'
ORDER BY a.AppointmentDate DESC, a.StartTime;
-- EXPECTED: Lower logical reads vs Section 1 (seek on IX_Appointments_UserID)
GO

-- =============================================================================
-- SECTION 4: CREATE composite NONCLUSTERED INDEX on StaffId + AppointmentDate
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'SECTION 4: CREATE INDEX IX_Appointments_StaffID_Date';
PRINT '===========================================';

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_Appointments_StaffID_Date'
      AND object_id = OBJECT_ID(N'app.Appointments')
)
BEGIN
    CREATE NONCLUSTERED INDEX IX_Appointments_StaffID_Date
        ON app.Appointments (StaffId, AppointmentDate)  -- Composite: staff schedule queries
        INCLUDE (StartTime, EndTime, Status, UserId);

    PRINT 'Created IX_Appointments_StaffID_Date on app.Appointments(StaffId, AppointmentDate).';
END
ELSE
    PRINT 'IX_Appointments_StaffID_Date already exists — skipped CREATE.';
GO

-- =============================================================================
-- SECTION 5: Query by StaffID and date range — show improvement with composite index
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'SECTION 5: Staff schedule by StaffId + date range (uses composite index)';
PRINT '===========================================';

DECLARE @Section5_StaffId   INT  = 1;                              -- Dr. Ahmed Khan
DECLARE @Section5_DateFrom  DATE = CAST(GETDATE() AS DATE);        -- Today
DECLARE @Section5_DateTo    DATE = DATEADD(DAY, 30, @Section5_DateFrom);

SELECT
    a.AppointmentId,
    a.StaffId,
    a.AppointmentDate,
    a.StartTime,
    a.EndTime,
    a.Status,
    u.FirstName + N' ' + u.LastName AS PatientName
FROM app.Appointments a
INNER JOIN app.Users u ON u.UserId = a.UserId
WHERE a.StaffId = @Section5_StaffId
  AND a.AppointmentDate BETWEEN @Section5_DateFrom AND @Section5_DateTo
  AND a.Status = N'Scheduled'
ORDER BY a.AppointmentDate, a.StartTime;
-- EXPECTED: Efficient seek on IX_Appointments_StaffID_Date (StaffId + date range)
GO

-- =============================================================================
-- SUMMARY: List experiment indexes on app.Appointments
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'INDEX METADATA: Non-clustered indexes on app.Appointments';
PRINT '===========================================';

SELECT
    i.name AS IndexName,
    i.type_desc AS IndexType,
    STUFF((
        SELECT N', ' + c.name
        FROM sys.index_columns ic
        INNER JOIN sys.columns c
            ON c.object_id = ic.object_id AND c.column_id = ic.column_id
        WHERE ic.object_id = i.object_id
          AND ic.index_id = i.index_id
          AND ic.is_included_column = 0
        ORDER BY ic.key_ordinal
        FOR XML PATH(N''), TYPE
    ).value(N'.', N'NVARCHAR(MAX)'), 1, 2, N'') AS KeyColumns,
    STUFF((
        SELECT N', ' + c.name
        FROM sys.index_columns ic
        INNER JOIN sys.columns c
            ON c.object_id = ic.object_id AND c.column_id = ic.column_id
        WHERE ic.object_id = i.object_id
          AND ic.index_id = i.index_id
          AND ic.is_included_column = 1
        ORDER BY ic.index_column_id
        FOR XML PATH(N''), TYPE
    ).value(N'.', N'NVARCHAR(MAX)'), 1, 2, N'') AS IncludedColumns
FROM sys.indexes i
WHERE i.object_id = OBJECT_ID(N'app.Appointments')
  AND i.type > 0  -- Exclude heap/clustered rowstore PK unless needed
ORDER BY i.name;
GO

SET STATISTICS IO OFF;
SET STATISTICS TIME OFF;
GO

PRINT '';
PRINT '=== 08_index_performance.sql COMPLETE ===';
PRINT 'Compare Messages tab: Section 1 vs Section 3 (UserId), Section 5 (StaffId+date).';
GO
