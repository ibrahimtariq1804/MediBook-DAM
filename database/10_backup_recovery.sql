-- =============================================================================
-- 10: BACKUP & RECOVERY — AppointmentBookingDB
-- Appointment Booking Management System — DAM Project
-- =============================================================================
-- PREREQUISITE (run once in PowerShell as Administrator if folder missing):
--   New-Item -ItemType Directory -Force -Path "C:\Backups"
--
-- WARNING:
--   RESTORE blocks overwrite the live database. Execute only in lab/test environments.
-- =============================================================================

USE master;
GO

PRINT '=== Backup & Recovery Script — AppointmentBookingDB ===';
PRINT 'Started at: ' + CONVERT(VARCHAR(30), GETDATE(), 120);
GO

-- =============================================================================
-- Ensure database uses FULL recovery model (required for log backups & point-in-time)
-- =============================================================================
-- WHAT IT DOES:
--   Sets recovery model to FULL so transaction log backups are meaningful.
-- WHEN TO RUN:
--   Once per database before your first log backup in a DAM lab.
-- WHY IT MATTERS:
--   SIMPLE model truncates the log automatically; you cannot do point-in-time recovery.
-- =============================================================================
IF EXISTS (SELECT 1 FROM sys.databases WHERE name = N'AppointmentBookingDB')
BEGIN
    ALTER DATABASE AppointmentBookingDB SET RECOVERY FULL;
    PRINT 'Recovery model set to FULL for AppointmentBookingDB.';
END
GO

-- =============================================================================
-- FULL BACKUP
-- =============================================================================
-- WHAT IT DOES:
--   Copies the entire database (data files + log at checkpoint) to a .bak file on disk.
-- WHEN TO RUN:
--   Weekly baseline, or before major schema changes / deployments.
-- WHY IT MATTERS:
--   Foundation of every restore chain; differential and log backups build on this.
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'FULL BACKUP';
PRINT '===========================================';

BEGIN TRY
    BACKUP DATABASE AppointmentBookingDB
    TO DISK = N'C:\Backups\AppointmentDB_Full.bak'
    WITH
        FORMAT,                                      -- New media set — overwrites backup header
        INIT,                                        -- Overwrite existing file on disk
        NAME = N'AppointmentBookingDB-Full Backup',
        COMPRESSION,                                 -- Smaller .bak file (faster I/O on modern editions)
        STATS = 10;                                  -- Progress message every 10 percent

    PRINT 'Full backup succeeded: C:\Backups\AppointmentDB_Full.bak';
END TRY
BEGIN CATCH
    PRINT 'Full backup FAILED: ' + ERROR_MESSAGE();
    PRINT 'Ensure folder C:\Backups exists and SQL Server service account has write permission.';
END CATCH
GO

-- =============================================================================
-- DIFFERENTIAL BACKUP
-- =============================================================================
-- WHAT IT DOES:
--   Backs up only extents changed since the last FULL backup (smaller, faster than full).
-- WHEN TO RUN:
--   Daily between weekly full backups to reduce data loss window.
-- WHY IT MATTERS:
--   Restore time is shorter than replaying many log backups while capturing recent changes.
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'DIFFERENTIAL BACKUP';
PRINT '===========================================';

BEGIN TRY
    BACKUP DATABASE AppointmentBookingDB
    TO DISK = N'C:\Backups\AppointmentDB_Diff.bak'
    WITH
        DIFFERENTIAL,                                -- Only changed pages since last FULL backup
        INIT,
        NAME = N'AppointmentBookingDB-Differential Backup',
        COMPRESSION,
        STATS = 10;

    PRINT 'Differential backup succeeded: C:\Backups\AppointmentDB_Diff.bak';
END TRY
BEGIN CATCH
    PRINT 'Differential backup FAILED: ' + ERROR_MESSAGE();
    PRINT 'Run a FULL backup first — differential requires a full backup base.';
END CATCH
GO

