-- =============================================================================
-- 11: AUTO-REFUND TRIGGER ON APPOINTMENT CANCELLATION
-- Appointment Booking Management System — DAM Project
-- =============================================================================
/*
WHAT THIS TRIGGER DOES:
  When an appointment row is updated so that Status becomes 'Cancelled', the trigger
  automatically marks any related Completed payment as 'Refunded' and writes audit rows.

WHY IT EXISTS (DAM CONCEPTS):
  • Cascading business logic — cancellation in Appointments drives Payment updates
    without duplicating that logic in every application or stored procedure path.
  • Data consistency — payment state stays aligned with appointment state inside the
    same database transaction boundary (ACID).
  • Automated audit trail — every refund and status change is recorded in app.AuditLogs
    for accountability and forensic analysis.

WHEN IT FIRES:
  AFTER UPDATE on app.Appointments, only for rows where:
    deleted.Status <> 'Cancelled'  AND  inserted.Status = 'Cancelled'

COLUMN MAPPING (business name → physical column in this schema):
  AppointmentStatus  →  app.Appointments.Status
  PaymentStatus      →  app.Payments.Status
  Operation          →  app.AuditLogs.Action
  ChangedBy          →  app.AuditLogs.UserId
  ChangedAt          →  app.AuditLogs.Timestamp
============================================================================= */

USE AppointmentBookingDB;
GO

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

-- =============================================================================
-- PREREQUISITE: Payments.UpdatedAt (used when refund is applied)
-- =============================================================================
IF COL_LENGTH('app.Payments', 'UpdatedAt') IS NULL
BEGIN
    ALTER TABLE app.Payments
        ADD UpdatedAt DATETIME2 NULL;  -- Tracks last payment status change
    PRINT 'Added app.Payments.UpdatedAt column for refund timestamp tracking.';
END
GO

-- =============================================================================
-- DROP EXISTING TRIGGER (safe re-run)
-- =============================================================================
IF OBJECT_ID(N'app.trg_AutoRefundOnCancellation', N'TR') IS NOT NULL
    DROP TRIGGER app.trg_AutoRefundOnCancellation;
GO

