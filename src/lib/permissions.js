/**
 * Database-Driven Permission Service
 * Resolves permissions dynamically from public.role_permissions without hardcoding roles throughout the app.
 */

export async function getUserProfileAndPermissions(supabase, userId) {
  if (!userId) return null;

  try {
    const { data: user, error: userError } = await supabase
      .from('users')
      .select(`
        id,
        email,
        name,
        phone,
        is_active,
        roles:role_id (
          id,
          name,
          description
        ),
        departments:department_id (
          id,
          name
        )
      `)
      .eq('id', userId)
      .single();

    if (userError || !user) {
      return null;
    }

    // Fetch explicit permission codes mapped to this user's role
    const { data: rolePerms, error: permError } = await supabase
      .from('role_permissions')
      .select(`
        permissions:permission_id (
          code,
          name
        )
      `)
      .eq('role_id', user.roles.id);

    const permissionCodes = permError || !rolePerms
      ? []
      : rolePerms.map((rp) => rp.permissions?.code).filter(Boolean);

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      isActive: user.is_active,
      role: user.roles?.name || 'Admission Applicant',
      roleId: user.roles?.id,
      department: user.departments?.name || null,
      departmentId: user.departments?.id || null,
      permissions: permissionCodes,
      isStaff: user.roles?.name !== 'Admission Applicant',
    };
  } catch (err) {
    console.error('Error fetching user profile and permissions:', err);
    return null;
  }
}

export function checkPermission(userProfile, requiredPermission) {
  if (!userProfile || !userProfile.permissions) return false;
  return userProfile.permissions.includes(requiredPermission);
}
