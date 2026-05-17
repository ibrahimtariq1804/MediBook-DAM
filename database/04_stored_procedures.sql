-- =============================================
-- 04: Stored Procedures
-- Business logic and API-friendly operations
-- =============================================

USE AppointmentBookingDB;
GO

-- Get available time slots for a staff member on a given date
CREATE OR ALTER PROCEDURE app.usp_GetAvailableSlots
    @StaffId INT,
    @SlotDate DATE
AS
BEGIN
    SET NOCOUNT ON;
    SELECT ts.TimeSlotId, ts.StaffId, ts.SlotDate, ts.StartTime, ts.EndTime
    FROM app.TimeSlots ts
    WHERE ts.StaffId = @StaffId
      AND ts.SlotDate = @SlotDate
      AND ts.IsBooked = 0
    ORDER BY ts.StartTime;
END
GO

-- Book an appointment (with transaction for concurrency control)
CREATE OR ALTER PROCEDURE app.usp_BookAppointment
    @UserId INT,
    @StaffId INT,
    @ServiceId INT,
    @TimeSlotId INT,
    @Notes NVARCHAR(500) = NULL,
    @AppointmentId INT OUTPUT,
    @ErrorMessage NVARCHAR(500) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @AppointmentId = 0;
    SET @ErrorMessage = NULL;

    BEGIN TRY
        BEGIN TRANSACTION;

        -- Verify slot exists and is not booked
        DECLARE @SlotDate DATE, @StartTime TIME, @EndTime TIME, @StaffIdCheck INT;
        SELECT @SlotDate = SlotDate, @StartTime = StartTime, @EndTime = EndTime, @StaffIdCheck = StaffId
        FROM app.TimeSlots
        WHERE TimeSlotId = @TimeSlotId;

        IF @SlotDate IS NULL
        BEGIN
            SET @ErrorMessage = 'Time slot not found.';
            ROLLBACK TRANSACTION;
            RETURN;
        END

        IF @StaffIdCheck != @StaffId
        BEGIN
            SET @ErrorMessage = 'Staff and time slot do not match.';
            ROLLBACK TRANSACTION;
            RETURN;
        END

        -- Check if already booked (prevent double booking)
        IF EXISTS (SELECT 1 FROM app.TimeSlots WHERE TimeSlotId = @TimeSlotId AND IsBooked = 1)
        BEGIN
            SET @ErrorMessage = 'This time slot is already booked.';
            ROLLBACK TRANSACTION;
            RETURN;
        END

        -- Get service duration for EndTime
        DECLARE @Duration INT;
        SELECT @Duration = DurationMinutes FROM app.Services WHERE ServiceId = @ServiceId;
        IF @Duration IS NULL SET @Duration = 30;

        -- Insert appointment
        INSERT INTO app.Appointments (UserId, StaffId, ServiceId, TimeSlotId, AppointmentDate, StartTime, EndTime, Notes)
        VALUES (@UserId, @StaffId, @ServiceId, @TimeSlotId, @SlotDate, @StartTime, 
                DATEADD(MINUTE, @Duration, @StartTime), @Notes);

        SET @AppointmentId = SCOPE_IDENTITY();

        -- Mark slot as booked
        UPDATE app.TimeSlots SET IsBooked = 1 WHERE TimeSlotId = @TimeSlotId;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        SET @ErrorMessage = ERROR_MESSAGE();
        SET @AppointmentId = 0;
    END CATCH
END
GO

-- Cancel appointment and free the slot
CREATE OR ALTER PROCEDURE app.usp_CancelAppointment
    @AppointmentId INT,
    @UserId INT,  -- Optional: verify user owns appointment
    @Success BIT OUTPUT,
    @ErrorMessage NVARCHAR(500) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @Success = 0;
    SET @ErrorMessage = NULL;

    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @TimeSlotId INT, @Status VARCHAR(20);
        SELECT @TimeSlotId = TimeSlotId, @Status = Status
        FROM app.Appointments
        WHERE AppointmentId = @AppointmentId;

        IF @TimeSlotId IS NULL
        BEGIN
            SET @ErrorMessage = 'Appointment not found.';
            ROLLBACK TRANSACTION;
            RETURN;
        END

        IF @Status = 'Cancelled'
        BEGIN
            SET @ErrorMessage = 'Appointment is already cancelled.';
            ROLLBACK TRANSACTION;
            RETURN;
        END

        UPDATE app.Appointments SET Status = 'Cancelled', UpdatedAt = GETDATE() WHERE AppointmentId = @AppointmentId;
        UPDATE app.TimeSlots SET IsBooked = 0 WHERE TimeSlotId = @TimeSlotId;

        SET @Success = 1;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        SET @ErrorMessage = ERROR_MESSAGE();
    END CATCH
END
GO

-- Get user appointments (for dashboard)
CREATE OR ALTER PROCEDURE app.usp_GetUserAppointments
    @UserId INT,
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @Status VARCHAR(20) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    IF @FromDate IS NULL SET @FromDate = CAST(GETDATE() AS DATE);
    IF @ToDate IS NULL SET @ToDate = DATEADD(MONTH, 3, @FromDate);

    SELECT a.AppointmentId, a.AppointmentDate, a.StartTime, a.EndTime, a.Status, a.Notes,
           s.FirstName + ' ' + s.LastName AS StaffName,
           svc.ServiceName,
           svc.DurationMinutes
    FROM app.Appointments a
    JOIN app.Staff s ON a.StaffId = s.StaffId
    JOIN app.Services svc ON a.ServiceId = svc.ServiceId
    WHERE a.UserId = @UserId
      AND a.AppointmentDate >= @FromDate
      AND a.AppointmentDate <= @ToDate
      AND (@Status IS NULL OR a.Status = @Status)
    ORDER BY a.AppointmentDate, a.StartTime;
END
GO

-- Register new user (returns UserId)
CREATE OR ALTER PROCEDURE app.usp_RegisterUser
    @Email VARCHAR(255),
    @PasswordHash VARCHAR(255),
    @FirstName VARCHAR(100),
    @LastName VARCHAR(100),
    @Phone VARCHAR(20) = NULL,
    @RoleId INT = 1,
    @UserId INT OUTPUT,
    @ErrorMessage NVARCHAR(500) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @UserId = 0;
    SET @ErrorMessage = NULL;

    IF EXISTS (SELECT 1 FROM app.Users WHERE Email = @Email)
    BEGIN
        SET @ErrorMessage = 'Email already registered.';
        RETURN;
    END

    INSERT INTO app.Users (Email, PasswordHash, FirstName, LastName, Phone, RoleId)
    VALUES (@Email, @PasswordHash, @FirstName, @LastName, @Phone, @RoleId);

    SET @UserId = SCOPE_IDENTITY();
END
GO

-- Get user by email (for login)
CREATE OR ALTER PROCEDURE app.usp_GetUserByEmail
    @Email VARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT UserId, Email, PasswordHash, FirstName, LastName, Phone, RoleId, IsActive
    FROM app.Users
    WHERE Email = @Email AND IsActive = 1;
END
GO

PRINT 'Stored procedures created successfully.';