-- =============================================================================
-- TRIGGER: trg_AutoRefundOnCancellation
-- =============================================================================
CREATE TRIGGER app.trg_AutoRefundOnCancellation
ON app.Appointments
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    -- Only process rows whose Status just changed TO 'Cancelled'
    IF NOT EXISTS (
        SELECT 1
        FROM inserted i
        INNER JOIN deleted d ON d.AppointmentId = i.AppointmentId
        WHERE i.Status = N'Cancelled'
          AND ISNULL(d.Status, N'') <> N'Cancelled'
    )
        RETURN;  -- No qualifying cancellation; exit without side effects

    BEGIN TRY
        -- Cursor variables for each cancelled appointment
        DECLARE @AppointmentId     INT;
        DECLARE @UserId            INT;
        DECLARE @OldApptStatus     NVARCHAR(50);
        DECLARE @NewApptStatus     NVARCHAR(50);
        DECLARE @PaymentId         INT;
        DECLARE @OldPaymentStatus  NVARCHAR(50);

        DECLARE cancel_cursor CURSOR LOCAL FAST_FORWARD FOR
            SELECT
                i.AppointmentId,
                i.UserId,
                d.Status AS OldApptStatus,
                i.Status AS NewApptStatus
            FROM inserted i
            INNER JOIN deleted d ON d.AppointmentId = i.AppointmentId
            WHERE i.Status = N'Cancelled'
              AND ISNULL(d.Status, N'') <> N'Cancelled';

        OPEN cancel_cursor;
        FETCH NEXT FROM cancel_cursor INTO @AppointmentId, @UserId, @OldApptStatus, @NewApptStatus;

        WHILE @@FETCH_STATUS = 0
        BEGIN
            -- -----------------------------------------------------------------
            -- Audit: Appointments table — record the status change itself
            -- -----------------------------------------------------------------
            INSERT INTO app.AuditLogs (
                TableName,
                RecordId,
                Action,           -- Operation in business terms
                OldValue,
                NewValue,
                UserId,           -- ChangedBy = cancelling patient's UserId
                Timestamp         -- ChangedAt
            )
            VALUES (
                N'Appointments',
                @AppointmentId,
                N'UPDATE',
                @OldApptStatus,
                @NewApptStatus,
                @UserId,
                GETDATE()
            );

            -- -----------------------------------------------------------------
            -- Payment refund: only when a Completed payment exists for this appointment
            -- -----------------------------------------------------------------
            IF EXISTS (
                SELECT 1
                FROM app.Payments p
                WHERE p.AppointmentId = @AppointmentId
                  AND p.Status = N'Completed'
            )
            BEGIN
                -- Capture PaymentId and old status before update (for audit OldValue)
                SELECT TOP 1
                    @PaymentId = p.PaymentId,
                    @OldPaymentStatus = p.Status
                FROM app.Payments p
                WHERE p.AppointmentId = @AppointmentId
                  AND p.Status = N'Completed'
                ORDER BY p.PaymentId;

                -- Mark payment as Refunded and stamp UpdatedAt
                UPDATE app.Payments
                SET
                    Status     = N'Refunded',   -- PaymentStatus → 'Refunded'
                    UpdatedAt  = GETDATE()
                WHERE PaymentId = @PaymentId
                  AND Status = N'Completed';

                -- Audit: Payments table — automated refund event
                INSERT INTO app.AuditLogs (
                    TableName,
                    RecordId,
                    Action,           -- Operation = 'AUTO_REFUND'
                    OldValue,
                    NewValue,
                    UserId,
                    Timestamp
                )
                VALUES (
                    N'Payments',
                    @PaymentId,
                    N'AUTO_REFUND',
                    N'Completed',
                    N'Refunded',
                    @UserId,
                    GETDATE()
                );
            END
            -- If no Completed payment exists: no payment update, no payment audit (by design)

            FETCH NEXT FROM cancel_cursor INTO @AppointmentId, @UserId, @OldApptStatus, @NewApptStatus;
        END

        CLOSE cancel_cursor;
        DEALLOCATE cancel_cursor;
    END TRY
    BEGIN CATCH
        -- Close cursor if still open after error
        IF CURSOR_STATUS('local', 'cancel_cursor') >= 0
        BEGIN
            CLOSE cancel_cursor;
            DEALLOCATE cancel_cursor;
        END

        -- Roll back the entire triggering UPDATE (and any nested work) on failure
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        DECLARE @ErrMsg NVARCHAR(4000) = ERROR_MESSAGE();
        DECLARE @ErrNum INT = ERROR_NUMBER();
        RAISERROR(N'trg_AutoRefundOnCancellation failed (%d): %s', 16, 1, @ErrNum, @ErrMsg);
        RETURN;
    END CATCH
END
GO

PRINT 'Trigger app.trg_AutoRefundOnCancellation created successfully.';
GO

-- =============================================================================
-- TEST SECTION — Wrapped in transaction + ROLLBACK (no permanent changes)
-- Demonstrates: insert appointment + payment → cancel → refund + audit rows
-- =============================================================================
PRINT '';
PRINT '=== TEST SECTION: Auto-refund trigger (all changes rolled back) ===';
GO

BEGIN TRANSACTION TestAutoRefund;

