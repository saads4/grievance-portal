/**
 * Workload-Balanced Auto-Assignment Engine
 * Automatically routes and assigns grievances to active staff members
 * (e.g., Software Team for Personal Detail Corrections, Accountant for Payment Issues)
 * using least-loaded round-robin distribution.
 */

export async function autoAssignGrievance(adminSupabase, grievanceId) {
  try {
    if (!grievanceId) {
      return { success: false, error: 'grievanceId is required' };
    }

    // 1. Fetch current grievance details
    const { data: grievance, error: fetchErr } = await adminSupabase
      .from('grievances')
      .select(`
        id,
        reference_number,
        status,
        type_id,
        current_department_id,
        current_assignee_id,
        grievance_types:type_id (
          id,
          name,
          department_id,
          departments:department_id (
            id,
            name
          )
        ),
        departments:current_department_id (
          id,
          name
        )
      `)
      .eq('id', grievanceId)
      .single();

    if (fetchErr || !grievance) {
      console.warn('[AutoAssign] Grievance not found:', grievanceId, fetchErr);
      return { success: false, error: 'Grievance not found' };
    }

    // If already assigned to an individual staff member, no auto-assignment needed
    if (grievance.current_assignee_id) {
      return {
        success: true,
        alreadyAssigned: true,
        assigneeId: grievance.current_assignee_id,
      };
    }

    // 2. Identify target department and role
    const typeName = grievance.grievance_types?.name || '';
    const deptName =
      grievance.departments?.name ||
      grievance.grievance_types?.departments?.name ||
      '';

    let targetRoleName = null;
    let targetDeptId =
      grievance.current_department_id ||
      grievance.grievance_types?.department_id ||
      null;

    if (typeName.toLowerCase().includes('correction') || typeName.toLowerCase().includes('detail') || deptName.toLowerCase().includes('software')) {
      targetRoleName = 'Software Team';
    } else if (typeName.toLowerCase().includes('payment') || deptName.toLowerCase().includes('account') || deptName.toLowerCase().includes('finance')) {
      targetRoleName = 'Accountant';
    }

    // Fallback: If department ID not set, lookup department by target role
    if (!targetDeptId && targetRoleName) {
      const searchDept = targetRoleName === 'Software Team' ? 'Software Team' : 'Accounts & Finance';
      const { data: matchedDept } = await adminSupabase
        .from('departments')
        .select('id')
        .ilike('name', `%${searchDept}%`)
        .limit(1)
        .maybeSingle();

      if (matchedDept?.id) {
        targetDeptId = matchedDept.id;
      }
    }

    if (!targetRoleName) {
      console.log(`[AutoAssign] No specific role mapping found for type "${typeName}" / dept "${deptName}".`);
      return { success: true, skipped: true, reason: 'unmapped_type' };
    }

    // 3. Find active staff members with the target role
    let { data: candidates, error: candidateErr } = await adminSupabase
      .from('users')
      .select(`
        id,
        name,
        email,
        created_at,
        roles!inner (
          id,
          name
        )
      `)
      .eq('is_active', true)
      .eq('roles.name', targetRoleName);

    // Fallback: If no staff found with target role, route to active Admin Office or any available staff
    if (candidateErr || !candidates || candidates.length === 0) {
      console.warn(`[AutoAssign] No active staff found for role "${targetRoleName}". Falling back to active Admin Office/staff.`);
      const { data: fallbackStaff } = await adminSupabase
        .from('users')
        .select(`
          id,
          name,
          email,
          created_at,
          roles!inner (
            id,
            name
          )
        `)
        .eq('is_active', true)
        .neq('roles.name', 'Admission Applicant');

      if (fallbackStaff && fallbackStaff.length > 0) {
        candidates = fallbackStaff;
      } else {
        console.warn('[AutoAssign] Zero staff accounts found in database. Case remains unassigned.');
        return { success: true, skipped: true, reason: 'no_staff_registered_in_system' };
      }
    }

    // 4. Calculate active workload (unresolved cases) for each candidate to achieve balanced assignment
    const candidateWorkloads = await Promise.all(
      candidates.map(async (candidate) => {
        const { count, error: countErr } = await adminSupabase
          .from('grievances')
          .select('id', { count: 'exact', head: true })
          .eq('current_assignee_id', candidate.id)
          .not('status', 'in', '("resolved","rejected","closed")');

        return {
          ...candidate,
          activeCount: countErr ? 0 : count || 0,
        };
      })
    );

    // Sort by lowest active count, then earliest created (fair round-robin)
    candidateWorkloads.sort((a, b) => {
      if (a.activeCount !== b.activeCount) {
        return a.activeCount - b.activeCount;
      }
      return new Date(a.created_at) - new Date(b.created_at);
    });

    const chosenStaff = candidateWorkloads[0];

    // 5. Lookup an Admin Office user to attribute as the assigner for audit history
    const { data: adminUser } = await adminSupabase
      .from('users')
      .select('id')
      .eq('is_active', true)
      .eq('roles.name', 'Admin Office')
      .limit(1)
      .maybeSingle();

    const assignedById = adminUser?.id || chosenStaff.id;

    // 6. Update the grievance record
    const newStatus = grievance.status === 'submitted' ? 'under_review' : grievance.status;
    const { error: updateErr } = await adminSupabase
      .from('grievances')
      .update({
        current_department_id: targetDeptId,
        current_assignee_id: chosenStaff.id,
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', grievanceId);

    if (updateErr) {
      console.error('[AutoAssign] Failed to update grievance assignee:', updateErr);
      return { success: false, error: updateErr.message };
    }

    // 7. Insert into grievance_assignments history table
    await adminSupabase.from('grievance_assignments').insert({
      grievance_id: grievanceId,
      assigned_to: chosenStaff.id,
      assigned_by: assignedById,
      status: 'assigned',
      remarks: `Auto-assigned to ${chosenStaff.name} (${targetRoleName}) via workload balancing (${chosenStaff.activeCount} active cases).`,
    });

    // 8. Record audit transition in grievance_status_history
    if (grievance.status === 'submitted') {
      await adminSupabase.from('grievance_status_history').insert({
        grievance_id: grievanceId,
        old_status: 'submitted',
        new_status: 'under_review',
        changed_by: assignedById,
        remarks: `Auto-triaged & assigned to ${chosenStaff.name} (${targetRoleName}) for review.`,
      });
    }

    console.log(
      `[AutoAssign] Grievance ${grievance.reference_number || grievanceId} auto-assigned to ${chosenStaff.name} (${targetRoleName}, active: ${chosenStaff.activeCount})`
    );

    return {
      success: true,
      assigned: true,
      assignee: chosenStaff,
      departmentId: targetDeptId,
      targetRole: targetRoleName,
      newStatus,
    };
  } catch (err) {
    console.error('[AutoAssign] Unexpected exception in autoAssignGrievance:', err);
    return { success: false, error: err.message };
  }
}
