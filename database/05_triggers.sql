-- =============================================
-- 05: Triggers (Prevent Overlapping Appointments)
-- Also audit logging for experiments
-- =============================================

USE AppointmentBookingDB;
GO

-- Trigger: Prevent overlapping appointments for same staff
CREATE OR ALTER TRIGGER app.trg_Appointments_PreventOverlap
ON app.Appointments
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted i
        JOIN app.Appointments a ON a.StaffId = i.StaffId
            AND a.AppointmentId != i.AppointmentId
            AND a.AppointmentDate = i.AppointmentDate
            AND a.Status NOT IN ('Cancelled')
            AND (
                (i.StartTime >= a.StartTime AND i.StartTime < a.EndTime)
                OR (i.EndTime > a.StartTime AND i.EndTime <= a.EndTime)
                OR (i.StartTime <= a.StartTime AND i.EndTime >= a.EndTime)
            )
    )
    BEGIN
        RAISERROR('Overlapping appointment detected for this staff member.', 16, 1);
        ROLLBACK TRANSACTION;
    END
END
GO

-- Trigger: Update UpdatedAt on Users
CREATE OR ALTER TRIGGER app.trg_Users_UpdatedAt
ON app.Users
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE app.Users SET UpdatedAt = GETDATE()
    FROM app.Users u
    INNER JOIN inserted i ON u.UserId = i.UserId;
END
GO

-- Trigger: Audit log for Appointments (INSERT, UPDATE, DELETE)
CREATE OR ALTER TRIGGER app.trg_Appointments_Audit
ON app.Appointments
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO app.AuditLogs (TableName, RecordId, Action)
    SELECT 'Appointments', COALESCE(d.AppointmentId, i.AppointmentId),
           CASE WHEN d.AppointmentId IS NOT NULL AND i.AppointmentId IS NULL THEN 'DELETE'
                WHEN d.AppointmentId IS NOT NULL AND i.AppointmentId IS NOT NULL THEN 'UPDATE'
                ELSE 'INSERT' END
    FROM inserted i
    FULL OUTER JOIN deleted d ON i.AppointmentId = d.AppointmentId
    WHERE i.AppointmentId IS NOT NULL OR d.AppointmentId IS NOT NULL;
END
GO

PRINT 'Triggers created successfully.';
