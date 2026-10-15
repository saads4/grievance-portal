import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserProfileAndPermissions } from '@/lib/permissions';

// Maximum allowed staff accounts per requirement:
// 2 Software Team, 1 Admin Office, 1 Accountant = 4 Staff accounts total
const MAX_STAFF_COUNTS = {
  'Software Team': 2,
  'Admin Office': 1,
  'Accountant': 1,
};

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userProfile = await getUserProfileAndPermissions(supabase, user.id);
    if (!userProfile?.permissions?.includes('staff:manage') && userProfile?.role !== 'Admin Office') {
      return NextResponse.json({ error: 'Forbidden: Insufficient privileges' }, { status: 403 });
    }

    // Fetch all current staff members (strictly staff roles: Admin Office, Software Team, Accountant)
    const { data: staffUsers, error } = await supabase
      .from('users')
      .select(`
        id,
        email,
        name,
        phone,
        is_active,
        created_at,
        roles:role_id!inner (
          id,
          name,
          description
        ),
        departments:department_id (
          id,
          name
        )
      `)
      .in('roles.name', ['Admin Office', 'Software Team', 'Accountant']);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Also get list of available staff roles and departments
    const { data: roles } = await supabase
      .from('roles')
      .select('id, name, description')
      .neq('name', 'Admission Applicant');

    const { data: departments } = await supabase
      .from('departments')
      .select('id, name')
      .eq('is_active', true);

    return NextResponse.json({
      staff: staffUsers || [],
      roles: roles || [],
      departments: departments || [],
      maxStaffRules: MAX_STAFF_COUNTS,
    });
  } catch (err) {
    console.error('Error fetching staff list:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userProfile = await getUserProfileAndPermissions(supabase, user.id);
    if (!userProfile?.permissions?.includes('staff:manage') && userProfile?.role !== 'Admin Office') {
      return NextResponse.json({ error: 'Forbidden: Insufficient privileges' }, { status: 403 });
    }

    const body = await request.json();
    const { email, name, roleId, departmentId, password } = body;

    if (!email || !roleId) {
      return NextResponse.json({ error: 'Email and roleId are required' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // Check target role
    const { data: targetRole, error: roleError } = await adminSupabase
      .from('roles')
      .select('name')
      .eq('id', roleId)
      .single();

    if (roleError || !targetRole) {
      return NextResponse.json({ error: 'Invalid role selected' }, { status: 400 });
    }

    // Check quota for this role (e.g., max 2 for Software Team, max 1 for Admin Office, max 1 for Accountant)
    const allowedLimit = MAX_STAFF_COUNTS[targetRole.name] || 1;
    const { count: currentRoleCount } = await adminSupabase
      .from('users')
      .select('id', { count: 'exact', head: true })
      .eq('role_id', roleId)
      .eq('is_active', true);

    // If updating an existing user with the same role, it shouldn't fail quota check
    const { data: existingUser } = await adminSupabase
      .from('users')
      .select('id, role_id')
      .eq('email', email.toLowerCase().trim())
      .maybeSingle();

    if ((!existingUser || existingUser.role_id !== roleId) && (currentRoleCount || 0) >= allowedLimit) {
      return NextResponse.json(
        {
          error: `Quota exceeded: Maximum ${allowedLimit} active account(s) allowed for role "${targetRole.name}".`,
        },
        { status: 400 }
      );
    }

    let targetUserId;

    if (existingUser) {
      // User already exists, update role and department in public.users
      targetUserId = existingUser.id;
      const { error: updateError } = await adminSupabase
        .from('users')
        .update({
          name: name || undefined,
          role_id: roleId,
          department_id: departmentId || null,
          is_active: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetUserId);

      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 });
      }
    } else {
      // Create user via Supabase Auth Admin API
      if (!password || password.length < 6) {
        return NextResponse.json(
          { error: 'A temporary password of at least 6 characters is required for new accounts.' },
          { status: 400 }
        );
      }

      const { data: newAuthUser, error: authError } = await adminSupabase.auth.admin.createUser({
        email: email.toLowerCase().trim(),
        password,
        email_confirm: true,
        user_metadata: { name: name || split_part(email, '@', 1) },
      });

      if (authError || !newAuthUser?.user) {
        return NextResponse.json({ error: authError?.message || 'Failed to create auth user' }, { status: 500 });
      }

      targetUserId = newAuthUser.user.id;

      // Assign selected staff role and department
      const { error: insertError } = await adminSupabase
        .from('users')
        .update({
          name: name || split_part(email, '@', 1),
          role_id: roleId,
          department_id: departmentId || null,
          is_active: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetUserId);

      if (insertError) {
        return NextResponse.json({ error: insertError.message }, { status: 500 });
      }
    }

    return NextResponse.json({ success: true, userId: targetUserId });
  } catch (err) {
    console.error('Error assigning staff account:', err);
    return NextResponse.json({ error: 'Internal server error: ' + err.message }, { status: 500 });
  }
}
