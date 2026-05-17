-- Create dedicated SQL login for Next.js app (Node.js cannot use Windows Auth easily)
USE master;
GO

IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = 'app_booking')
BEGIN
    CREATE LOGIN app_booking WITH PASSWORD = 'AppBooking2026!', CHECK_POLICY = OFF;
END
GO

USE AppointmentBookingDB;
GO

IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = 'app_booking')
BEGIN
    CREATE USER app_booking FOR LOGIN app_booking;
    ALTER ROLE db_owner ADD MEMBER app_booking;
END
GO

PRINT 'Login app_booking created. Use in .env.local';
GO
