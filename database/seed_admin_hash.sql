USE AppointmentBookingDB;
GO
UPDATE app.Users
SET PasswordHash = '$2b$10$M/OvUvILVU4BgbOgJKk5I.YiF297pzT6SYW7dXrX3kklg49CUO4ju'
WHERE Email = 'admin@booking.com';
GO
PRINT 'Admin password set to Admin@123';
GO
