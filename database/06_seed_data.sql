-- =============================================
-- 06: Seed Data (Initial Roles, Sample Users, Services, Staff, Slots)
-- =============================================

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

USE AppointmentBookingDB;
GO

-- Clear existing data (order matters due to FKs)
DELETE FROM app.AuditLogs;
DELETE FROM app.Payments;
DELETE FROM app.Appointments;
DELETE FROM app.TimeSlots;
DELETE FROM app.StaffServices;
DELETE FROM app.Services;
DELETE FROM app.Staff;
DELETE FROM app.Users;
DELETE FROM app.Roles;
GO

-- Reset identity counters after DELETE (explicit RoleId 1,2,3 for FK consistency)
DBCC CHECKIDENT ('app.Roles', RESEED, 0);
DBCC CHECKIDENT ('app.Users', RESEED, 0);
DBCC CHECKIDENT ('app.Staff', RESEED, 0);
DBCC CHECKIDENT ('app.Services', RESEED, 0);
DBCC CHECKIDENT ('app.TimeSlots', RESEED, 0);
GO

SET IDENTITY_INSERT app.Roles ON;
INSERT INTO app.Roles (RoleId, RoleName, Description) VALUES
(1, 'Customer', 'Regular appointment booking user'),
(2, 'Staff', 'Doctor/Staff member'),
(3, 'Admin', 'System administrator');
SET IDENTITY_INSERT app.Roles OFF;
GO

-- Admin user (password: Admin@123 - hash with bcrypt in app; this is a placeholder)
-- In production, hash with bcrypt. Example hash for 'Admin@123':
INSERT INTO app.Users (Email, PasswordHash, FirstName, LastName, Phone, RoleId)
VALUES ('admin@booking.com', '$2a$10$placeholder', 'Admin', 'User', NULL, 3);
GO

-- Sample customers
INSERT INTO app.Users (Email, PasswordHash, FirstName, LastName, Phone, RoleId)
VALUES 
('asnir@example.com', '$2a$10$placeholder', 'Ashir', 'Ijaz', '03001234567', 1),
('ibrahim@example.com', '$2a$10$placeholder', 'Ibrahim', 'Tariq', '03009876543', 1);
GO

-- Services (explicit IDs for StaffServices FK references)
SET IDENTITY_INSERT app.Services ON;
INSERT INTO app.Services (ServiceId, ServiceName, Description, DurationMinutes, BasePrice) VALUES
(1, 'General Consultation', 'Initial doctor consultation', 30, 1500),
(2, 'Follow-up Visit', 'Follow-up appointment', 15, 800),
(3, 'Lab Test', 'Blood work and basic tests', 20, 500),
(4, 'X-Ray', 'X-ray imaging', 25, 1200);
SET IDENTITY_INSERT app.Services OFF;
GO

-- Staff (explicit IDs for TimeSlots / Appointments FK references)
SET IDENTITY_INSERT app.Staff ON;
INSERT INTO app.Staff (StaffId, FirstName, LastName, Email, Phone, Specialization) VALUES
(1, 'Dr. Ahmed', 'Khan', 'ahmed.khan@clinic.com', '03001111111', 'General Physician'),
(2, 'Dr. Sara', 'Ali', 'sara.ali@clinic.com', '03002222222', 'Cardiologist'),
(3, 'Dr. Muhammad', 'Asif', 'asif@clinic.com', '03003333333', 'Database Systems');
SET IDENTITY_INSERT app.Staff OFF;
GO

-- Staff-Services (staff 1 offers services 1,2; staff 2 offers 1,2,3; staff 3 offers all)
INSERT INTO app.StaffServices (StaffId, ServiceId) VALUES
(1, 1), (1, 2),
(2, 1), (2, 2), (2, 3),
(3, 1), (3, 2), (3, 3), (3, 4);
GO

-- Time slots for next 7 days (sample)
DECLARE @d DATE = CAST(GETDATE() AS DATE);
DECLARE @i INT = 0;

WHILE @i < 7
BEGIN
    INSERT INTO app.TimeSlots (StaffId, SlotDate, StartTime, EndTime)
    VALUES 
        (1, DATEADD(DAY, @i, @d), '09:00', '09:30'),
        (1, DATEADD(DAY, @i, @d), '10:00', '10:30'),
        (1, DATEADD(DAY, @i, @d), '11:00', '11:30'),
        (2, DATEADD(DAY, @i, @d), '09:00', '09:30'),
        (2, DATEADD(DAY, @i, @d), '14:00', '14:30'),
        (3, DATEADD(DAY, @i, @d), '10:00', '10:30'),
        (3, DATEADD(DAY, @i, @d), '11:00', '11:30');
    SET @i = @i + 1;
END
GO

PRINT 'Seed data inserted successfully.';
PRINT 'Note: Update user PasswordHash with real bcrypt hashes from your Next.js app after first run.';
