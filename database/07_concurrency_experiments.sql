-- =============================================================================
-- 07: CONCURRENCY & TRANSACTION ISOLATION EXPERIMENTS
-- Appointment Booking Management System — DAM Project
-- =============================================================================
-- Demonstrates:
--   (1) Dirty read with READ UNCOMMITTED on app.Appointments
--   (2) Same scenario prevented with SERIALIZABLE
--   (3) Two users racing for the same TimeSlotId (stored procedure + trigger)
-- =============================================================================

USE AppointmentBookingDB;
GO

-- Enable performance/statistics output for report screenshots
SET STATISTICS TIME ON;   -- Shows CPU time and elapsed time per statement
SET STATISTICS IO ON;     -- Shows logical reads, physical reads per table
GO

-- =============================================================================
-- SETUP — Experiment appointment row and dedicated time slot
-- =============================================================================
PRINT '=== SETUP: Preparing concurrency experiment data ===';

DECLARE @ExpDate DATE = DATEADD(DAY, 45, CAST(GETDATE() AS DATE));  -- Future date avoids seed conflicts
DECLARE @ExpStaffId INT = 1;                                         -- Dr. Ahmed Khan (seed data)
DECLARE @ExpUserIdA INT = 2;                                         -- Ashir (patient A)
DECLARE @ExpUserIdB INT = 3;                                         -- Ibrahim (patient B)
DECLARE @ExpServiceId INT = 1;                                       -- General Consultation
DECLARE @ExpSlotId INT;

-- Remove prior experiment appointments
DELETE FROM app.Appointments
WHERE Notes LIKE N'%[CONCURRENCY-EXP]%';

-- Ensure experiment time slot exists and is available
IF NOT EXISTS (
    SELECT 1 FROM app.TimeSlots
    WHERE StaffId = @ExpStaffId AND SlotDate = @ExpDate AND StartTime = '16:00'
)
BEGIN
    INSERT INTO app.TimeSlots (StaffId, SlotDate, StartTime, EndTime, IsBooked)
    VALUES (@ExpStaffId, @ExpDate, '16:00', '16:30', 0);            -- 30-minute slot
END
ELSE
BEGIN
    UPDATE app.TimeSlots
    SET IsBooked = 0
    WHERE StaffId = @ExpStaffId AND SlotDate = @ExpDate AND StartTime = '16:00';
END

SELECT @ExpSlotId = TimeSlotId
FROM app.TimeSlots
WHERE StaffId = @ExpStaffId AND SlotDate = @ExpDate AND StartTime = '16:00';

-- Seed one baseline appointment used in isolation-level demos (Session A will modify this row)
IF NOT EXISTS (
    SELECT 1 FROM app.Appointments
    WHERE TimeSlotId = @ExpSlotId AND Notes = N'[CONCURRENCY-EXP] Baseline appointment for isolation demo'
)
BEGIN
    INSERT INTO app.Appointments (
        UserId, StaffId, ServiceId, TimeSlotId,
        AppointmentDate, StartTime, EndTime, Status, Notes
    )
    VALUES (
        @ExpUserIdA, @ExpStaffId, @ExpServiceId, @ExpSlotId,
        @ExpDate, '16:00', '16:30', 'Scheduled',
        N'[CONCURRENCY-EXP] Baseline appointment for isolation demo'
    );
    UPDATE app.TimeSlots SET IsBooked = 1 WHERE TimeSlotId = @ExpSlotId;
END

DECLARE @BaselineApptId INT = (
    SELECT AppointmentId FROM app.Appointments
    WHERE TimeSlotId = @ExpSlotId
      AND Notes = N'[CONCURRENCY-EXP] Baseline appointment for isolation demo'
);

PRINT 'Experiment SlotId      = ' + CAST(@ExpSlotId AS VARCHAR(20));
PRINT 'Experiment ApptId     = ' + CAST(@BaselineApptId AS VARCHAR(20));
PRINT 'Experiment Date       = ' + CONVERT(VARCHAR(10), @ExpDate, 120);
PRINT 'Patient A (UserId)    = ' + CAST(@ExpUserIdA AS VARCHAR(10));
PRINT 'Patient B (UserId)    = ' + CAST(@ExpUserIdB AS VARCHAR(10));
GO


