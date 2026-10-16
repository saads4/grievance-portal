import { createAdminClient } from '@/lib/supabase/admin';
import { sendEmail } from './resend';
import { autoAssignGrievance } from '@/lib/grievances/autoAssign';
import {
  renderApplicantSubmissionEmail,
  renderAdminOfficeSubmissionEmail,
  renderDepartmentSubmissionEmail,
  renderApplicantStatusChangeEmail,
} from './templates';

/**
 * In-memory deduplication cache.
 * Maps dedupKey -> timestamp (ms).
 * Keys expire automatically after 2 minutes to prevent duplicate sends from double clicks or network retries.
 */
const recentNotifications = new Map();
const DEDUP_TTL_MS = 2 * 60 * 1000;

function isDuplicate(key) {
  const now = Date.now();
  // Clean up stale entries
  for (const [k, time] of recentNotifications.entries()) {
    if (now - time > DEDUP_TTL_MS) {
      recentNotifications.delete(k);
    }
  }

  if (recentNotifications.has(key)) {
    return true;
  }
  recentNotifications.set(key, now);
  return false;
}

/**
 * Safely logs notification audit to public.notification_logs if table exists.
 * Does NOT throw if table is not created yet in Supabase.
 */
async function logNotificationToDb(adminSupabase, {
  grievanceId,
  eventType,
  recipientEmail,
  dedupKey,
  status,
  errorMessage = null,
}) {
  try {
    await adminSupabase.from('notification_logs').insert({
      grievance_id: grievanceId,
      event_type: eventType,
      recipient_email: recipientEmail,
      dedup_key: dedupKey,
      status: status || 'sent',
      error_message: errorMessage,
    });
  } catch (err) {
    // Non-blocking: table might not exist yet, ignore
  }
}

function resolveAppUrl(requestOrigin) {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '');
  }
  if (requestOrigin) {
    return requestOrigin.replace(/\/$/, '');
  }
  return 'http://localhost:3000';
}

