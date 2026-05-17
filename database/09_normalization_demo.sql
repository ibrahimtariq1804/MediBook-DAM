-- =============================================================================
-- 09: NORMALIZATION DEMONSTRATION — Denormalized vs 3NF Design
-- Appointment Booking Management System — DAM Project
-- =============================================================================
/*
NORMALIZATION THEORY (one-line definitions):

  1NF (First Normal Form):
    Every column stores a single atomic value; no repeating groups in one row.

  2NF (Second Normal Form):
    Every non-key column depends on the entire primary key (no partial dependencies).

  3NF (Third Normal Form):
    Every non-key column depends only on the primary key (no transitive dependencies).

DENORMALIZED TABLE IN THIS DEMO:
  #DenormalizedAppointments flattens patient, staff, and service data into every
  appointment row — violating 3NF and causing update/deletion anomalies.

OUR PRODUCTION SCHEMA (scripts 02–06):
  app.Users, app.Staff, app.Services, app.Appointments — each fact stored once.
============================================================================= */

USE AppointmentBookingDB;
GO

SET NOCOUNT ON;
GO

PRINT '=== Normalization Demo: Denormalized vs 3NF ===';
PRINT 'Started at: ' + CONVERT(VARCHAR(30), GETDATE(), 120);
GO

-- =============================================================================
-- SETUP: Drop temp table if a previous run left it behind
-- =============================================================================
IF OBJECT_ID('tempdb..#DenormalizedAppointments') IS NOT NULL
    DROP TABLE #DenormalizedAppointments;
GO

-- =============================================================================
-- CREATE: Denormalized temp table — all business fields in one flat row
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'CREATE: #DenormalizedAppointments (flat / redundant design)';
PRINT '===========================================';

CREATE TABLE #DenormalizedAppointments (
    AppointmentID         INT IDENTITY(1,1) PRIMARY KEY,
    PatientName           VARCHAR(200)  NOT NULL,
    PatientEmail          VARCHAR(255)  NOT NULL,
    PatientPhone          VARCHAR(20)   NULL,
    StaffName             VARCHAR(200)  NOT NULL,
    StaffSpecialization   VARCHAR(255)  NULL,
    ServiceName           VARCHAR(150)  NOT NULL,
    ServicePrice          DECIMAL(10,2) NOT NULL,
    ServiceDuration       INT           NOT NULL,
    SlotDate              DATE          NOT NULL,
    SlotTime              VARCHAR(20)   NOT NULL,
    AppointmentStatus     VARCHAR(20)   NOT NULL DEFAULT 'Scheduled'
);
GO

-- =============================================================================
-- INSERT: 8 rows — intentional redundancy (same staff/service data repeated)
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'INSERT: 8 denormalized sample rows (redundant staff/service copies)';
PRINT '===========================================';

INSERT INTO #DenormalizedAppointments (
    PatientName, PatientEmail, PatientPhone,
    StaffName, StaffSpecialization,
    ServiceName, ServicePrice, ServiceDuration,
    SlotDate, SlotTime, AppointmentStatus
)
VALUES
    (N'Ashir Ijaz',    N'ashir@example.com',    N'03001234567', N'Dr. Ahmed Khan',  N'General Physician', N'General Consultation', 1500.00, 30, '2026-05-01', N'09:00-09:30', N'Scheduled'),
    (N'Ashir Ijaz',    N'ashir@example.com',    N'03001234567', N'Dr. Ahmed Khan',  N'General Physician', N'Follow-up Visit',       800.00, 15, '2026-05-08', N'10:00-10:15', N'Scheduled'),
    (N'Ibrahim Tariq', N'ibrahim@example.com',  N'03009876543', N'Dr. Ahmed Khan',  N'General Physician', N'General Consultation', 1500.00, 30, '2026-05-02', N'11:00-11:30', N'Scheduled'),
    (N'Fatima Khan',   N'fatima@example.com',   N'03005551234', N'Dr. Sara Ali',    N'Cardiologist',      N'General Consultation', 1500.00, 30, '2026-05-03', N'09:00-09:30', N'Scheduled'),
    (N'Fatima Khan',   N'fatima@example.com',   N'03005551234', N'Dr. Sara Ali',    N'Cardiologist',      N'Lab Test',              500.00, 20, '2026-05-10', N'14:00-14:20', N'Scheduled'),
    (N'Hassan Raza',   N'hassan@example.com',   N'03006667890', N'Dr. Sara Ali',    N'Cardiologist',      N'X-Ray',                1200.00, 25, '2026-05-04', N'15:00-15:25', N'Scheduled'),
    (N'Ayesha Malik',  N'ayesha@example.com',  N'03007778901', N'Dr. Muhammad Asif', N'Database Systems', N'General Consultation', 1500.00, 30, '2026-05-05', N'10:00-10:30', N'Scheduled'),
    (N'Ayesha Malik',  N'ayesha@example.com',  N'03007778901', N'Dr. Muhammad Asif', N'Database Systems', N'Follow-up Visit',       800.00, 15, '2026-05-12', N'10:30-10:45', N'Completed');

SELECT COUNT(*) AS DenormalizedRowCount FROM #DenormalizedAppointments;
GO

-- =============================================================================
-- UPDATE ANOMALY: Change one staff member's name — requires 3+ row updates
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'UPDATE ANOMALY: Dr. Ahmed Khan renamed — denormalized table';
PRINT '===========================================';