-- =============================================================================
-- EXPERIMENT 1 — DIRTY READ (READ UNCOMMITTED) ON app.Appointments
-- =============================================================================
-- DEFINITION:
--   Transaction B reads a row that Transaction A has modified but NOT committed.
--   If A rolls back, B acted on data that never became permanent — a "dirty read."
--
-- APPOINTMENT CONTEXT:
--   Session A changes Status to ''Cancelled'' without committing.
--   Session B with READ UNCOMMITTED may show ''Cancelled'' even though booking is still active.
--
-- HOW TO RUN:
--   Requires TWO SSMS query windows connected to AppointmentBookingDB.
--   Execute blocks in the order: Session A (part 1) → Session B → Session A (part 2).
-- =============================================================================
PRINT '';
PRINT '=== EXPERIMENT 1: Dirty Read on app.Appointments (READ UNCOMMITTED) ===';
PRINT 'Use TWO query windows. Uncomment and run SESSION A / SESSION B blocks below.';
GO

-- ---------------------------------------------------------------------------
-- SESSION A — Query Window 1: Start transaction, update Appointments, HOLD
-- ---------------------------------------------------------------------------
/*
USE AppointmentBookingDB;
GO

BEGIN TRANSACTION;  -- Transaction A opens; changes are not yet visible to committed reads

    UPDATE app.Appointments
    SET Status = 'Cancelled',                                    -- Uncommitted status change
        UpdatedAt = GETDATE()
    WHERE Notes = N'[CONCURRENCY-EXP] Baseline appointment for isolation demo';

    SELECT AppointmentId, Status, 'SESSION A: uncommitted update' AS SessionNote
    FROM app.Appointments
    WHERE Notes = N'[CONCURRENCY-EXP] Baseline appointment for isolation demo';

    PRINT 'SESSION A: Status set to Cancelled — DO NOT COMMIT YET.';
    PRINT 'SESSION A: Switch to Session B and run the READ UNCOMMITTED block.';

-- STOP HERE — do not commit until Session B has read

    ROLLBACK TRANSACTION;  -- Run AFTER Session B dirty read — undoes the cancellation
    PRINT 'SESSION A: ROLLED BACK — appointment is Scheduled again in the database.';
*/

-- ---------------------------------------------------------------------------
-- SESSION B — Query Window 2: Read uncommitted data (dirty read)
-- ---------------------------------------------------------------------------
/*
USE AppointmentBookingDB;
GO

SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED;  -- Allows reading uncommitted rows (dirty reads)

SELECT AppointmentId, Status, 'SESSION B: READ UNCOMMITTED (may be dirty)' AS SessionNote
FROM app.Appointments
WHERE Notes = N'[CONCURRENCY-EXP] Baseline appointment for isolation demo';
-- EXPECTED while Session A is open: Status = ''Cancelled'' (DIRTY — not yet committed)

SET TRANSACTION ISOLATION LEVEL READ COMMITTED;  -- Restore default isolation

SELECT AppointmentId, Status, 'SESSION B: after Session A rollback (committed truth)' AS SessionNote
FROM app.Appointments
WHERE Notes = N'[CONCURRENCY-EXP] Baseline appointment for isolation demo';
-- EXPECTED after Session A rollback: Status = ''Scheduled''
*/
GO


-- =============================================================================
-- EXPERIMENT 2 — SERIALIZABLE ISOLATION FIXES THE DIRTY READ SCENARIO
-- =============================================================================
-- DEFINITION:
--   SERIALIZABLE is the strictest isolation level. It prevents dirty reads,
--   non-repeatable reads, and phantom reads by holding range locks until commit.
--
-- RESULT:
--   Session B will NOT see Session A''s uncommitted Status change.
--   Session B may BLOCK (wait) if it tries to read/update the same row while A holds locks.
-- =============================================================================
PRINT '';
PRINT '=== EXPERIMENT 2: SERIALIZABLE prevents dirty read on app.Appointments ===';
GO

-- ---------------------------------------------------------------------------
-- SESSION A — Query Window 1: Same uncommitted update as Experiment 1
-- ---------------------------------------------------------------------------
/*
USE AppointmentBookingDB;
GO

BEGIN TRANSACTION;

    UPDATE app.Appointments
    SET Status = 'Cancelled',
        UpdatedAt = GETDATE()
    WHERE Notes = N'[CONCURRENCY-EXP] Baseline appointment for isolation demo';

    PRINT 'SESSION A (SERIALIZABLE demo): Uncommitted update — hold transaction open.';

-- WAIT for Session B attempt, then:

    ROLLBACK TRANSACTION;
    PRINT 'SESSION A: Rolled back.';
*/

-- ---------------------------------------------------------------------------
-- SESSION B — Query Window 2: SERIALIZABLE — no dirty read
-- ---------------------------------------------------------------------------
/*
USE AppointmentBookingDB;
GO

SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;  -- No dirty reads; locks held until commit
BEGIN TRANSACTION;

    SELECT AppointmentId, Status, 'SESSION B: SERIALIZABLE read' AS SessionNote
    FROM app.Appointments
    WHERE Notes = N'[CONCURRENCY-EXP] Baseline appointment for isolation demo';
    -- EXPECTED while Session A is open: Status = ''Scheduled'' (committed value only — NO dirty read)

COMMIT TRANSACTION;
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;  -- Restore default for this connection
*/
GO


