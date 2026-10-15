import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getUserProfileAndPermissions } from '@/lib/permissions';
import { sendStatusChangeNotification } from '@/lib/email/notifications';

/**
 * POST /api/notifications/status-change
 * Triggered after successful grievance status update.
 * Sends email to applicant with:
 * - previous status
 * - new status
 * - grievance ID / reference number
 * - relevant remarks
 */
export async function POST(req) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify actor is staff / authorized
    const userProfile = await getUserProfileAndPermissions(supabase, user.id);
    if (!userProfile?.isStaff) {
      return NextResponse.json(
        { error: 'Forbidden: Only authorized staff may trigger status notifications' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { grievanceId, oldStatus, newStatus, remarks } = body;

    if (!grievanceId || !newStatus) {
      return NextResponse.json(
        { error: 'Missing grievanceId or newStatus in request body' },
        { status: 400 }
      );
    }

    const origin = req.headers.get('origin') || req.nextUrl?.origin;
    const response = await sendStatusChangeNotification({
      grievanceId,
      oldStatus,
      newStatus,
      remarks,
      changedByUserId: user.id,
      requestOrigin: origin,
    });

    return NextResponse.json(response);
  } catch (err) {
    console.error('Error in /api/notifications/status-change endpoint:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Internal status notification processing error' },
      { status: 200 }
    );
  }
}
