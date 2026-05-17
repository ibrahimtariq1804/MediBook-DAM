-- =============================================
-- 02: Create Tables (3NF Normalized Schema)
-- Appointment Booking Management System
-- Idempotent: safe to re-run when tables already exist
-- =============================================

USE AppointmentBookingDB;
GO

-- Drop tables in reverse dependency order (uncomment only for full reset)
/*
IF OBJECT_ID('app.AuditLogs', 'U') IS NOT NULL DROP TABLE app.AuditLogs;
IF OBJECT_ID('app.Payments', 'U') IS NOT NULL DROP TABLE app.Payments;
IF OBJECT_ID('app.Appointments', 'U') IS NOT NULL DROP TABLE app.Appointments;
IF OBJECT_ID('app.TimeSlots', 'U') IS NOT NULL DROP TABLE app.TimeSlots;
IF OBJECT_ID('app.StaffServices', 'U') IS NOT NULL DROP TABLE app.StaffServices;
IF OBJECT_ID('app.Services', 'U') IS NOT NULL DROP TABLE app.Services;
IF OBJECT_ID('app.Staff', 'U') IS NOT NULL DROP TABLE app.Staff;
IF OBJECT_ID('app.Users', 'U') IS NOT NULL DROP TABLE app.Users;
IF OBJECT_ID('app.Roles', 'U') IS NOT NULL DROP TABLE app.Roles;
*/

-- 1. Roles (reference table for user roles)
IF OBJECT_ID('app.Roles', 'U') IS NULL
CREATE TABLE app.Roles (
    RoleId INT IDENTITY(1,1) PRIMARY KEY,
    RoleName VARCHAR(50) NOT NULL UNIQUE,
    Description VARCHAR(255) NULL,
    CreatedAt DATETIME2 DEFAULT GETDATE()
);

-- 2. Users (customers, admins)
IF OBJECT_ID('app.Users', 'U') IS NULL
CREATE TABLE app.Users (
    UserId INT IDENTITY(1,1) PRIMARY KEY,
    Email VARCHAR(255) NOT NULL UNIQUE,
    PasswordHash VARCHAR(255) NOT NULL,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    Phone VARCHAR(20) NULL,
    RoleId INT NOT NULL DEFAULT 1,
    IsActive BIT NOT NULL DEFAULT 1,
    EmailVerified BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    UpdatedAt DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_Users_Roles FOREIGN KEY (RoleId) REFERENCES app.Roles(RoleId),
    CONSTRAINT CK_Users_Email CHECK (Email LIKE '%@%.%')
);

-- 3. Staff / Doctors (service providers)
IF OBJECT_ID('app.Staff', 'U') IS NULL
CREATE TABLE app.Staff (
    StaffId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NULL,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    Email VARCHAR(255) NOT NULL,
    Phone VARCHAR(20) NULL,
    Specialization VARCHAR(255) NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    UpdatedAt DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_Staff_Users FOREIGN KEY (UserId) REFERENCES app.Users(UserId)
);

-- 4. Services (e.g., consultation, follow-up)
IF OBJECT_ID('app.Services', 'U') IS NULL
CREATE TABLE app.Services (
    ServiceId INT IDENTITY(1,1) PRIMARY KEY,
    ServiceName VARCHAR(150) NOT NULL,
    Description VARCHAR(500) NULL,
    DurationMinutes INT NOT NULL DEFAULT 30,
    BasePrice DECIMAL(10,2) NOT NULL DEFAULT 0,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT CK_Services_Duration CHECK (DurationMinutes > 0),
    CONSTRAINT CK_Services_BasePrice CHECK (BasePrice >= 0)
);

-- 5. Staff-Services (many-to-many)
IF OBJECT_ID('app.StaffServices', 'U') IS NULL
CREATE TABLE app.StaffServices (
    StaffServiceId INT IDENTITY(1,1) PRIMARY KEY,
    StaffId INT NOT NULL,
    ServiceId INT NOT NULL,
    PriceOverride DECIMAL(10,2) NULL,
    IsAvailable BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_StaffServices_Staff FOREIGN KEY (StaffId) REFERENCES app.Staff(StaffId),
    CONSTRAINT FK_StaffServices_Service FOREIGN KEY (ServiceId) REFERENCES app.Services(ServiceId),
    CONSTRAINT UQ_StaffService UNIQUE (StaffId, ServiceId)
);

-- 6. TimeSlots
IF OBJECT_ID('app.TimeSlots', 'U') IS NULL
CREATE TABLE app.TimeSlots (
    TimeSlotId INT IDENTITY(1,1) PRIMARY KEY,
    StaffId INT NOT NULL,
    SlotDate DATE NOT NULL,
    StartTime TIME NOT NULL,
    EndTime TIME NOT NULL,
    IsBooked BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_TimeSlots_Staff FOREIGN KEY (StaffId) REFERENCES app.Staff(StaffId),
    CONSTRAINT CK_TimeSlots_EndAfterStart CHECK (EndTime > StartTime)
);

-- 7. Appointments
IF OBJECT_ID('app.Appointments', 'U') IS NULL
CREATE TABLE app.Appointments (
    AppointmentId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL,
    StaffId INT NOT NULL,
    ServiceId INT NOT NULL,
    TimeSlotId INT NOT NULL,
    AppointmentDate DATE NOT NULL,
    StartTime TIME NOT NULL,
    EndTime TIME NOT NULL,
    Status VARCHAR(20) NOT NULL DEFAULT 'Scheduled',
    Notes NVARCHAR(500) NULL,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    UpdatedAt DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_Appointments_User FOREIGN KEY (UserId) REFERENCES app.Users(UserId),
    CONSTRAINT FK_Appointments_Staff FOREIGN KEY (StaffId) REFERENCES app.Staff(StaffId),
    CONSTRAINT FK_Appointments_Service FOREIGN KEY (ServiceId) REFERENCES app.Services(ServiceId),
    CONSTRAINT FK_Appointments_TimeSlot FOREIGN KEY (TimeSlotId) REFERENCES app.TimeSlots(TimeSlotId),
    CONSTRAINT CK_Appointments_Status CHECK (Status IN ('Scheduled','Completed','Cancelled','NoShow'))
);

-- 8. Payments
IF OBJECT_ID('app.Payments', 'U') IS NULL
CREATE TABLE app.Payments (
    PaymentId INT IDENTITY(1,1) PRIMARY KEY,
    AppointmentId INT NOT NULL,
    Amount DECIMAL(10,2) NOT NULL,
    PaymentMethod VARCHAR(50) NOT NULL,
    Status VARCHAR(20) NOT NULL DEFAULT 'Pending',
    TransactionRef VARCHAR(100) NULL,
    PaidAt DATETIME2 NULL,
    CreatedAt DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_Payments_Appointment FOREIGN KEY (AppointmentId) REFERENCES app.Appointments(AppointmentId),
    CONSTRAINT CK_Payments_Amount CHECK (Amount >= 0)
);

-- 9. AuditLogs
IF OBJECT_ID('app.AuditLogs', 'U') IS NULL
CREATE TABLE app.AuditLogs (
    AuditLogId BIGINT IDENTITY(1,1) PRIMARY KEY,
    TableName VARCHAR(100) NOT NULL,
    RecordId INT NOT NULL,
    Action VARCHAR(20) NOT NULL,
    OldValue NVARCHAR(MAX) NULL,
    NewValue NVARCHAR(MAX) NULL,
    UserId INT NULL,
    Timestamp DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_AuditLogs_User FOREIGN KEY (UserId) REFERENCES app.Users(UserId)
);

PRINT 'All tables verified/created successfully.';
GO
