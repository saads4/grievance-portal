-- ============================================================================
-- FIX: Restore Role Permissions & Verify Staff Access
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================================
-- Why this is needed:
-- When the database was cleared, public.role_permissions was emptied.
-- Supabase Row Level Security (RLS) on the grievances table checks:
--   public.has_permission(auth.uid(), 'grievances:view_all')
-- Without role_permissions rows, this returns FALSE, hiding grievances
-- from Admin and Software Team portals even though they exist in the DB!
-- ============================================================================

-- Step 1: Ensure granular permissions exist
INSERT INTO public.permissions (code, name, description) VALUES
    ('grievances:view_all', 'View All Grievances', 'Can view all grievances across departments'),
    ('grievances:assign', 'Assign Grievance', 'Can assign or reassign grievances to staff'),
    ('grievances:verify_docs', 'Verify Evidence', 'Can mark uploaded documents as verified or rejected'),
    ('grievances:approve_correction', 'Approve Correction', 'Can approve or reject requested field corrections'),
    ('grievances:implement_correction', 'Implement Correction', 'Can mark approved corrections as implemented'),
    ('grievances:review_payment', 'Review Payment Grievance', 'Can review payment proof and record accountant findings'),
    ('grievances:add_internal_comment', 'Add Internal Notes', 'Can post internal staff-only comments'),
    ('grievances:change_status', 'Update Grievance Status', 'Can transition grievance status'),
    ('grievances:view_audit_logs', 'View Audit History', 'Can inspect audit logs and full transition history'),
    ('staff:manage', 'Manage Staff Accounts', 'Can assign and manage the 4 staff accounts')
ON CONFLICT (code) DO NOTHING;

-- Step 2: Re-populate role_permissions mapping

-- Admin Office Permissions
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r, public.permissions p
WHERE r.name = 'Admin Office'
  AND p.code IN (
      'grievances:view_all',
      'grievances:assign',
      'grievances:add_internal_comment',
      'grievances:view_audit_logs',
      'staff:manage'
  )
ON CONFLICT DO NOTHING;

-- Software Team Permissions
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r, public.permissions p
WHERE r.name = 'Software Team'
  AND p.code IN (
      'grievances:view_all',
      'grievances:verify_docs',
      'grievances:approve_correction',
      'grievances:implement_correction',
      'grievances:add_internal_comment',
      'grievances:change_status'
  )
ON CONFLICT DO NOTHING;

-- Accountant Permissions
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r, public.permissions p
WHERE r.name = 'Accountant'
  AND p.code IN (
      'grievances:view_all',
      'grievances:review_payment',
      'grievances:verify_docs',
      'grievances:add_internal_comment',
      'grievances:change_status'
  )
ON CONFLICT DO NOTHING;

-- Step 3: Check all users with their roles and visibility
SELECT 
    u.id, 
    u.email, 
    u.name, 
    r.name AS role, 
    d.name AS department,
    u.is_active,
    public.has_permission(u.id, 'grievances:view_all') AS can_view_all_grievances
FROM public.users u
LEFT JOIN public.roles r ON r.id = u.role_id
LEFT JOIN public.departments d ON d.id = u.department_id
ORDER BY u.created_at ASC;

-- Step 4 (Optional Helper):
-- If your Software Team user registered via the signup form, their role defaulted to 'Admission Applicant'.
-- Replace the email below with your software team user's email to assign them to the Software Team:
--
-- UPDATE public.users
-- SET 
--     role_id = (SELECT id FROM public.roles WHERE name = 'Software Team'),
--     department_id = (SELECT id FROM public.departments WHERE name = 'Software Team')
-- WHERE email = 'software_team_member@example.com';
