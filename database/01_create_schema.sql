-- =============================================
-- 01: Create Database and Schema
-- Appointment Booking Management System
-- =============================================

SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

-- Create database (run this only once; comment out if DB already exists)
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'AppointmentBookingDB')
BEGIN
    CREATE DATABASE AppointmentBookingDB;
END
GO

USE AppointmentBookingDB;
GO

-- Create schema for organization (optional, helps organize objects)
IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = 'app')
BEGIN
    EXEC('CREATE SCHEMA app');
END
GO

PRINT 'Database and schema created successfully.';
GO
