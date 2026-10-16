-- ============================================================================
-- FULL DATABASE RESET — Clears ALL data including auth users
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor)
-- WARNING: This is irreversible. All grievances, staff, applicants, and
--          admin accounts will be permanently deleted.
-- ============================================================================

-- Step 1: Temporarily disable triggers to avoid cascade conflicts
SET session_replication_role = 'replica';

-- Step 2: Truncate all application tables (order matters for FK constraints)
TRUNCATE TABLE
    public.notification_logs,
    public.grievance_status_history,
    public.grievance_comments,
    public.grievance_approvals,
    public.grievance_assignments,
    public.grievance_corrections,
    public.grievance_documents,
    public.grievances,
    public.users
RESTART IDENTITY CASCADE;

-- Step 3: Re-enable triggers
SET session_replication_role = 'origin';

-- Step 4: Delete ALL auth users (this cascades and also removes from public.users via FK)
-- This removes everyone: applicants, staff, and admin
DELETE FROM auth.users;

-- Step 5: Reset the grievance reference number sequence so it starts fresh from 1
ALTER SEQUENCE IF EXISTS public.grievance_reference_seq RESTART WITH 1;

-- Done. All data cleared. Re-run complete_setup.sql if you need to
-- re-seed departments, roles, and permissions, then register fresh accounts.
SELECT 'Database fully cleared. All users, grievances, and data have been deleted.' AS status;