function formatDate(dateStr) {
  if (!dateStr) return 'Just now';
  try {
    return new Date(dateStr).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch (e) {
    return dateStr;
  }
}

/**
 * Orchestrates sending separate emails upon Grievance Submission:
 * 1. To the Applicant (confirmation)
 * 2. To Admin Office (triage & queue review)
 * 3. To Respective Department (action queue)
 */
export async function sendSubmissionNotifications({ grievanceId, requestOrigin }) {
  if (!grievanceId) {
    return { success: false, error: 'Missing grievanceId' };
  }

  const adminSupabase = createAdminClient();
  const baseUrl = resolveAppUrl(requestOrigin);

  try {
    // Auto-assign grievance if not already assigned (ensures zero manual admin intervention needed)
    try {
      await autoAssignGrievance(adminSupabase, grievanceId);
    } catch (assignErr) {
      console.warn('[Notification Service] Auto-assignment check non-blocking warning:', assignErr);
    }

    // 1. Fetch complete grievance details
    const { data: grievance, error: grvError } = await adminSupabase
      .from('grievances')
      .select(`
        id,
        reference_number,
        subject,
        description,
        status,
        priority,
        submitted_at,
        current_department_id,
        current_assignee_id,
        users:raised_by (
          id,
          name,
          email,
          phone
        ),
        assignee:current_assignee_id (
          id,
          name,
          email
        ),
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

    if (grvError || !grievance) {
      console.error('[Notification Service] Grievance not found for submission notification:', grvError);
      return { success: false, error: 'Grievance record not found' };
    }

    const applicant = grievance.users;
    const applicantEmail = applicant?.email;
    const applicantName = applicant?.name || 'Applicant';
    const applicantPhone = applicant?.phone || null;
    const referenceNumber = grievance.reference_number || grievance.id;
    const subject = grievance.subject;
    const description = grievance.description;
    const priority = grievance.priority;
    const categoryName = grievance.grievance_types?.name || 'Admission Grievance';
    const departmentName =
      grievance.departments?.name ||
      grievance.grievance_types?.departments?.name ||
      'Admin Office';
    const departmentId =
      grievance.current_department_id ||
      grievance.grievance_types?.department_id;
    const formattedSubmittedAt = formatDate(grievance.submitted_at);

    const results = {
      applicant: null,
      adminOffice: null,
      department: null,
    };

    // -------------------------------------------------------------
    // Email 1: Send to Applicant
    // -------------------------------------------------------------
    if (applicantEmail) {
      const applicantDedup = `sub_applicant_${grievanceId}_${applicantEmail}`;
      if (isDuplicate(applicantDedup)) {
        console.log(`[Notification Service] Duplicate submission email skipped for applicant: ${applicantEmail}`);
        results.applicant = { skipped: true, reason: 'duplicate' };
      } else {
        const applicantPortalUrl = `${baseUrl}/applicant/${grievance.id}`;
        const applicantHtml = renderApplicantSubmissionEmail({
          applicantName,
          referenceNumber,
          subject,
          categoryName,
          departmentName,
          priority,
          submittedAt: formattedSubmittedAt,
          portalUrl: applicantPortalUrl,
        });

        const res = await sendEmail({
          to: applicantEmail,
          subject: `[DJSCE Grievance] Submitted: ${referenceNumber} - ${subject}`,
          html: applicantHtml,
        });

        results.applicant = res;
        await logNotificationToDb(adminSupabase, {
          grievanceId,
          eventType: 'submission_applicant',
          recipientEmail: applicantEmail,
          dedupKey: applicantDedup,
          status: res.success ? 'sent' : 'failed',
          errorMessage: res.error,
        });
      }
    }

    // -------------------------------------------------------------
    // Email 2: Send to Admin Office
    // -------------------------------------------------------------
    // Resolve Admin Office recipients from users table or env fallback
    const adminEmails = new Set();
    try {
      const { data: adminUsers } = await adminSupabase
        .from('users')
        .select('email, roles:role_id(name), departments:department_id(name)')
        .eq('is_active', true);

      if (adminUsers) {
        adminUsers.forEach((u) => {
          if (
            u.roles?.name === 'Admin Office' ||
            u.departments?.name === 'Admin Office'
          ) {
            if (u.email) adminEmails.add(u.email);
          }
        });
      }
    } catch (err) {
      console.warn('[Notification Service] Error resolving Admin Office from DB:', err.message);
    }

    // Fallbacks from env if DB returned no admin office yet
    if (process.env.ADMIN_OFFICE_EMAIL) {
      adminEmails.add(process.env.ADMIN_OFFICE_EMAIL);
    }
    if (process.env.INITIAL_ADMIN_EMAIL) {
      adminEmails.add(process.env.INITIAL_ADMIN_EMAIL);
    }

    const adminEmailList = Array.from(adminEmails);
    if (adminEmailList.length > 0) {
      const adminDedup = `sub_admin_${grievanceId}`;
      if (isDuplicate(adminDedup)) {
        console.log('[Notification Service] Duplicate submission alert skipped for Admin Office');
        results.adminOffice = { skipped: true, reason: 'duplicate' };
      } else {
        const adminPortalUrl = `${baseUrl}/staff/${grievance.id}`;
        const adminHtml = renderAdminOfficeSubmissionEmail({
          applicantName,
          applicantEmail,
          applicantPhone,
          referenceNumber,
          subject,
          categoryName,
          departmentName,
          priority,
          description,
          submittedAt: formattedSubmittedAt,
          portalUrl: adminPortalUrl,
        });

        const res = await sendEmail({
          to: adminEmailList,
          subject: `[Admin Office Alert] New Grievance: ${referenceNumber} - ${subject}`,
          html: adminHtml,
        });

        results.adminOffice = res;
        await logNotificationToDb(adminSupabase, {
          grievanceId,
          eventType: 'submission_admin',
          recipientEmail: adminEmailList.join(', '),
          dedupKey: adminDedup,
          status: res.success ? 'sent' : 'failed',
          errorMessage: res.error,
        });
      }
    }

    // -------------------------------------------------------------
    // Email 3: Send to Respective Department
    // -------------------------------------------------------------
    const deptEmails = new Set();
    try {
      if (departmentId) {
        const { data: deptUsers } = await adminSupabase
          .from('users')
          .select('email, department_id, roles:role_id(name)')
          .eq('department_id', departmentId)
          .eq('is_active', true);

        if (deptUsers) {
          deptUsers.forEach((u) => {
            if (u.email) deptEmails.add(u.email);
          });
        }
      }

      // Also match by department name if role matches (e.g. Software Team or Accountant)
      if (deptEmails.size === 0 && departmentName) {
        const { data: roleUsers } = await adminSupabase
          .from('users')
          .select('email, roles:role_id(name)')
          .eq('is_active', true);

        if (roleUsers) {
          roleUsers.forEach((u) => {
            if (
              (departmentName.includes('Software') && u.roles?.name === 'Software Team') ||
              (departmentName.includes('Accounts') && u.roles?.name === 'Accountant')
            ) {
              if (u.email) deptEmails.add(u.email);
            }
          });
        }
      }

      // Explicitly include the directly assigned staff member's email
      if (grievance.assignee?.email) {
        deptEmails.add(grievance.assignee.email);
      }
    } catch (err) {
      console.warn('[Notification Service] Error resolving department emails from DB:', err.message);
    }

    // Check environment fallbacks for departments
    if (departmentName?.toLowerCase().includes('software') && process.env.DEPT_SOFTWARE_EMAIL) {
      deptEmails.add(process.env.DEPT_SOFTWARE_EMAIL);
    } else if (departmentName?.toLowerCase().includes('account') && process.env.DEPT_ACCOUNTS_EMAIL) {
      deptEmails.add(process.env.DEPT_ACCOUNTS_EMAIL);
    }

    // If no distinct department email was found, we do not spam applicants; we notify admin fallback
    const deptEmailList = Array.from(deptEmails);
    if (deptEmailList.length > 0) {
      const deptDedup = `sub_dept_${grievanceId}_${departmentName}`;
      if (isDuplicate(deptDedup)) {
        console.log(`[Notification Service] Duplicate submission email skipped for department: ${departmentName}`);
        results.department = { skipped: true, reason: 'duplicate' };
      } else {
        const deptPortalUrl = `${baseUrl}/staff/${grievance.id}`;
        const deptHtml = renderDepartmentSubmissionEmail({
          departmentName,
          applicantName,
          referenceNumber,
          subject,
          categoryName,
          priority,
          description,
          submittedAt: formattedSubmittedAt,
          portalUrl: deptPortalUrl,
        });

        const res = await sendEmail({
          to: deptEmailList,
          subject: `[${departmentName} Queue] New Grievance Assigned: ${referenceNumber}`,
          html: deptHtml,
        });

        results.department = res;
        await logNotificationToDb(adminSupabase, {
          grievanceId,
          eventType: 'submission_department',
          recipientEmail: deptEmailList.join(', '),
          dedupKey: deptDedup,
          status: res.success ? 'sent' : 'failed',
          errorMessage: res.error,
        });
      }
    } else {
      console.log(
        `[Notification Service] No dedicated department staff emails configured yet for "${departmentName}". Admin Office notified.`
      );
      results.department = { skipped: true, reason: 'no_department_recipients_found' };
    }

    return { success: true, results };
  } catch (err) {
    console.error('[Notification Service] Error during sendSubmissionNotifications:', err);
    // Guarantee non-blocking return
    return { success: false, error: err.message || 'Failed to dispatch submission notifications' };
  }
}

/**
 * Orchestrates sending an email to the applicant upon Grievance Status Change:
 * Includes previous status, new status, grievance ID, and relevant remarks.
 */
export async function sendStatusChangeNotification({
  grievanceId,
  oldStatus,
  newStatus,
  remarks,
  changedByUserId,
  requestOrigin,
}) {
  if (!grievanceId || !newStatus) {
    return { success: false, error: 'Missing grievanceId or newStatus' };
  }

  // Deduplication check
  const dedupKey = `status_${grievanceId}_${oldStatus || 'none'}_${newStatus}_${remarks || ''}`;
  if (isDuplicate(dedupKey)) {
    console.log(`[Notification Service] Duplicate status change email skipped: ${dedupKey}`);
    return { success: true, skipped: true, reason: 'duplicate' };
  }

  const adminSupabase = createAdminClient();
  const baseUrl = resolveAppUrl(requestOrigin);

  try {
    // Fetch grievance and applicant details
    const { data: grievance, error: grvError } = await adminSupabase
      .from('grievances')
      .select(`
        id,
        reference_number,
        subject,
        updated_at,
        users:raised_by (
          id,
          name,
          email
        )
      `)
      .eq('id', grievanceId)
      .single();

    if (grvError || !grievance) {
      console.error('[Notification Service] Grievance not found for status update:', grvError);
      return { success: false, error: 'Grievance record not found' };
    }

    const applicant = grievance.users;
    const applicantEmail = applicant?.email;
    const applicantName = applicant?.name || 'Applicant';
    const referenceNumber = grievance.reference_number || grievance.id;
    const subject = grievance.subject;

    if (!applicantEmail) {
      console.warn('[Notification Service] No applicant email associated with grievance:', grievanceId);
      return { success: false, error: 'Applicant email not found' };
    }

    // Resolve changed by role/name if changedByUserId is provided
    let changedByRole = null;
    if (changedByUserId) {
      try {
        const { data: actor } = await adminSupabase
          .from('users')
          .select('name, roles:role_id(name)')
          .eq('id', changedByUserId)
          .single();
        if (actor) {
          changedByRole = actor.roles?.name ? `${actor.roles.name}` : actor.name;
        }
      } catch (e) {
        // Optional info, ignore error
      }
    }

    const portalUrl = `${baseUrl}/applicant/${grievance.id}`;
    const updatedAtFormatted = formatDate(new Date().toISOString());

    const htmlContent = renderApplicantStatusChangeEmail({
      applicantName,
      referenceNumber,
      subject,
      oldStatus,
      newStatus,
      remarks: remarks || null,
      changedByRole,
      updatedAt: updatedAtFormatted,
      portalUrl,
    });

    const statusTitle = newStatus.replace(/_/g, ' ').toUpperCase();
    const res = await sendEmail({
      to: applicantEmail,
      subject: `[DJSCE Grievance Update] Status Changed to ${statusTitle}: ${referenceNumber}`,
      html: htmlContent,
    });

    await logNotificationToDb(adminSupabase, {
      grievanceId,
      eventType: 'status_change',
      recipientEmail: applicantEmail,
      dedupKey,
      status: res.success ? 'sent' : 'failed',
      errorMessage: res.error,
    });

    return { success: res.success, result: res };
  } catch (err) {
    console.error('[Notification Service] Error sending status change notification:', err);
    return { success: false, error: err.message || 'Failed to dispatch status change email' };
  }
}