-- =============================================================================
-- EXPERIMENT 3 — TWO USERS BOOK THE SAME TimeSlotId (SEQUENTIAL SIMULATION)
-- =============================================================================
-- SCENARIO:
--   Patient A and Patient B both attempt to book TimeSlotId @ExpSlotId.
--   app.usp_BookAppointment uses a transaction + IsBooked check.
--   The second call must fail: "This time slot is already booked."
--
-- NOTE:
--   True simultaneous execution needs two SSMS windows at the same moment.
--   This block runs both attempts sequentially to prove the outcome for your report.
-- =============================================================================
PRINT '';
PRINT '=== EXPERIMENT 3: Two users, same TimeSlotId (usp_BookAppointment) ===';
GO

DECLARE @SlotId INT;
DECLARE @Dt DATE = DATEADD(DAY, 45, CAST(GETDATE() AS DATE));

SELECT @SlotId = TimeSlotId
FROM app.TimeSlots
WHERE StaffId = 1 AND SlotDate = @Dt AND StartTime = '16:00';

-- Reset slot and remove experiment bookings for a clean race test
DELETE FROM app.Appointments WHERE Notes LIKE N'%[CONCURRENCY-EXP] Race booking%';
UPDATE app.TimeSlots SET IsBooked = 0 WHERE TimeSlotId = @SlotId;

DECLARE @ApptA INT, @ErrA NVARCHAR(500);
DECLARE @ApptB INT, @ErrB NVARCHAR(500);

-- Patient A books first (succeeds)
EXEC app.usp_BookAppointment
    @UserId          = 2,
    @StaffId         = 1,
    @ServiceId       = 1,
    @TimeSlotId      = @SlotId,
    @Notes           = N'[CONCURRENCY-EXP] Race booking - Patient A',
    @AppointmentId   = @ApptA OUTPUT,
    @ErrorMessage    = @ErrA OUTPUT;

PRINT 'Patient A — AppointmentId: ' + ISNULL(CAST(@ApptA AS VARCHAR(20)), '0')
    + ' | Error: ' + ISNULL(@ErrA, '(none)');

-- Patient B books same slot immediately after (must fail — slot already booked)
EXEC app.usp_BookAppointment
    @UserId          = 3,
    @StaffId         = 1,
    @ServiceId       = 1,
    @TimeSlotId      = @SlotId,
    @Notes           = N'[CONCURRENCY-EXP] Race booking - Patient B',
    @AppointmentId   = @ApptB OUTPUT,
    @ErrorMessage    = @ErrB OUTPUT;

PRINT 'Patient B — AppointmentId: ' + ISNULL(CAST(@ApptB AS VARCHAR(20)), '0')
    + ' | Error: ' + ISNULL(@ErrB, '(none)');

SELECT
    ts.TimeSlotId,
    ts.IsBooked,
    COUNT(a.AppointmentId) AS ActiveAppointmentCount
FROM app.TimeSlots ts
LEFT JOIN app.Appointments a
    ON a.TimeSlotId = ts.TimeSlotId AND a.Status <> 'Cancelled'
WHERE ts.TimeSlotId = @SlotId
GROUP BY ts.TimeSlotId, ts.IsBooked;
-- EXPECTED: IsBooked = 1, ActiveAppointmentCount = 1
GO


-- =============================================================================
-- EXPERIMENT 4 — TRIGGER BLOCKS SECOND OVERLAPPING BOOKING (app.trg_Appointments_PreventOverlap)
-- =============================================================================
-- SCENARIO:
--   Patient A already has 16:00–16:30 booked. Patient B attempts a direct INSERT
--   for the same staff, date, and overlapping time window (same TimeSlotId).
--   The AFTER INSERT trigger detects overlap and rolls back Transaction B.
-- =============================================================================
PRINT '';
PRINT '=== EXPERIMENT 4: Trigger blocks overlapping appointment (double booking) ===';
GO

DECLARE @SlotId2 INT;
DECLARE @Dt2 DATE = DATEADD(DAY, 45, CAST(GETDATE() AS DATE));

SELECT @SlotId2 = TimeSlotId
FROM app.TimeSlots
WHERE StaffId = 1 AND SlotDate = @Dt2 AND StartTime = '16:00';

