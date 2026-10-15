import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserProfileAndPermissions } from '@/lib/permissions';
import { STORAGE_BUCKET } from '@/lib/constants';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const storagePath = searchParams.get('path');
    const documentId = searchParams.get('docId');

    if (!storagePath && !documentId) {
      return NextResponse.json({ error: 'Missing document reference' }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user profile & permissions
    const userProfile = await getUserProfileAndPermissions(supabase, user.id);

    // Look up document record in database
    let query = supabase.from('grievance_documents').select(`
      id,
      storage_path,
      uploaded_by,
      grievance:grievance_id (
        id,
        raised_by
      )
    `);

    if (documentId) {
      query = query.eq('id', documentId);
    } else {
      query = query.eq('storage_path', storagePath);
    }

    const { data: docRecord, error: docError } = await query.maybeSingle();

    if (docError || !docRecord) {
      return NextResponse.json({ error: 'Document record not found' }, { status: 404 });
    }

    // Authorization check: User must be uploader, grievance raiser, or authorized staff
    const isOwner =
      docRecord.uploaded_by === user.id || docRecord.grievance?.raised_by === user.id;
    const canViewAll = userProfile?.permissions?.includes('grievances:view_all');

    if (!isOwner && !canViewAll) {
      return NextResponse.json({ error: 'Access denied to this private document' }, { status: 403 });
    }

    // Generate secure short-lived signed URL (valid for 60 seconds)
    const adminSupabase = createAdminClient();
    const { data: signedData, error: signError } = await adminSupabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(docRecord.storage_path, 60);

    if (signError || !signedData?.signedUrl) {
      return NextResponse.json(
        { error: 'Failed to generate secure URL: ' + (signError?.message || 'Unknown error') },
        { status: 500 }
      );
    }

    return NextResponse.json({ signedUrl: signedData.signedUrl });
  } catch (err) {
    console.error('Error generating document signed URL:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