-- =============================================================================
-- TRANSACTION LOG BACKUP
-- =============================================================================
-- WHAT IT DOES:
--   Backs up the transaction log since the previous log backup; truncates log for reuse.
-- WHEN TO RUN:
--   Every 15–60 minutes on busy systems with FULL recovery model.
-- WHY IT MATTERS:
--   Enables point-in-time recovery and prevents uncontrolled log file growth.
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'TRANSACTION LOG BACKUP';
PRINT '===========================================';

BEGIN TRY
    BACKUP LOG AppointmentBookingDB
    TO DISK = N'C:\Backups\AppointmentDB_Log.trn'
    WITH
        INIT,
        NAME = N'AppointmentBookingDB-Log Backup',
        COMPRESSION,
        STATS = 10;

    PRINT 'Transaction log backup succeeded: C:\Backups\AppointmentDB_Log.trn';
END TRY
BEGIN CATCH
    PRINT 'Log backup FAILED: ' + ERROR_MESSAGE();
    PRINT 'Confirm recovery model is FULL and a full backup exists.';
END CATCH
GO

-- =============================================================================
-- RESTORE: FULL backup (NORECOVERY) then DIFFERENTIAL (RECOVERY)
-- =============================================================================
-- WHAT IT DOES:
--   Rebuilds the database from full backup, leaves it restoring, then applies differential.
-- WHEN TO RUN:
--   Disaster recovery drill in a non-production environment only.
-- WHY IT MATTERS:
--   Demonstrates the correct restore sequence: FULL (NORECOVERY) → DIFF (RECOVERY).
--
-- NOTE: Blocks below are COMMENTED because they destroy the live database if run
--       during normal development. Uncomment only in an isolated lab session.
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'RESTORE CHAIN (commented — uncomment only in lab)';
PRINT '===========================================';

/*
-- WHAT IT DOES:
--   Kicks off restore from full backup; database stays in RESTORING state (NORECOVERY).
-- WHEN TO RUN:
--   First step of a full + differential restore chain.
-- WHY IT MATTERS:
--   NORECOVERY allows additional backup files (diff/log) to be applied afterward.

ALTER DATABASE AppointmentBookingDB SET SINGLE_USER WITH ROLLBACK IMMEDIATE;

RESTORE DATABASE AppointmentBookingDB
FROM DISK = N'C:\Backups\AppointmentDB_Full.bak'
WITH
    REPLACE,                                     -- Overwrite existing database files
    NORECOVERY,                                  -- Stay in restoring state for next backup
    STATS = 10;

-- WHAT IT DOES:
--   Applies differential backup on top of restored full backup; brings DB online.
-- WHEN TO RUN:
--   Immediately after full restore with NORECOVERY.
-- WHY IT MATTERS:
--   RECOVERY applies the diff and makes the database available to users.

RESTORE DATABASE AppointmentBookingDB
FROM DISK = N'C:\Backups\AppointmentDB_Diff.bak'
WITH
    RECOVERY,                                    -- Database online after differential applied
    STATS = 10;

ALTER DATABASE AppointmentBookingDB SET MULTI_USER;

PRINT 'Restore chain complete: Full (NORECOVERY) + Differential (RECOVERY).';
*/
GO

-- =============================================================================
-- QUERY BACKUP HISTORY (msdb system database)
-- =============================================================================
-- WHAT IT DOES:
--   Lists all backup operations recorded in msdb for AppointmentBookingDB.
-- WHEN TO RUN:
--   After any backup job to verify success, size, and file path.
-- WHY IT MATTERS:
--   Proves backups ran and provides audit evidence for DAM reports / compliance.
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'BACKUP HISTORY (msdb.dbo.backupset)';
PRINT '===========================================';

