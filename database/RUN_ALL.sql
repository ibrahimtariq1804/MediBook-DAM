-- =============================================================================
-- RUN ALL — Master script for Appointment Booking Database (DAM Project)
-- =============================================================================
-- HOW TO RUN IN SSMS:
--   1. Query menu → SQLCMD Mode (enable checkmark)
--   2. File → Open → select THIS file from the database\ folder
--   3. Press F5
--
-- ALTERNATIVE (no SQLCMD):
--   Open and run scripts 01 through 11 individually in order.
--
-- REQUIREMENTS:
--   • Connected as sysadmin or db_owner
--   • Script 10 creates backups in C:\Backups\ — create that folder first:
--       New-Item -ItemType Directory -Force -Path "C:\Backups"
-- =============================================================================

PRINT '================================================================';
PRINT ' Appointment Booking DB — RUN_ALL master script';
PRINT ' Started: ' + CONVERT(VARCHAR(30), GETDATE(), 120);
PRINT '================================================================';
GO

PRINT '==========================================';
PRINT 'Running: 01_create_schema.sql — Create database and app schema';
PRINT '==========================================';
:r ".\01_create_schema.sql"
GO

PRINT '==========================================';
PRINT 'Running: 02_create_tables.sql — Create all 9 normalized tables (3NF)';
PRINT '==========================================';
:r ".\02_create_tables.sql"
GO

PRINT '==========================================';
PRINT 'Running: 03_create_indexes.sql — Create performance indexes';
PRINT '==========================================';
:r ".\03_create_indexes.sql"
GO

PRINT '==========================================';
PRINT 'Running: 04_stored_procedures.sql — Create booking and auth stored procedures';
PRINT '==========================================';
:r ".\04_stored_procedures.sql"
GO

PRINT '==========================================';
PRINT 'Running: 05_triggers.sql — Overlap prevention, audit, and UpdatedAt triggers';
PRINT '==========================================';
:r ".\05_triggers.sql"
GO

PRINT '==========================================';
PRINT 'Running: 06_seed_data.sql — Insert sample roles, users, services, staff, slots';
PRINT '==========================================';
:r ".\06_seed_data.sql"
GO

PRINT '==========================================';
PRINT 'Running: 07_concurrency_experiments.sql — Isolation levels and race-condition demos';
PRINT '==========================================';
:r ".\07_concurrency_experiments.sql"
GO

PRINT '==========================================';
PRINT 'Running: 08_index_performance.sql — Before/after index performance comparison';
PRINT '==========================================';
:r ".\08_index_performance.sql"
GO

PRINT '==========================================';
PRINT 'Running: 09_normalization_demo.sql — Denormalized vs 3NF anomaly demonstration';
PRINT '==========================================';
:r ".\09_normalization_demo.sql"
GO

PRINT '==========================================';
PRINT 'Running: 10_backup_recovery.sql — Full, differential, log backup and verification';
PRINT '==========================================';
:r ".\10_backup_recovery.sql"
GO

PRINT '==========================================';
PRINT 'Running: 11_new_trigger_payment_refund.sql — Auto-refund on appointment cancellation';
PRINT '==========================================';
:r ".\11_new_trigger_payment_refund.sql"
GO

PRINT '';
PRINT '================================================================';
PRINT ' ALL SCRIPTS (01–11) COMPLETED';
PRINT ' Finished: ' + CONVERT(VARCHAR(30), GETDATE(), 120);
PRINT '================================================================';
GO
