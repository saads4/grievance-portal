-- ============================================================================
-- College Admission Grievance Management Portal - Complete Supabase Setup
-- Dwarkadas J. Sanghvi College of Engineering
-- Single Master SQL Setup Script (Idempotent & Self-Contained)
-- Run this in Supabase SQL Editor on any fresh or existing project.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Departments Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. Roles Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. Explicit Permissions Table (Extensible, Database-Driven RBAC)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    description TEXT
);

-- ----------------------------------------------------------------------------
-- 4. Role Permissions Mapping Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.role_permissions (
    role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- ----------------------------------------------------------------------------
-- 5. Users Table (Linked to Supabase auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(320) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    phone VARCHAR(30),
    role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
    department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. Grievance Types Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.grievance_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    description TEXT,
    department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
    CONSTRAINT uq_grievance_types_name_department UNIQUE (name, department_id)
);

-- ----------------------------------------------------------------------------
-- 7. Tracking Reference Number Sequence
-- ----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.grievance_reference_seq START 1;

-- ----------------------------------------------------------------------------
-- 8. Grievances Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.grievances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_number VARCHAR(50) UNIQUE NOT NULL,
    raised_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    type_id UUID NOT NULL REFERENCES public.grievance_types(id) ON DELETE RESTRICT,
    subject VARCHAR(250) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'submitted',
    priority VARCHAR(30) NOT NULL DEFAULT 'medium',
    current_department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
    current_assignee_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_grievances_status CHECK (
        status IN ('draft', 'submitted', 'under_review', 'in_progress',
                   'awaiting_information', 'resolved', 'rejected', 'closed', 'reopened')
    ),
    CONSTRAINT chk_grievances_priority CHECK (
        priority IN ('low', 'medium', 'high', 'urgent')
    ),
    CONSTRAINT chk_grievances_resolution_time CHECK (
        resolved_at IS NULL OR resolved_at >= submitted_at
    )
);

-- ----------------------------------------------------------------------------
-- 9. Grievance Assignments Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.grievance_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grievance_id UUID NOT NULL REFERENCES public.grievances(id) ON DELETE CASCADE,
    assigned_to UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    assigned_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    status VARCHAR(50) NOT NULL DEFAULT 'assigned',
    remarks TEXT,
    CONSTRAINT chk_grievance_assignments_status CHECK (
        status IN ('assigned', 'accepted', 'in_progress', 'completed', 'reassigned', 'cancelled')
    ),
    CONSTRAINT chk_grievance_assignment_times CHECK (
        completed_at IS NULL OR started_at IS NULL OR completed_at >= started_at
    )
);

-- ----------------------------------------------------------------------------
-- 10. Grievance Approvals Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.grievance_approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grievance_id UUID NOT NULL REFERENCES public.grievances(id) ON DELETE CASCADE,
    approver_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    approval_level INTEGER NOT NULL,
    decision VARCHAR(30) NOT NULL DEFAULT 'pending',
    remarks TEXT,
    decided_at TIMESTAMPTZ,
    CONSTRAINT chk_grievance_approval_level CHECK (approval_level > 0),
    CONSTRAINT chk_grievance_approval_decision CHECK (
        decision IN ('pending', 'approved', 'rejected', 'returned')
    ),
    CONSTRAINT uq_grievance_approval_level UNIQUE (grievance_id, approval_level)
);

-- ----------------------------------------------------------------------------
-- 11. Grievance Documents Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.grievance_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grievance_id UUID NOT NULL REFERENCES public.grievances(id) ON DELETE CASCADE,
    uploaded_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    file_name VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    document_type VARCHAR(50) NOT NULL DEFAULT 'supporting_evidence',
    verification_status VARCHAR(30) NOT NULL DEFAULT 'pending',
    verified_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    verification_remarks TEXT,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_grievance_doc_verification_status CHECK (
        verification_status IN ('pending', 'verified', 'rejected')
    ),
    CONSTRAINT chk_grievance_doc_file_size CHECK (
        file_size_bytes > 0 AND file_size_bytes <= 10485760
    )
);

