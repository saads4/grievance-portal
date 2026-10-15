import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getUserProfileAndPermissions } from '@/lib/permissions';
import { getSenderEmail, getResendClient, sendEmail } from '@/lib/email/resend';
import {
  renderApplicantSubmissionEmail,
  renderAdminOfficeSubmissionEmail,
  renderDepartmentSubmissionEmail,
  renderApplicantStatusChangeEmail,
} from '@/lib/email/templates';

/**
 * Diagnostic & Testing Route for Phase 2 Email Notifications
 * Accessible by Admin Office to verify Resend setup and test all 4 email templates.
 */

export async function GET() {
  const resend = getResendClient();
  const apiKey = process.env.RESEND_API_KEY;
  const isKeyConfigured = Boolean(apiKey && !apiKey.startsWith('re_123456789') && apiKey.trim().length > 5);

  return NextResponse.json({
    status: 'ok',
    resendConfigured: isKeyConfigured,
    senderEmail: getSenderEmail(),
    adminOfficeEmail: process.env.ADMIN_OFFICE_EMAIL || process.env.INITIAL_ADMIN_EMAIL || null,
    availableScenarios: [
      'applicant_submission',
      'admin_submission',
      'department_submission',
      'status_change',
    ],
  });
}

export async function POST(req) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized: Sign in required' }, { status: 401 });
    }

    const userProfile = await getUserProfileAndPermissions(supabase, user.id);
    if (!userProfile?.isStaff) {
      return NextResponse.json(
        { error: 'Forbidden: Only staff accounts may run notification tests' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { scenario, targetEmail } = body;
    const recipient = targetEmail || user.email;

    if (!recipient) {
      return NextResponse.json({ error: 'No target email specified' }, { status: 400 });
    }

    const origin = req.headers.get('origin') || 'http://localhost:3000';
    const sampleRef = 'GRV-202610-0042';
    const nowStr = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    let html = '';
    let subject = '';

    switch (scenario) {
      case 'applicant_submission':
        subject = `[Test Notification] Submission Confirmation: ${sampleRef}`;
        html = renderApplicantSubmissionEmail({
          applicantName: userProfile.name || 'Test Applicant',
          referenceNumber: sampleRef,
          subject: 'Discrepancy in 12th HSC Physics marks on Merit Card',
          categoryName: 'Personal Detail Correction',
          departmentName: 'Software Team',
          priority: 'high',
          submittedAt: nowStr,
          portalUrl: `${origin}/applicant/sample-id`,
        });
        break;

      case 'admin_submission':
        subject = `[Test Notification] Admin Office Alert: ${sampleRef}`;
        html = renderAdminOfficeSubmissionEmail({
          applicantName: 'Test Applicant',
          applicantEmail: recipient,
          applicantPhone: '+91 98765 43210',
          referenceNumber: sampleRef,
          subject: 'Fee debited twice during Online Admission Round 1',
          categoryName: 'Payment-Related Issue',
          departmentName: 'Accounts & Finance',
          priority: 'urgent',
          description:
            'Transaction reference UTR-982348123 was debited but the admission seat status remained unpaid on the portal.',
          submittedAt: nowStr,
          portalUrl: `${origin}/staff/sample-id`,
        });
        break;

      case 'department_submission':
        subject = `[Test Notification] Department Queue Action: ${sampleRef}`;
        html = renderDepartmentSubmissionEmail({
          departmentName: 'Software Team',
          applicantName: 'Test Applicant',
          referenceNumber: sampleRef,
          subject: 'Category correction from General to EWS with verified certificate',
          categoryName: 'Personal Detail Correction',
          priority: 'medium',
          description:
            'Applicant submitted original EWS certificate issued by competent authority in Maharashtra state.',
          submittedAt: nowStr,
          portalUrl: `${origin}/staff/sample-id`,
        });
        break;

      case 'status_change':
        subject = `[Test Notification] Status Updated to RESOLVED: ${sampleRef}`;
        html = renderApplicantStatusChangeEmail({
          applicantName: userProfile.name || 'Test Applicant',
          referenceNumber: sampleRef,
          subject: 'Discrepancy in 12th HSC Physics marks on Merit Card',
          oldStatus: 'under_review',
          newStatus: 'resolved',
          remarks:
            'Marks verified against official HSC Board marksheet. Corrected percentile has been reflected in admission merit record.',
          changedByRole: 'Software Team',
          updatedAt: nowStr,
          portalUrl: `${origin}/applicant/sample-id`,
        });
        break;

      default:
        return NextResponse.json(
          {
            error:
              'Invalid scenario. Allowed values: applicant_submission, admin_submission, department_submission, status_change',
          },
          { status: 400 }
        );
    }

    const sendResult = await sendEmail({
      to: recipient,
      subject,
      html,
    });

    return NextResponse.json({
      success: sendResult.success,
      scenario,
      recipient,
      details: sendResult,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
