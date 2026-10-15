import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * POST /api/auth/sync-profile
 * Self-healing endpoint to guarantee an authenticated user in auth.users
 * has their corresponding row in public.users.
 * Resolves foreign key errors (e.g. grievances_raised_by_fkey).
 */
export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized: Session missing' }, { status: 401 });
    }

    const adminSupabase = createAdminClient();

    // 1. Check if public.users already has this user
    const { data: existingUser, error: queryError } = await adminSupabase
      .from('users')
      .select('id, role_id, email')
      .eq('id', user.id)
      .maybeSingle();

    if (existingUser) {
      if (existingUser.role_id) {
        return NextResponse.json({ success: true, synced: false, message: 'Profile already exists' });
      }

      // Repair existing user with null role_id
      const initialAdminEmail = (process.env.INITIAL_ADMIN_EMAIL || 'saad.sayed.ssa@gmail.com').toLowerCase();
      const isInitialAdmin = user.email && user.email.toLowerCase() === initialAdminEmail;
      const targetRoleName = isInitialAdmin ? 'Admin Office' : 'Admission Applicant';
      const { data: role } = await adminSupabase
        .from('roles')
        .select('id')
        .eq('name', targetRoleName)
        .single();

      if (role) {
        await adminSupabase
          .from('users')
          .update({ role_id: role.id, updated_at: new Date().toISOString() })
          .eq('id', user.id);
      }
      return NextResponse.json({ success: true, synced: true, message: 'Profile role assigned' });
    }

    // 2. Resolve default role
    const initialAdminEmail = (process.env.INITIAL_ADMIN_EMAIL || 'saad.sayed.ssa@gmail.com').toLowerCase();
    const isInitialAdmin = user.email && user.email.toLowerCase() === initialAdminEmail;

    const targetRoleName = isInitialAdmin ? 'Admin Office' : 'Admission Applicant';
    const { data: role } = await adminSupabase
      .from('roles')
      .select('id')
      .eq('name', targetRoleName)
      .single();

    if (!role) {
      return NextResponse.json(
        { error: `Database roles not seeded. Role "${targetRoleName}" not found.` },
        { status: 500 }
      );
    }

    let targetDeptId = null;
    if (isInitialAdmin) {
      const { data: dept } = await adminSupabase
        .from('departments')
        .select('id')
        .eq('name', 'Admin Office')
        .single();
      targetDeptId = dept?.id || null;
    }

    const userName =
      user.user_metadata?.name ||
      user.raw_user_meta_data?.name ||
      user.email?.split('@')[0] ||
      'Applicant';
    const userPhone = user.user_metadata?.phone || user.raw_user_meta_data?.phone || null;

    // 3. Insert user profile into public.users
    const { error: insertError } = await adminSupabase.from('users').insert({
      id: user.id,
      email: user.email,
      name: userName,
      phone: userPhone,
      role_id: role.id,
      department_id: targetDeptId,
      is_active: true,
    });

    if (insertError) {
      console.error('[Sync Profile] Failed to insert into public.users:', insertError);
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    console.log(`[Sync Profile] Successfully synced user ${user.email} (${user.id}) into public.users`);
    return NextResponse.json({ success: true, synced: true });
  } catch (err) {
    console.error('[Sync Profile] Exception:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