-- ----------------------------------------------------------------------------
-- 12. Grievance Corrections Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.grievance_corrections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grievance_id UUID NOT NULL REFERENCES public.grievances(id) ON DELETE CASCADE,
    field_name VARCHAR(100) NOT NULL,
    requested_value TEXT NOT NULL,
    previous_value TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'pending_verification',
    verified_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_at TIMESTAMPTZ,
    implemented_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    implemented_at TIMESTAMPTZ,
    remarks TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_grievance_corrections_status CHECK (
        status IN ('pending_verification', 'verified', 'approved', 'rejected', 'implemented')
    )
);

-- ----------------------------------------------------------------------------
-- 13. Grievance Comments Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.grievance_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grievance_id UUID NOT NULL REFERENCES public.grievances(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    comment_text TEXT NOT NULL,
    is_internal BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 14. Grievance Status History Table (Audit Trail)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.grievance_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grievance_id UUID NOT NULL REFERENCES public.grievances(id) ON DELETE CASCADE,
    old_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    changed_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    remarks TEXT NOT NULL,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 15. Notification Logs Table (Audit & Deduplication)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grievance_id UUID REFERENCES public.grievances(id) ON DELETE CASCADE,
    event_type VARCHAR(60) NOT NULL,
    recipient_email VARCHAR(320) NOT NULL,
    dedup_key VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'sent',
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 16. Performance Indexes
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_role_id ON public.users(role_id);
CREATE INDEX IF NOT EXISTS idx_users_department_id ON public.users(department_id);
CREATE INDEX IF NOT EXISTS idx_grievances_raised_by ON public.grievances(raised_by);
CREATE INDEX IF NOT EXISTS idx_grievances_type_id ON public.grievances(type_id);
CREATE INDEX IF NOT EXISTS idx_grievances_dept_id ON public.grievances(current_department_id);
CREATE INDEX IF NOT EXISTS idx_grievances_assignee_id ON public.grievances(current_assignee_id);
CREATE INDEX IF NOT EXISTS idx_grievances_status ON public.grievances(status);
CREATE INDEX IF NOT EXISTS idx_grievances_submitted_at ON public.grievances(submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_grievance_assignments_grievance ON public.grievance_assignments(grievance_id);
CREATE INDEX IF NOT EXISTS idx_grievance_assignments_assigned_to ON public.grievance_assignments(assigned_to);
CREATE INDEX IF NOT EXISTS idx_grievance_approvals_grievance ON public.grievance_approvals(grievance_id);
CREATE INDEX IF NOT EXISTS idx_grievance_documents_grievance ON public.grievance_documents(grievance_id);
CREATE INDEX IF NOT EXISTS idx_grievance_corrections_grievance ON public.grievance_corrections(grievance_id);
CREATE INDEX IF NOT EXISTS idx_grievance_comments_grievance ON public.grievance_comments(grievance_id);
CREATE INDEX IF NOT EXISTS idx_grievance_status_history_grievance ON public.grievance_status_history(grievance_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_dedup ON public.notification_logs(dedup_key);
CREATE INDEX IF NOT EXISTS idx_notification_logs_grievance ON public.notification_logs(grievance_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_created ON public.notification_logs(created_at DESC);

-- ----------------------------------------------------------------------------
-- 17. RBAC & Helper Functions
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_permission(lookup_user_id UUID, perm_code TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users u
    JOIN public.role_permissions rp ON rp.role_id = u.role_id
    JOIN public.permissions p ON p.id = rp.permission_id
    WHERE u.id = lookup_user_id
      AND u.is_active = TRUE
      AND p.code = perm_code
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff(lookup_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users u
    JOIN public.roles r ON r.id = u.role_id
    WHERE u.id = lookup_user_id
      AND u.is_active = TRUE
      AND r.name != 'Admission Applicant'
  );
$$;

CREATE OR REPLACE FUNCTION public.generate_grievance_reference()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    next_val BIGINT;
    year_str TEXT;
BEGIN
    IF NEW.reference_number IS NULL OR NEW.reference_number = '' THEN
        next_val := nextval('public.grievance_reference_seq');
        year_str := to_char(CURRENT_DATE, 'YYYY');
        NEW.reference_number := 'GRV-' || year_str || '-' || lpad(next_val::TEXT, 5, '0');
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_grievance_reference ON public.grievances;
CREATE TRIGGER trg_set_grievance_reference
BEFORE INSERT ON public.grievances
FOR EACH ROW
EXECUTE FUNCTION public.generate_grievance_reference();

CREATE OR REPLACE FUNCTION public.update_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_update_timestamp_departments ON public.departments;
CREATE TRIGGER trg_update_timestamp_departments
BEFORE UPDATE ON public.departments
FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

DROP TRIGGER IF EXISTS trg_update_timestamp_users ON public.users;
CREATE TRIGGER trg_update_timestamp_users
BEFORE UPDATE ON public.users
FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

DROP TRIGGER IF EXISTS trg_update_timestamp_grievances ON public.grievances;
CREATE TRIGGER trg_update_timestamp_grievances
BEFORE UPDATE ON public.grievances
FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

-- ----------------------------------------------------------------------------
-- 18. Automatic User Registration Trigger on auth.users
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    target_role_id UUID;
    target_department_id UUID;
    user_name TEXT;
    user_phone TEXT;
BEGIN
    user_name := COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1));
    user_phone := NEW.raw_user_meta_data->>'phone';

    -- Priority 1: Role explicitly supplied via raw_user_meta_data
    IF NEW.raw_user_meta_data->>'role' IS NOT NULL THEN
        SELECT id INTO target_role_id FROM public.roles WHERE name = NEW.raw_user_meta_data->>'role' LIMIT 1;
        SELECT id INTO target_department_id FROM public.departments WHERE name = NEW.raw_user_meta_data->>'department' LIMIT 1;
    -- Priority 2: Admin Office for saad.sayed.ssa@gmail.com or email containing 'admin'
    ELSIF LOWER(NEW.email) = LOWER('saad.sayed.ssa@gmail.com') OR LOWER(NEW.email) LIKE '%admin%' THEN
        SELECT id INTO target_role_id FROM public.roles WHERE name = 'Admin Office' LIMIT 1;
        SELECT id INTO target_department_id FROM public.departments WHERE name = 'Admin Office' LIMIT 1;
    -- Priority 3: Software Team for email containing 'software'
    ELSIF LOWER(NEW.email) LIKE '%software%' THEN
        SELECT id INTO target_role_id FROM public.roles WHERE name = 'Software Team' LIMIT 1;
        SELECT id INTO target_department_id FROM public.departments WHERE name = 'Software Team' LIMIT 1;
    -- Priority 4: Accountant for email containing 'account' or 'finance'
    ELSIF LOWER(NEW.email) LIKE '%account%' OR LOWER(NEW.email) LIKE '%finance%' THEN
        SELECT id INTO target_role_id FROM public.roles WHERE name = 'Accountant' LIMIT 1;
        SELECT id INTO target_department_id FROM public.departments WHERE name = 'Accounts & Finance' LIMIT 1;
    -- Priority 5: Default to Admission Applicant (zero manual onboarding for applicants)
    ELSE
        SELECT id INTO target_role_id FROM public.roles WHERE name = 'Admission Applicant' LIMIT 1;
        target_department_id := NULL;
    END IF;

    IF target_role_id IS NULL THEN
        SELECT id INTO target_role_id FROM public.roles WHERE name = 'Admission Applicant' LIMIT 1;
    END IF;

    INSERT INTO public.users (id, email, name, phone, role_id, department_id, is_active)
    VALUES (NEW.id, NEW.email, user_name, user_phone, target_role_id, target_department_id, TRUE)
    ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        name = COALESCE(EXCLUDED.name, public.users.name),
        phone = COALESCE(EXCLUDED.phone, public.users.phone),
        role_id = COALESCE(EXCLUDED.role_id, public.users.role_id),
        department_id = COALESCE(EXCLUDED.department_id, public.users.department_id),
        updated_at = now();

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_auth_user();

-- ----------------------------------------------------------------------------
-- 19. Automatic Grievance Triage & Assignment Triggers
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.auto_assign_grievance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    dept_id UUID;
    dept_name TEXT;
    target_role_name TEXT;
    candidate_staff_id UUID;
BEGIN
    -- 1. Resolve destination department from grievance_types if not provided
    IF NEW.current_department_id IS NULL THEN
        SELECT gt.department_id INTO dept_id
        FROM public.grievance_types gt
        WHERE gt.id = NEW.type_id;
        NEW.current_department_id := dept_id;
    ELSE
        dept_id := NEW.current_department_id;
    END IF;

    -- 2. Identify target staff role from department name
    IF dept_id IS NOT NULL THEN
        SELECT d.name INTO dept_name
        FROM public.departments d
        WHERE d.id = dept_id;

        IF dept_name ILIKE '%Software%' THEN
            target_role_name := 'Software Team';
        ELSIF dept_name ILIKE '%Account%' OR dept_name ILIKE '%Finance%' THEN
            target_role_name := 'Accountant';
        END IF;
    END IF;

    -- 3. If target role found, find active staff with lowest workload
    IF target_role_name IS NOT NULL THEN
        SELECT u.id INTO candidate_staff_id
        FROM public.users u
        JOIN public.roles r ON r.id = u.role_id
        WHERE r.name = target_role_name
          AND u.is_active = TRUE
        ORDER BY (
            SELECT COUNT(*)
            FROM public.grievances g
            WHERE g.current_assignee_id = u.id
              AND g.status NOT IN ('resolved', 'rejected', 'closed')
        ) ASC,
        u.created_at ASC
        LIMIT 1;
    END IF;

    -- 4. FALLBACK: If no staff found for target role, assign to Admin Office or any available staff
    IF candidate_staff_id IS NULL THEN
        SELECT u.id INTO candidate_staff_id
        FROM public.users u
        JOIN public.roles r ON r.id = u.role_id
        WHERE r.name = 'Admin Office' AND u.is_active = TRUE
        LIMIT 1;

        IF candidate_staff_id IS NULL THEN
            SELECT u.id INTO candidate_staff_id
            FROM public.users u
            JOIN public.roles r ON r.id = u.role_id
            WHERE r.name != 'Admission Applicant' AND u.is_active = TRUE
            ORDER BY u.created_at ASC
            LIMIT 1;
        END IF;
    END IF;

    -- 5. If staff member is available, set current_assignee_id and advance to under_review
    IF candidate_staff_id IS NOT NULL THEN
        NEW.current_assignee_id := candidate_staff_id;
        IF NEW.status IS NULL OR NEW.status = 'submitted' THEN
            NEW.status := 'under_review';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auto_assign_grievance ON public.grievances;
CREATE TRIGGER trg_auto_assign_grievance
BEFORE INSERT ON public.grievances
FOR EACH ROW
EXECUTE FUNCTION public.auto_assign_grievance();

CREATE OR REPLACE FUNCTION public.log_auto_grievance_assignment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    admin_id UUID;
    assignee_name TEXT;
    role_name TEXT;
BEGIN
    IF NEW.current_assignee_id IS NOT NULL THEN
        SELECT u.id INTO admin_id
        FROM public.users u
        JOIN public.roles r ON r.id = u.role_id
        WHERE r.name = 'Admin Office' AND u.is_active = TRUE
        LIMIT 1;

        IF admin_id IS NULL THEN
            admin_id := NEW.current_assignee_id;
        END IF;

        SELECT u.name, r.name INTO assignee_name, role_name
        FROM public.users u
        LEFT JOIN public.roles r ON r.id = u.role_id
        WHERE u.id = NEW.current_assignee_id;

        INSERT INTO public.grievance_assignments (
            grievance_id,
            assigned_to,
            assigned_by,
            assigned_at,
            status,
            remarks
        ) VALUES (
            NEW.id,
            NEW.current_assignee_id,
            admin_id,
            now(),
            'assigned',
            'Auto-assigned to ' || COALESCE(assignee_name, 'staff member') || ' (' || COALESCE(role_name, 'Staff') || ') via workload-balanced routing.'
        );

        INSERT INTO public.grievance_status_history (
            grievance_id,
            old_status,
            new_status,
            changed_by,
            remarks
        ) VALUES (
            NEW.id,
            'submitted',
            'under_review',
            admin_id,
            'Auto-triaged & assigned to ' || COALESCE(assignee_name, 'department staff') || ' for review.'
        );
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_auto_assignment ON public.grievances;
CREATE TRIGGER trg_log_auto_assignment
AFTER INSERT ON public.grievances
FOR EACH ROW
EXECUTE FUNCTION public.log_auto_grievance_assignment();

-- ----------------------------------------------------------------------------
-- 20. Initial Essential Configuration & Lookups
-- ----------------------------------------------------------------------------
-- Standard Departments
INSERT INTO public.departments (name, description) VALUES
    ('Admin Office', 'Central administration, triage, routing and audit monitoring'),
    ('Software Team', 'Technical system operations, document verification and correction implementation'),
    ('Accounts & Finance', 'Payment verification, transaction auditing and fee reconciliation')
ON CONFLICT (name) DO NOTHING;

-- Standard Roles
INSERT INTO public.roles (name, description) VALUES
    ('Admin Office', 'Triage, assignment, queue oversight and grievance auditing'),
    ('Software Team', 'Personal detail corrections, document verification and implementation'),
    ('Accountant', 'Payment disputes, transaction audit and financial resolution'),
    ('Admission Applicant', 'External applicant raising and tracking admission grievances')
ON CONFLICT (name) DO NOTHING;

-- Granular Explicit Permissions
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

-- Map Explicit Permissions to Roles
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

-- Standard Grievance Types mapped to responsible department
INSERT INTO public.grievance_types (name, description, department_id)
SELECT 'Personal Detail Correction', 'Requests to correct personal, academic, or category information', d.id
FROM public.departments d WHERE d.name = 'Software Team'
ON CONFLICT DO NOTHING;

INSERT INTO public.grievance_types (name, description, department_id)
SELECT 'Payment-Related Issue', 'Issues concerning admission fees, failed transactions, duplicate charges, or refunds', d.id
FROM public.departments d WHERE d.name = 'Accounts & Finance'
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- 21. Row Level Security (RLS) Policies (Clean & Idempotent)
-- ----------------------------------------------------------------------------
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grievance_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grievances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grievance_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grievance_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grievance_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grievance_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grievance_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grievance_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

-- Read policies for metadata lookups
DROP POLICY IF EXISTS "Allow authenticated read departments" ON public.departments;
CREATE POLICY "Allow authenticated read departments" ON public.departments
    FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow authenticated read roles" ON public.roles;
CREATE POLICY "Allow authenticated read roles" ON public.roles
    FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow authenticated read permissions" ON public.permissions;
CREATE POLICY "Allow authenticated read permissions" ON public.permissions
    FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow authenticated read role_permissions" ON public.role_permissions;
CREATE POLICY "Allow authenticated read role_permissions" ON public.role_permissions
    FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow authenticated read grievance_types" ON public.grievance_types;
CREATE POLICY "Allow authenticated read grievance_types" ON public.grievance_types
    FOR SELECT TO authenticated USING (true);

-- Users Table Policies
DROP POLICY IF EXISTS "Users can read own profile" ON public.users;
CREATE POLICY "Users can read own profile" ON public.users
    FOR SELECT TO authenticated
    USING (id = auth.uid() OR public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "Users can update own basic profile" ON public.users;
CREATE POLICY "Users can update own basic profile" ON public.users
    FOR UPDATE TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "Staff managers can update staff roles" ON public.users;
CREATE POLICY "Staff managers can update staff roles" ON public.users
    FOR UPDATE TO authenticated
    USING (public.has_permission(auth.uid(), 'staff:manage'));

-- Grievances Table Policies
DROP POLICY IF EXISTS "Applicants read own grievances, staff read all" ON public.grievances;
CREATE POLICY "Applicants read own grievances, staff read all" ON public.grievances
    FOR SELECT TO authenticated
    USING (raised_by = auth.uid() OR public.has_permission(auth.uid(), 'grievances:view_all'));

DROP POLICY IF EXISTS "Applicants can create grievances" ON public.grievances;
CREATE POLICY "Applicants can create grievances" ON public.grievances
    FOR INSERT TO authenticated
    WITH CHECK (raised_by = auth.uid());

DROP POLICY IF EXISTS "Staff can update grievances" ON public.grievances;
CREATE POLICY "Staff can update grievances" ON public.grievances
    FOR UPDATE TO authenticated
    USING (public.has_permission(auth.uid(), 'grievances:view_all'));

-- Grievance Documents Policies
DROP POLICY IF EXISTS "Applicants read own documents, staff read all" ON public.grievance_documents;
CREATE POLICY "Applicants read own documents, staff read all" ON public.grievance_documents
    FOR SELECT TO authenticated
    USING (uploaded_by = auth.uid() OR public.has_permission(auth.uid(), 'grievances:view_all'));

DROP POLICY IF EXISTS "Applicants and staff can upload documents" ON public.grievance_documents;
CREATE POLICY "Applicants and staff can upload documents" ON public.grievance_documents
    FOR INSERT TO authenticated
    WITH CHECK (uploaded_by = auth.uid() OR public.has_permission(auth.uid(), 'grievances:view_all'));

DROP POLICY IF EXISTS "Authorized staff can verify documents" ON public.grievance_documents;
CREATE POLICY "Authorized staff can verify documents" ON public.grievance_documents
    FOR UPDATE TO authenticated
    USING (public.has_permission(auth.uid(), 'grievances:verify_docs'));

-- Grievance Comments Policies
DROP POLICY IF EXISTS "Comments visibility policy" ON public.grievance_comments;
CREATE POLICY "Comments visibility policy" ON public.grievance_comments
    FOR SELECT TO authenticated
    USING (
        (is_internal = FALSE AND grievance_id IN (SELECT id FROM public.grievances WHERE raised_by = auth.uid()))
        OR
        public.has_permission(auth.uid(), 'grievances:view_all')
    );

DROP POLICY IF EXISTS "Insert comments policy" ON public.grievance_comments;
CREATE POLICY "Insert comments policy" ON public.grievance_comments
    FOR INSERT TO authenticated
    WITH CHECK (
        (user_id = auth.uid() AND is_internal = FALSE AND grievance_id IN (SELECT id FROM public.grievances WHERE raised_by = auth.uid()))
        OR
        (user_id = auth.uid() AND public.has_permission(auth.uid(), 'grievances:add_internal_comment'))
    );

-- Grievance Corrections Policies
DROP POLICY IF EXISTS "Corrections read policy" ON public.grievance_corrections;
CREATE POLICY "Corrections read policy" ON public.grievance_corrections
    FOR SELECT TO authenticated
    USING (
        grievance_id IN (SELECT id FROM public.grievances WHERE raised_by = auth.uid())
        OR
        public.has_permission(auth.uid(), 'grievances:view_all')
    );

DROP POLICY IF EXISTS "Corrections insert policy" ON public.grievance_corrections;
CREATE POLICY "Corrections insert policy" ON public.grievance_corrections
    FOR INSERT TO authenticated
    WITH CHECK (
        grievance_id IN (SELECT id FROM public.grievances WHERE raised_by = auth.uid())
        OR
        public.has_permission(auth.uid(), 'grievances:view_all')
    );

DROP POLICY IF EXISTS "Corrections update policy" ON public.grievance_corrections;
CREATE POLICY "Corrections update policy" ON public.grievance_corrections
    FOR UPDATE TO authenticated
    USING (
        public.has_permission(auth.uid(), 'grievances:approve_correction')
        OR
        public.has_permission(auth.uid(), 'grievances:implement_correction')
    );

-- Grievance Assignments Policies
DROP POLICY IF EXISTS "Assignments read policy" ON public.grievance_assignments;
CREATE POLICY "Assignments read policy" ON public.grievance_assignments
    FOR SELECT TO authenticated
    USING (public.has_permission(auth.uid(), 'grievances:view_all'));

DROP POLICY IF EXISTS "Assignments insert/update policy" ON public.grievance_assignments;
CREATE POLICY "Assignments insert/update policy" ON public.grievance_assignments
    FOR ALL TO authenticated
    USING (public.has_permission(auth.uid(), 'grievances:assign') OR assigned_to = auth.uid());

-- Grievance Approvals Policies
DROP POLICY IF EXISTS "Approvals read policy" ON public.grievance_approvals;
CREATE POLICY "Approvals read policy" ON public.grievance_approvals
    FOR SELECT TO authenticated
    USING (public.has_permission(auth.uid(), 'grievances:view_all'));

DROP POLICY IF EXISTS "Approvals write policy" ON public.grievance_approvals;
CREATE POLICY "Approvals write policy" ON public.grievance_approvals
    FOR ALL TO authenticated
    USING (public.has_permission(auth.uid(), 'grievances:approve_correction'));

-- Grievance Status History Policies
DROP POLICY IF EXISTS "Status history read policy" ON public.grievance_status_history;
CREATE POLICY "Status history read policy" ON public.grievance_status_history
    FOR SELECT TO authenticated
    USING (
        grievance_id IN (SELECT id FROM public.grievances WHERE raised_by = auth.uid())
        OR
        public.has_permission(auth.uid(), 'grievances:view_all')
    );

DROP POLICY IF EXISTS "Status history insert policy" ON public.grievance_status_history;
CREATE POLICY "Status history insert policy" ON public.grievance_status_history
    FOR INSERT TO authenticated
    WITH CHECK (true);

-- Notification Logs Policies
DROP POLICY IF EXISTS "Staff can view notification logs" ON public.notification_logs;
CREATE POLICY "Staff can view notification logs" ON public.notification_logs
    FOR SELECT TO authenticated
    USING (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "Service role can manage notification logs" ON public.notification_logs;
CREATE POLICY "Service role can manage notification logs" ON public.notification_logs
    FOR ALL TO service_role
    USING (true)
    WITH CHECK (true);

-- ----------------------------------------------------------------------------
-- 22. Supabase Storage Bucket Setup for Documents
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('grievance-documents', 'grievance-documents', FALSE)
ON CONFLICT (id) DO UPDATE SET public = FALSE;

DROP POLICY IF EXISTS "Allow authenticated users to upload documents" ON storage.objects;
CREATE POLICY "Allow authenticated users to upload documents"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'grievance-documents');

DROP POLICY IF EXISTS "Allow authorized users to read documents" ON storage.objects;
CREATE POLICY "Allow authorized users to read documents"
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'grievance-documents'
    AND (
        auth.uid() = owner
        OR public.has_permission(auth.uid(), 'grievances:view_all')
    )
);

-- ----------------------------------------------------------------------------
-- 23. Backfill existing auth.users into public.users with appropriate roles
-- ----------------------------------------------------------------------------
INSERT INTO public.users (id, email, name, phone, role_id, department_id, is_active)
SELECT 
    au.id,
    au.email,
    COALESCE(au.raw_user_meta_data->>'name', split_part(au.email, '@', 1)),
    au.raw_user_meta_data->>'phone',
    CASE 
        WHEN LOWER(au.email) = LOWER('saad.sayed.ssa@gmail.com') OR LOWER(au.email) LIKE '%admin%' 
        THEN (SELECT id FROM public.roles WHERE name = 'Admin Office' LIMIT 1)
        WHEN LOWER(au.email) LIKE '%software%' 
        THEN (SELECT id FROM public.roles WHERE name = 'Software Team' LIMIT 1)
        WHEN LOWER(au.email) LIKE '%account%' OR LOWER(au.email) LIKE '%finance%' 
        THEN (SELECT id FROM public.roles WHERE name = 'Accountant' LIMIT 1)
        ELSE (SELECT id FROM public.roles WHERE name = 'Admission Applicant' LIMIT 1)
    END,
    CASE 
        WHEN LOWER(au.email) = LOWER('saad.sayed.ssa@gmail.com') OR LOWER(au.email) LIKE '%admin%' 
        THEN (SELECT id FROM public.departments WHERE name = 'Admin Office' LIMIT 1)
        WHEN LOWER(au.email) LIKE '%software%' 
        THEN (SELECT id FROM public.departments WHERE name = 'Software Team' LIMIT 1)
        WHEN LOWER(au.email) LIKE '%account%' OR LOWER(au.email) LIKE '%finance%' 
        THEN (SELECT id FROM public.departments WHERE name = 'Accounts & Finance' LIMIT 1)
        ELSE NULL
    END,
    TRUE
FROM auth.users au
ON CONFLICT (id) DO UPDATE
SET 
    email = EXCLUDED.email,
    name = COALESCE(EXCLUDED.name, public.users.name),
    role_id = EXCLUDED.role_id,
    department_id = EXCLUDED.department_id,
    updated_at = now();

-- ----------------------------------------------------------------------------
-- 24. Backfill: Automatically assign any unassigned grievances in the queue
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    grv_rec RECORD;
    target_role_name TEXT;
    candidate_staff_id UUID;
    admin_id UUID;
    assignee_name TEXT;
    role_name TEXT;
BEGIN
    SELECT u.id INTO admin_id
    FROM public.users u
    JOIN public.roles ao ON ao.id = u.role_id
    WHERE ao.name = 'Admin Office' AND u.is_active = TRUE
    LIMIT 1;

    FOR grv_rec IN
        SELECT g.id, g.type_id, g.current_department_id, d.name AS dept_name
        FROM public.grievances g
        LEFT JOIN public.departments d ON d.id = g.current_department_id
        WHERE g.current_assignee_id IS NULL AND g.status IN ('submitted', 'under_review')
    LOOP
        target_role_name := NULL;
        candidate_staff_id := NULL;

        IF grv_rec.dept_name ILIKE '%Software%' THEN
            target_role_name := 'Software Team';
        ELSIF grv_rec.dept_name ILIKE '%Account%' OR grv_rec.dept_name ILIKE '%Finance%' THEN
            target_role_name := 'Accountant';
        END IF;

        IF target_role_name IS NOT NULL THEN
            SELECT u.id INTO candidate_staff_id
            FROM public.users u
            JOIN public.roles ro ON ro.id = u.role_id
            WHERE ro.name = target_role_name AND u.is_active = TRUE
            ORDER BY (
                SELECT COUNT(*) FROM public.grievances g2
                WHERE g2.current_assignee_id = u.id AND g2.status NOT IN ('resolved', 'rejected', 'closed')
            ) ASC, u.created_at ASC
            LIMIT 1;
        END IF;

        -- Fallback to Admin Office or any active staff
        IF candidate_staff_id IS NULL THEN
            SELECT u.id INTO candidate_staff_id
            FROM public.users u
            JOIN public.roles ao ON ao.id = u.role_id
            WHERE ao.name = 'Admin Office' AND u.is_active = TRUE
            LIMIT 1;

            IF candidate_staff_id IS NULL THEN
                SELECT u.id INTO candidate_staff_id
                FROM public.users u
                JOIN public.roles ao ON ao.id = u.role_id
                WHERE ao.name != 'Admission Applicant' AND u.is_active = TRUE
                ORDER BY u.created_at ASC
                LIMIT 1;
            END IF;
        END IF;

        IF candidate_staff_id IS NOT NULL THEN
            UPDATE public.grievances
            SET current_assignee_id = candidate_staff_id,
                status = 'under_review',
                updated_at = now()
            WHERE id = grv_rec.id;

            SELECT u.name, ro.name INTO assignee_name, role_name
            FROM public.users u
            LEFT JOIN public.roles ro ON ro.id = u.role_id
            WHERE u.id = candidate_staff_id;

            INSERT INTO public.grievance_assignments (
                grievance_id, assigned_to, assigned_by, assigned_at, status, remarks
            ) VALUES (
                grv_rec.id, candidate_staff_id, COALESCE(admin_id, candidate_staff_id), now(), 'assigned',
                'Auto-assigned to ' || COALESCE(assignee_name, 'staff member') || ' (' || COALESCE(role_name, 'Staff') || ') via workload-balanced routing.'
            );

            INSERT INTO public.grievance_status_history (
                grievance_id, old_status, new_status, changed_by, remarks
            ) VALUES (
                grv_rec.id, 'submitted', 'under_review', COALESCE(admin_id, candidate_staff_id),
                'Auto-triaged & assigned to ' || COALESCE(assignee_name, 'department staff') || ' for review.'
            );
        END IF;
    END LOOP;
END;
$$;

-- Verification Summary
SELECT 
    (SELECT COUNT(*) FROM public.departments) AS departments_count,
    (SELECT COUNT(*) FROM public.roles) AS roles_count,
    (SELECT COUNT(*) FROM public.permissions) AS permissions_count,
    (SELECT COUNT(*) FROM public.role_permissions) AS role_permissions_count,
    (SELECT COUNT(*) FROM public.grievance_types) AS grievance_types_count,
    (SELECT COUNT(*) FROM public.users) AS users_count,
    (SELECT COUNT(*) FROM public.grievances) AS grievances_count;
