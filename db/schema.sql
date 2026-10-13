--supa and post both compatible

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Supporting table: required by department_id fields in the supplied diagram.
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT
);

CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(320) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    phone VARCHAR(30),
    role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
    department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.grievance_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    description TEXT,
    department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
    CONSTRAINT uq_grievance_types_name_department UNIQUE (name, department_id)
);

CREATE TABLE IF NOT EXISTS public.grievances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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

CREATE TABLE IF NOT EXISTS public.grievance_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grievance_id UUID NOT NULL REFERENCES public.grievances(id) ON DELETE CASCADE,
    document_type VARCHAR(100) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    storage_path TEXT NOT NULL,
    uploaded_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    verification_status VARCHAR(30) NOT NULL DEFAULT 'pending',
    verified_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_grievance_document_verification CHECK (
        verification_status IN ('pending', 'verified', 'rejected')
    )
);

CREATE TABLE IF NOT EXISTS public.grievance_corrections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grievance_id UUID NOT NULL REFERENCES public.grievances(id) ON DELETE CASCADE,
    field_name VARCHAR(100) NOT NULL,
    old_value TEXT,
    requested_value TEXT NOT NULL,
    approved_value TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    requested_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approved_at TIMESTAMPTZ,
    implemented_at TIMESTAMPTZ,
    remarks TEXT,
    CONSTRAINT chk_grievance_correction_status CHECK (
        status IN ('pending', 'approved', 'rejected', 'implemented', 'cancelled')
    )
);

CREATE TABLE IF NOT EXISTS public.grievance_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grievance_id UUID NOT NULL REFERENCES public.grievances(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    comment TEXT NOT NULL,
    is_internal BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.grievance_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grievance_id UUID NOT NULL REFERENCES public.grievances(id) ON DELETE CASCADE,
    old_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    changed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    remarks TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_role_id
    ON public.users(role_id);
CREATE INDEX IF NOT EXISTS idx_users_department_id
    ON public.users(department_id);
CREATE INDEX IF NOT EXISTS idx_grievance_types_department_id
    ON public.grievance_types(department_id);
CREATE INDEX IF NOT EXISTS idx_grievances_raised_by
    ON public.grievances(raised_by);
CREATE INDEX IF NOT EXISTS idx_grievances_type_id
    ON public.grievances(type_id);
CREATE INDEX IF NOT EXISTS idx_grievances_status
    ON public.grievances(status);
CREATE INDEX IF NOT EXISTS idx_grievances_priority
    ON public.grievances(priority);
CREATE INDEX IF NOT EXISTS idx_grievances_current_department
    ON public.grievances(current_department_id);
CREATE INDEX IF NOT EXISTS idx_grievances_current_assignee
    ON public.grievances(current_assignee_id);
CREATE INDEX IF NOT EXISTS idx_grievances_submitted_at
    ON public.grievances(submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_assignments_grievance_id
    ON public.grievance_assignments(grievance_id);
CREATE INDEX IF NOT EXISTS idx_assignments_assigned_to
    ON public.grievance_assignments(assigned_to);
CREATE INDEX IF NOT EXISTS idx_approvals_grievance_id
    ON public.grievance_approvals(grievance_id);
CREATE INDEX IF NOT EXISTS idx_approvals_approver_id
    ON public.grievance_approvals(approver_id);
CREATE INDEX IF NOT EXISTS idx_documents_grievance_id
    ON public.grievance_documents(grievance_id);
CREATE INDEX IF NOT EXISTS idx_corrections_grievance_id
    ON public.grievance_corrections(grievance_id);
CREATE INDEX IF NOT EXISTS idx_comments_grievance_created
    ON public.grievance_comments(grievance_id, created_at);
CREATE INDEX IF NOT EXISTS idx_status_history_grievance_created
    ON public.grievance_status_history(grievance_id, created_at);

COMMIT;

-- Supabase note:
--when using supabase need to make to setup the auth flow and user table ko secure karna padega with Row level security