-- Ensure Patient A booking exists from Experiment 3 (re-book if needed)
IF NOT EXISTS (
    SELECT 1 FROM app.Appointments
    WHERE TimeSlotId = @SlotId2 AND Status <> 'Cancelled'
)
BEGIN
    DECLARE @ApptX INT, @ErrX NVARCHAR(500);
    EXEC app.usp_BookAppointment
        @UserId = 2, @StaffId = 1, @ServiceId = 1, @TimeSlotId = @SlotId2,
        @Notes = N'[CONCURRENCY-EXP] Trigger test - Patient A',
        @AppointmentId = @ApptX OUTPUT, @ErrorMessage = @ErrX OUTPUT;
END

-- Patient B: direct INSERT bypassing stored procedure — trigger must block overlap
BEGIN TRY
    INSERT INTO app.Appointments (
        UserId, StaffId, ServiceId, TimeSlotId,
        AppointmentDate, StartTime, EndTime, Status, Notes
    )
    VALUES (
        3, 1, 1, @SlotId2,                    -- Same TimeSlotId as Patient A
        @Dt2,
        '16:00', '16:30',                     -- Overlapping time with existing row
        'Scheduled',
        N'[CONCURRENCY-EXP] Trigger test - Patient B (should FAIL)'
    );
    PRINT 'UNEXPECTED: Overlapping insert succeeded — verify trigger app.trg_Appointments_PreventOverlap is enabled.';
END TRY
BEGIN CATCH
    PRINT 'EXPECTED: Trigger blocked second booking.';
    PRINT '  Error ' + CAST(ERROR_NUMBER() AS VARCHAR(10)) + ': ' + ERROR_MESSAGE();
END CATCH

SELECT
    a.AppointmentId,
    u.FirstName + ' ' + u.LastName AS PatientName,
    a.StartTime,
    a.EndTime,
    a.Status
FROM app.Appointments a
JOIN app.Users u ON u.UserId = a.UserId
WHERE a.TimeSlotId = @SlotId2 AND a.Status <> 'Cancelled';
-- EXPECTED: Exactly ONE row (Patient A only)
GO


-- =============================================================================
-- EXPERIMENT 3b — MANUAL TWO-SESSION RACE (optional, for live demo)
-- =============================================================================
PRINT '';
PRINT '=== EXPERIMENT 3b (optional): Run in two SSMS windows at the same time ===';
GO

/*
-- SESSION A — Window 1
BEGIN TRANSACTION;
EXEC app.usp_BookAppointment
    @UserId = 2, @StaffId = 1, @ServiceId = 1,
    @TimeSlotId = <your Experiment SlotId>,
    @Notes = N'[CONCURRENCY-EXP] Live race A',
    @AppointmentId = @id OUTPUT, @ErrorMessage = @err OUTPUT;
WAITFOR DELAY '00:00:05';  -- Hold locks briefly
COMMIT TRANSACTION;

-- SESSION B — Window 2 (start within 5 seconds of A)
EXEC app.usp_BookAppointment
    @UserId = 3, @StaffId = 1, @ServiceId = 1,
    @TimeSlotId = <same SlotId>,
    @Notes = N'[CONCURRENCY-EXP] Live race B',
    @AppointmentId = @id OUTPUT, @ErrorMessage = @err OUTPUT;
-- EXPECTED: One success, one "This time slot is already booked."
*/
GO

-- Turn off statistics (optional cleanup)
SET STATISTICS TIME OFF;
SET STATISTICS IO OFF;
GO


-- =============================================================================
-- SUMMARY FOR DAM REPORT
-- =============================================================================
/*
================================================================================
CONCURRENCY EXPERIMENT SUMMARY — WHAT EACH TEST PROVED
================================================================================

| # | Test                         | Mechanism                         | Proved                                                                 |
|---|------------------------------|-----------------------------------|------------------------------------------------------------------------|
| 1 | Dirty read                   | READ UNCOMMITTED                  | Session B can read uncommitted Appointments.Status (invalid data).     |
| 2 | Serializable fix             | SERIALIZABLE isolation            | Uncommitted changes are invisible; stronger consistency, more locks. |
| 3 | Same TimeSlotId race         | usp_BookAppointment + transaction | Only one patient books; second gets "time slot already booked."        |
| 4 | Overlapping INSERT           | trg_Appointments_PreventOverlap   | DB-level block even if application logic is bypassed.                  |

KEY TAKEAWAYS FOR APPOINTMENT BOOKING SYSTEMS:
  • Never use READ UNCOMMITTED for booking or payment data.
  • Use READ COMMITTED (default) or SERIALIZABLE for critical booking transactions.
  • Combine application transactions (usp_BookAppointment) with triggers for defense in depth.
  • STATISTICS IO/TIME help quantify locking and I/O cost of each isolation strategy.

================================================================================
*/
PRINT '';
PRINT '=== 07_concurrency_experiments.sql COMPLETE ===';
GO