SELECT
    bs.database_name AS DatabaseName,
    bs.type AS BackupTypeCode,
    CASE bs.type
        WHEN 'D' THEN 'Full'
        WHEN 'I' THEN 'Differential'
        WHEN 'L' THEN 'Log'
        ELSE bs.type
    END AS BackupType,
    bs.backup_start_date AS BackupStart,
    bs.backup_finish_date AS BackupFinish,
    CAST(bs.backup_size / 1024.0 / 1024.0 AS DECIMAL(12,2)) AS BackupSizeMB,
    bmf.physical_device_name AS BackupFilePath,
    bs.user_name AS BackedUpBy,
    bs.name AS BackupSetName
FROM msdb.dbo.backupset bs
INNER JOIN msdb.dbo.backupmediafamily bmf
    ON bs.media_set_id = bmf.media_set_id
WHERE bs.database_name = N'AppointmentBookingDB'
ORDER BY bs.backup_start_date DESC;

-- If no rows appear, run the FULL BACKUP section above and re-execute this query.
GO

-- =============================================================================
-- BACKUP VERIFICATION — RESTORE VERIFYONLY
-- =============================================================================
-- WHAT IT DOES:
--   Reads the backup file and validates checksums/structure without restoring data.
-- WHEN TO RUN:
--   After every full backup (and periodically for diff/log files).
-- WHY IT MATTERS:
--   Detects corrupted or incomplete backup files before you need them in a crisis.
-- =============================================================================
PRINT '';
PRINT '===========================================';
PRINT 'BACKUP VERIFICATION — RESTORE VERIFYONLY';
PRINT '===========================================';

BEGIN TRY
    RESTORE VERIFYONLY
    FROM DISK = N'C:\Backups\AppointmentDB_Full.bak'
    WITH
        FILE = 1,                                    -- Latest backup set in the file (after INIT/FULL)
        CHECKSUM;                                    -- Also verify page checksums if enabled

    PRINT 'VERIFYONLY succeeded: AppointmentDB_Full.bak is readable and valid.';
END TRY
BEGIN CATCH
    PRINT 'VERIFYONLY FAILED: ' + ERROR_MESSAGE();
    PRINT 'Falling back to RESTORE HEADERONLY (readable backup catalog check)...';

    BEGIN TRY
        RESTORE HEADERONLY FROM DISK = N'C:\Backups\AppointmentDB_Full.bak';
        PRINT 'HEADERONLY succeeded: backup file is readable (VERIFYONLY may need sysadmin/db_owner).';
    END TRY
    BEGIN CATCH
        PRINT 'HEADERONLY FAILED: ' + ERROR_MESSAGE();
        PRINT 'Run FULL BACKUP first or check that C:\Backups\AppointmentDB_Full.bak exists.';
    END CATCH
END CATCH
GO

BEGIN TRY
    RESTORE VERIFYONLY
    FROM DISK = N'C:\Backups\AppointmentDB_Diff.bak'
    WITH FILE = 1, CHECKSUM;

    PRINT 'VERIFYONLY succeeded: AppointmentDB_Diff.bak is readable and valid.';
END TRY
BEGIN CATCH
    PRINT 'VERIFYONLY on differential skipped or failed: ' + ERROR_MESSAGE();

    BEGIN TRY
        RESTORE HEADERONLY FROM DISK = N'C:\Backups\AppointmentDB_Diff.bak';
        PRINT 'HEADERONLY succeeded for differential backup file.';
    END TRY
    BEGIN CATCH
        PRINT 'HEADERONLY on differential failed: ' + ERROR_MESSAGE();
    END CATCH
END CATCH
GO

-- =============================================================================
-- Current recovery model summary
-- =============================================================================
PRINT '';
PRINT '--- Current recovery model for AppointmentBookingDB ---';

SELECT
    name AS DatabaseName,
    recovery_model_desc AS RecoveryModel,
    state_desc AS DatabaseState
FROM sys.databases
WHERE name = N'AppointmentBookingDB';
GO

PRINT '';
PRINT '=== 10_backup_recovery.sql COMPLETE ===';
GO
