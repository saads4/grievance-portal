import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { sendSubmissionNotifications } from '@/lib/email/notifications';

/**
 * POST /api/notifications/submission
 * Triggered after successful grievance insertion.
 * Sends separate emails to:
 * 1. The Applicant
 * 2. Admin Office
 * 3. Respective Department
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

    const body = await req.json();
    const { grievanceId } = body;

    if (!grievanceId) {
      return NextResponse.json(
        { error: 'Missing required grievanceId parameter' },
        { status: 400 }
      );
    }

    const origin = req.headers.get('origin') || req.nextUrl?.origin;
    const response = await sendSubmissionNotifications({
      grievanceId,
      requestOrigin: origin,
    });

    return NextResponse.json(response);
  } catch (err) {
    console.error('Error in /api/notifications/submission endpoint:', err);
    // Return safe 200 with error property so client does not consider grievance flow failed
    return NextResponse.json(
      { success: false, error: err.message || 'Internal notification processing error' },
      { status: 200 }
    );
  }
}