PRINT 'Rows containing Dr. Ahmed Khan BEFORE update:';
SELECT AppointmentID, StaffName, StaffSpecialization, ServiceName
FROM #DenormalizedAppointments
WHERE StaffName = N'Dr. Ahmed Khan'
ORDER BY AppointmentID;
-- Dr. Ahmed Khan appears on 3 appointment rows — all must be updated manually

UPDATE #DenormalizedAppointments
SET StaffName = N'Dr. Ahmed Khan (Senior)'   -- Redundant update across every matching row
WHERE StaffName = N'Dr. Ahmed Khan';

DECLARE @DenormUpdateRows INT = @@ROWCOUNT;
PRINT 'Rows updated in denormalized table: ' + CAST(@DenormUpdateRows AS VARCHAR(10)) + ' (expected: 3+)';

SELECT AppointmentID, StaffName
FROM #DenormalizedAppointments
WHERE StaffName LIKE N'Dr. Ahmed Khan%'
ORDER BY AppointmentID;
GO

-- =============================================================================
-- DELETION ANOMALY: Deleting appointments can destroy the only copy of service info
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'DELETION ANOMALY: Last row with a service name deleted = lost service catalog';
PRINT '===========================================';

PRINT 'Distinct services in denormalized table BEFORE deletion:';
SELECT DISTINCT ServiceName, ServicePrice, ServiceDuration
FROM #DenormalizedAppointments
ORDER BY ServiceName;

-- Simulate: delete the ONLY appointment row that mentions "X-Ray"
DELETE FROM #DenormalizedAppointments
WHERE ServiceName = N'X-Ray';

PRINT 'Rows deleted (X-Ray appointments): ' + CAST(@@ROWCOUNT AS VARCHAR(10));

PRINT 'Distinct services AFTER deletion — X-Ray may be gone entirely:';
SELECT DISTINCT ServiceName, ServicePrice, ServiceDuration
FROM #DenormalizedAppointments
ORDER BY ServiceName;
-- PROBLEM: In a denormalized-only system, service metadata lived only inside appointment rows.
--          Deleting the last X-Ray row removes all trace of that service from the database.

-- Restore X-Ray row for remaining demo sections
INSERT INTO #DenormalizedAppointments (
    PatientName, PatientEmail, PatientPhone,
    StaffName, StaffSpecialization,
    ServiceName, ServicePrice, ServiceDuration,
    SlotDate, SlotTime, AppointmentStatus
)
VALUES (
    N'Hassan Raza', N'hassan@example.com', N'03006667890',
    N'Dr. Sara Ali', N'Cardiologist',
    N'X-Ray', 1200.00, 25, '2026-05-04', N'15:00-15:25', N'Scheduled'
);
GO

-- =============================================================================
-- 3NF FIX: Same staff name change = ONE row update on app.Staff
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT '3NF FIX: Update staff name once in app.Staff (appointments see change via JOIN)';
PRINT '===========================================';

PRINT 'app.Staff row BEFORE 3NF update (StaffId = 1):';
SELECT StaffId, FirstName, LastName, Specialization
FROM app.Staff
WHERE StaffId = 1;

UPDATE app.Staff
SET
    LastName   = N'Khan (Senior)',   -- Single source of truth — one row changed
    UpdatedAt  = GETDATE()
WHERE StaffId = 1;

DECLARE @Staff3NFRows INT = @@ROWCOUNT;
PRINT 'Rows updated in app.Staff: ' + CAST(@Staff3NFRows AS VARCHAR(10)) + ' (expected: 1)';

PRINT 'All appointments for StaffId = 1 automatically reflect new name via relationship:';
SELECT
    a.AppointmentId,
    s.FirstName + N' ' + s.LastName AS StaffName,
    s.Specialization,
    a.AppointmentDate,
    a.StartTime,
    a.Status
FROM app.Appointments a
INNER JOIN app.Staff s ON s.StaffId = a.StaffId
WHERE a.StaffId = 1
  AND a.Status <> N'Cancelled'
ORDER BY a.AppointmentDate, a.StartTime;

-- Restore seed data consistency
UPDATE app.Staff
SET LastName = N'Khan', UpdatedAt = GETDATE()
WHERE StaffId = 1;

PRINT 'app.Staff name restored to original seed value.';
GO

-- =============================================================================
-- COMPARISON QUERY: Rows affected — denormalized vs 3NF side by side
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'COMPARISON: Rows to update when one staff member''s name changes';
PRINT '===========================================';

SELECT
    N'Denormalized (#DenormalizedAppointments)' AS DesignApproach,
    COUNT(*) AS RowsAffectedForOneStaffNameChange,
    N'Must UPDATE every appointment row storing that staff name' AS Explanation
FROM #DenormalizedAppointments
WHERE StaffName LIKE N'Dr. Ahmed Khan%'

UNION ALL

SELECT
    N'3NF (app.Staff)' AS DesignApproach,
    1 AS RowsAffectedForOneStaffNameChange,
    N'Single UPDATE on app.Staff; appointments reference StaffId only' AS Explanation;
GO

-- =============================================================================
-- CLEANUP: Drop denormalized temp table
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'CLEANUP: DROP #DenormalizedAppointments';
PRINT '===========================================';

IF OBJECT_ID('tempdb..#DenormalizedAppointments') IS NOT NULL
    DROP TABLE #DenormalizedAppointments;

PRINT 'Temp table dropped.';
GO

PRINT '';
PRINT '=== 09_normalization_demo.sql COMPLETE ===';
GO