BEGIN TRY
    DECLARE @TestUserId        INT  = 2;   -- Ashir Ijaz (seed data)
    DECLARE @TestStaffId       INT  = 1;   -- Dr. Ahmed Khan
    DECLARE @TestServiceId     INT  = 1;   -- General Consultation
    DECLARE @TestSlotId        INT;
    DECLARE @TestAppointmentId INT;
    DECLARE @TestPaymentId     INT;
    DECLARE @TestDate          DATE = DATEADD(DAY, 60, CAST(GETDATE() AS DATE));

    -- Ensure a free time slot exists for the test appointment
    SELECT @TestSlotId = ts.TimeSlotId
    FROM app.TimeSlots ts
    WHERE ts.StaffId = @TestStaffId
      AND ts.SlotDate = @TestDate
      AND ts.StartTime = '15:00'
      AND ts.IsBooked = 0;

    IF @TestSlotId IS NULL
    BEGIN
        INSERT INTO app.TimeSlots (StaffId, SlotDate, StartTime, EndTime, IsBooked)
        VALUES (@TestStaffId, @TestDate, '15:00', '15:30', 0);

        SET @TestSlotId = SCOPE_IDENTITY();
    END

    -- Insert test appointment (Status = Scheduled)
    INSERT INTO app.Appointments (
        UserId, StaffId, ServiceId, TimeSlotId,
        AppointmentDate, StartTime, EndTime, Status, Notes
    )
    VALUES (
        @TestUserId, @TestStaffId, @TestServiceId, @TestSlotId,
        @TestDate, '15:00', '15:30', N'Scheduled',
        N'[TEST-AUTO-REFUND] Temporary row for trigger demo'
    );

    SET @TestAppointmentId = SCOPE_IDENTITY();

    -- Mark slot as booked (mirrors real booking flow)
    UPDATE app.TimeSlots
    SET IsBooked = 1
    WHERE TimeSlotId = @TestSlotId;

    -- Insert Completed payment for this appointment
    INSERT INTO app.Payments (
        AppointmentId, Amount, PaymentMethod, Status, TransactionRef, PaidAt
    )
    VALUES (
        @TestAppointmentId, 1500.00, N'Card', N'Completed',
        N'TXN-TEST-REFUND-001', GETDATE()
    );

    SET @TestPaymentId = SCOPE_IDENTITY();

    PRINT '--- BEFORE cancellation ---';
    SELECT
        PaymentId,
        AppointmentId,
        Status AS PaymentStatus,
        UpdatedAt
    FROM app.Payments
    WHERE PaymentId = @TestPaymentId;

    SELECT
        AppointmentId,
        Status AS AppointmentStatus
    FROM app.Appointments
    WHERE AppointmentId = @TestAppointmentId;

    -- Fire the trigger: change AppointmentStatus (Status) TO 'Cancelled'
    UPDATE app.Appointments
    SET
        Status    = N'Cancelled',
        UpdatedAt = GETDATE()
    WHERE AppointmentId = @TestAppointmentId;

    PRINT '--- AFTER cancellation (expect PaymentStatus = Refunded) ---';
    SELECT
        PaymentId,
        AppointmentId,
        Status AS PaymentStatus,
        UpdatedAt
    FROM app.Payments
    WHERE PaymentId = @TestPaymentId;

    SELECT
        AppointmentId,
        Status AS AppointmentStatus
    FROM app.Appointments
    WHERE AppointmentId = @TestAppointmentId;

    PRINT '--- AuditLog entries created by trigger (and trg_Appointments_Audit) ---';
    SELECT
        AuditLogId,
        TableName,
        RecordId,
        Action AS Operation,
        OldValue,
        NewValue,
        UserId AS ChangedBy,
        Timestamp AS ChangedAt
    FROM app.AuditLogs
    WHERE (
            TableName = N'Payments'
        AND RecordId = @TestPaymentId
        AND Action = N'AUTO_REFUND'
    )
    OR (
            TableName = N'Appointments'
        AND RecordId = @TestAppointmentId
        AND OldValue = N'Scheduled'
        AND NewValue = N'Cancelled'
    )
    ORDER BY Timestamp DESC, AuditLogId DESC;

    -- Discard all test inserts/updates
    ROLLBACK TRANSACTION TestAutoRefund;
    PRINT 'TEST SECTION complete — ROLLBACK applied; no permanent data changed.';
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION TestAutoRefund;

    PRINT 'TEST SECTION failed: ' + ERROR_MESSAGE();
    THROW;
END CATCH
GO

PRINT '';
PRINT '=== 11_new_trigger_payment_refund.sql COMPLETE ===';
GO
