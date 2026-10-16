-- ============================================================================
-- Workload-Balanced Auto-Assignment Triggers & Migration
-- Dwarkadas J. Sanghvi College of Engineering - Grievance Portal
-- ============================================================================
-- When an applicant raises a grievance:
-- 1. Automatically maps and routes the grievance to the respective department
--    (Personal Detail Correction -> Software Team, Payment Issues -> Accounts & Finance).
-- 2. Automatically selects an active staff member using least-loaded round-robin distribution.
-- 3. Sets current_assignee_id and advances status from 'submitted' to 'under_review'.
-- 4. Records the assignment in grievance_assignments and grievance_status_history.
-- ============================================================================

-- Function 1: BEFORE INSERT Trigger to set department, assignee, and initial active status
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

    -- 2. Identify the target staff role from department name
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

    -- 3. If target role found, find the active staff member with the lowest active workload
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

        -- 4. If an active staff member is available, assign and transition to 'under_review'
        IF candidate_staff_id IS NOT NULL THEN
            NEW.current_assignee_id := candidate_staff_id;
            IF NEW.status IS NULL OR NEW.status = 'submitted' THEN
                NEW.status := 'under_review';
            END IF;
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


-- Function 2: AFTER INSERT Trigger to log assignment history and audit trail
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
        -- Find an Admin Office user to attribute as assigned_by, or fallback to the assignee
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

        -- Insert into grievance_assignments history table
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

        -- Record triage transition in grievance_status_history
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
-- Backfill: Automatically assign any existing unassigned grievances in queue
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
    -- Lookup Admin Office user for audit attribution (use alias ao to avoid shadowing)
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
                    'Auto-assigned to ' || COALESCE(assignee_name, 'staff member') || ' via workload-balanced routing.'
                );

                INSERT INTO public.grievance_status_history (
                    grievance_id, old_status, new_status, changed_by, remarks
                ) VALUES (
                    grv_rec.id, 'submitted', 'under_review', COALESCE(admin_id, candidate_staff_id),
                    'Auto-triaged & assigned to ' || COALESCE(assignee_name, 'department staff') || ' for review.'
                );
            END IF;
        END IF;
    END LOOP;
END;
$$;
