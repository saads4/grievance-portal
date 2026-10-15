/**
 * DJSCE Navy-Blue & White Professional Email Templates
 * Dwarkadas J. Sanghvi College of Engineering - Admission Grievance Portal
 */

const BASE_STYLES = {
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  primaryNavy: '#073B78',
  darkNavy: '#042552',
  navyTint: '#EDF2FB',
  navyBorder: '#DCE7F3',
  slateText: '#343A40',
  mutedText: '#64748B',
  bgSurface: '#F3F5F8',
  cardBg: '#FFFFFF',
};

const STATUS_COLORS = {
  submitted: { bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE', label: 'Submitted' },
  under_review: { bg: '#FFFBEB', text: '#B45309', border: '#FDE68A', label: 'Under Review' },
  awaiting_information: { bg: '#FAF5FF', text: '#7E22CE', border: '#E9D5FF', label: 'Awaiting Info' },
  in_progress: { bg: '#EEF2FF', text: '#4338CA', border: '#C7D2FE', label: 'In Progress' },
  resolved: { bg: '#ECFDF5', text: '#047857', border: '#A7F3D0', label: 'Resolved' },
  rejected: { bg: '#FFF1F2', text: '#BE123C', border: '#FECDD3', label: 'Rejected' },
  closed: { bg: '#F1F5F9', text: '#334155', border: '#CBD5E1', label: 'Closed' },
};

function formatStatus(statusKey) {
  if (!statusKey) return { label: 'None', bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' };
  const key = String(statusKey).toLowerCase();
  return (
    STATUS_COLORS[key] || {
      label: key.replace(/_/g, ' ').toUpperCase(),
      bg: '#F1F5F9',
      text: '#334155',
      border: '#CBD5E1',
    }
  );
}

function renderHeader(title, subtitle) {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: ${BASE_STYLES.primaryNavy}; border-radius: 8px 8px 0 0;">
      <tr>
        <td style="padding: 24px 32px; text-align: left;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td>
                <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #93C5FD; font-weight: 700; margin-bottom: 4px;">
                  Dwarkadas J. Sanghvi College of Engineering
                </div>
                <h1 style="margin: 0; color: #FFFFFF; font-size: 20px; font-weight: 700; line-height: 1.3;">
                  ${title}
                </h1>
                ${
                  subtitle
                    ? `<p style="margin: 6px 0 0 0; color: #DBEAFE; font-size: 13px; font-weight: 400;">${subtitle}</p>`
                    : ''
                }
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;
}

function renderFooter() {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top: 24px;">
      <tr>
        <td style="padding: 16px 24px; text-align: center; font-size: 11px; color: ${BASE_STYLES.mutedText}; line-height: 1.6;">
          <p style="margin: 0 0 4px 0; font-weight: 600; color: ${BASE_STYLES.primaryNavy};">
            Dwarkadas J. Sanghvi College of Engineering (DJSCE)
          </p>
          <p style="margin: 0 0 4px 0;">
            Autonomous College Affiliated to the University of Mumbai &bull; Vile Parle (W), Mumbai - 400056
          </p>
          <p style="margin: 0; color: #94A3B8;">
            This is an automated notification from the Admission Grievance Redressal Portal. Please do not reply directly to this email.
          </p>
        </td>
      </tr>
    </table>
  `;
}

function renderWrapper(innerHtml) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>DJSCE Grievance Portal Notification</title>
</head>
<body style="margin: 0; padding: 0; background-color: ${BASE_STYLES.bgSurface}; font-family: ${BASE_STYLES.fontFamily}; color: ${BASE_STYLES.slateText}; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: ${BASE_STYLES.bgSurface}; padding: 32px 12px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 620px; background-color: ${BASE_STYLES.cardBg}; border: 1px solid ${BASE_STYLES.navyBorder}; border-radius: 8px; box-shadow: 0 4px 12px rgba(7, 59, 120, 0.05); overflow: hidden;">
          ${innerHtml}
        </table>
        ${renderFooter()}
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

function renderButton(url, label) {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 24px 0 12px 0;">
      <tr>
        <td align="center" style="border-radius: 6px; background-color: ${BASE_STYLES.primaryNavy};">
          <a href="${url}" target="_blank" style="display: inline-block; padding: 12px 28px; font-size: 14px; font-weight: 600; color: #FFFFFF; text-decoration: none; border-radius: 6px;">
            ${label} &rarr;
          </a>
        </td>
      </tr>
    </table>
  `;
}

function renderDetailRow(label, value, isLast = false) {
  return `
    <tr>
      <td style="padding: 10px 14px; width: 34%; font-size: 13px; font-weight: 600; color: ${BASE_STYLES.primaryNavy}; background-color: ${BASE_STYLES.navyTint}; border-bottom: ${isLast ? 'none' : '1px solid #E2E8F0'};">
        ${label}
      </td>
      <td style="padding: 10px 14px; font-size: 13px; color: ${BASE_STYLES.slateText}; background-color: #FFFFFF; border-bottom: ${isLast ? 'none' : '1px solid #E2E8F0'};">
        ${value}
      </td>
    </tr>
  `;
}

/**
 * 1. Email to Applicant on Grievance Submission
 */
export function renderApplicantSubmissionEmail({
  applicantName,
  referenceNumber,
  subject,
  categoryName,
  departmentName,
  priority,
  submittedAt,
  portalUrl,
}) {
  const content = `
    <tr>
      <td>
        ${renderHeader('Grievance Submission Confirmation', 'Admission Grievance Redressal Portal')}
      </td>
    </tr>
    <tr>
      <td style="padding: 28px 32px;">
        <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.5; color: ${BASE_STYLES.slateText};">
          Dear <strong>${applicantName || 'Applicant'}</strong>,
        </p>
        <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: ${BASE_STYLES.slateText};">
          Your admission grievance has been officially submitted and recorded in the system. The designated grievance committee and the responsible department have been notified.
        </p>

        <!-- Reference Callout -->
        <div style="background-color: ${BASE_STYLES.navyTint}; border-left: 4px solid ${BASE_STYLES.primaryNavy}; padding: 14px 18px; border-radius: 4px; margin-bottom: 24px;">
          <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: ${BASE_STYLES.primaryNavy}; letter-spacing: 1px;">
            Tracking Reference Number
          </div>
          <div style="font-size: 20px; font-weight: 700; color: ${BASE_STYLES.darkNavy}; margin-top: 2px; font-family: monospace;">
            ${referenceNumber}
          </div>
        </div>

        <!-- Grievance Summary Table -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid ${BASE_STYLES.navyBorder}; border-radius: 6px; overflow: hidden; margin-bottom: 20px;">
          ${renderDetailRow('Subject', subject)}
          ${renderDetailRow('Category', categoryName || 'Admission Grievance')}
          ${renderDetailRow('Assigned Department', departmentName || 'Admin Office Triage')}
          ${renderDetailRow('Priority', (priority || 'medium').toUpperCase())}
          ${renderDetailRow('Submission Time', submittedAt, true)}
        </table>

        <!-- Next Steps -->
        <div style="background-color: #F8FAFC; border: 1px dashed #CBD5E1; border-radius: 6px; padding: 14px 16px; margin-bottom: 20px;">
          <h4 style="margin: 0 0 6px 0; font-size: 13px; color: ${BASE_STYLES.primaryNavy}; font-weight: 700;">
            What happens next?
          </h4>
          <ol style="margin: 0; padding-left: 18px; font-size: 12px; line-height: 1.6; color: ${BASE_STYLES.mutedText};">
            <li>The <strong>Admin Office</strong> will verify your supporting documents and route your ticket.</li>
            <li>The <strong>${departmentName || 'respective department'}</strong> will review the details and initiate necessary action.</li>
            <li>You will receive an automated email notification whenever your grievance status changes.</li>
          </ol>
        </div>

        ${portalUrl ? renderButton(portalUrl, 'Track Your Grievance Online') : ''}

        <p style="margin: 20px 0 0 0; font-size: 12px; color: ${BASE_STYLES.mutedText}; line-height: 1.5;">
          Please retain your Reference Number <strong>${referenceNumber}</strong> for all future correspondence regarding this admission grievance.
        </p>
      </td>
    </tr>
  `;
  return renderWrapper(content);
}

/**
 * 2. Email to Admin Office on Grievance Submission
 */
export function renderAdminOfficeSubmissionEmail({
  applicantName,
  applicantEmail,
  applicantPhone,
  referenceNumber,
  subject,
  categoryName,
  departmentName,
  priority,
  description,
  submittedAt,
  portalUrl,
}) {
  const content = `
    <tr>
      <td>
        ${renderHeader('New Grievance Awaiting Review', 'Admin Office Triage Queue')}
      </td>
    </tr>
    <tr>
      <td style="padding: 28px 32px;">
        <div style="display: inline-block; background-color: #FEF3C7; color: #92400E; border: 1px solid #FCD34D; font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 3px 10px; border-radius: 12px; letter-spacing: 0.5px; margin-bottom: 14px;">
          Action Required: Triage & Routing
        </div>
        <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.5; color: ${BASE_STYLES.slateText};">
          A new admission grievance has been submitted by an applicant and is pending administrative review.
        </p>

        <!-- Tracking Reference & Priority Box -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: ${BASE_STYLES.navyTint}; border: 1px solid ${BASE_STYLES.navyBorder}; border-radius: 6px; padding: 14px 18px; margin-bottom: 20px;">
          <tr>
            <td>
              <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: ${BASE_STYLES.primaryNavy};">
                Reference ID
              </div>
              <div style="font-size: 18px; font-weight: 700; color: ${BASE_STYLES.darkNavy}; font-family: monospace;">
                ${referenceNumber}
              </div>
            </td>
            <td align="right">
              <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 4px 12px; border-radius: 4px; background-color: #E0E7FF; color: #3730A3;">
                Priority: ${(priority || 'medium').toUpperCase()}
              </span>
            </td>
          </tr>
        </table>

        <!-- Summary Details -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid ${BASE_STYLES.navyBorder}; border-radius: 6px; overflow: hidden; margin-bottom: 20px;">
          ${renderDetailRow('Applicant Name', applicantName || 'N/A')}
          ${renderDetailRow('Applicant Email', applicantEmail || 'N/A')}
          ${renderDetailRow('Applicant Phone', applicantPhone || 'Not provided')}
          ${renderDetailRow('Subject', subject)}
          ${renderDetailRow('Category', categoryName || 'Admission Grievance')}
          ${renderDetailRow('Target Department', departmentName || 'Pending Triage')}
          ${renderDetailRow('Submitted At', submittedAt, true)}
        </table>

        ${
          description
            ? `
        <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin-bottom: 20px;">
          <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: ${BASE_STYLES.mutedText}; margin-bottom: 6px;">
            Case Description Excerpt:
          </div>
          <p style="margin: 0; font-size: 13px; color: ${BASE_STYLES.slateText}; line-height: 1.5; white-space: pre-wrap;">
            ${description.length > 300 ? description.substring(0, 300) + '...' : description}
          </p>
        </div>`
            : ''
        }

        ${portalUrl ? renderButton(portalUrl, 'Open Grievance in Staff Portal') : ''}
      </td>
    </tr>
  `;
  return renderWrapper(content);
}

/**
 * 3. Email to Respective Department on Grievance Submission
 */
export function renderDepartmentSubmissionEmail({
  departmentName,
  applicantName,
  referenceNumber,
  subject,
  categoryName,
  priority,
  description,
  submittedAt,
  portalUrl,
}) {
  const content = `
    <tr>
      <td>
        ${renderHeader(`New Case Routed: ${departmentName || 'Department'}`, 'Department Action Queue')}
      </td>
    </tr>
    <tr>
      <td style="padding: 28px 32px;">
        <div style="display: inline-block; background-color: #DBEAFE; color: #1E40AF; border: 1px solid #BFDBFE; font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 3px 10px; border-radius: 12px; letter-spacing: 0.5px; margin-bottom: 14px;">
          Assigned to ${departmentName || 'Your Department'}
        </div>
        <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.5; color: ${BASE_STYLES.slateText};">
          A new admission grievance matching your department's purview has been filed. Please review the case, inspect evidence, and take prompt action.
        </p>

        <!-- Reference Table -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid ${BASE_STYLES.navyBorder}; border-radius: 6px; overflow: hidden; margin-bottom: 20px;">
          ${renderDetailRow('Reference ID', `<strong style="font-family: monospace;">${referenceNumber}</strong>`)}
          ${renderDetailRow('Applicant', applicantName || 'N/A')}
          ${renderDetailRow('Subject', subject)}
          ${renderDetailRow('Category', categoryName || 'Admission Grievance')}
          ${renderDetailRow('Priority', (priority || 'medium').toUpperCase())}
          ${renderDetailRow('Submission Date', submittedAt, true)}
        </table>

        ${
          description
            ? `
        <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin-bottom: 20px;">
          <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: ${BASE_STYLES.mutedText}; margin-bottom: 6px;">
            Case Description:
          </div>
          <p style="margin: 0; font-size: 13px; color: ${BASE_STYLES.slateText}; line-height: 1.5; white-space: pre-wrap;">
            ${description.length > 300 ? description.substring(0, 300) + '...' : description}
          </p>
        </div>`
            : ''
        }

        ${portalUrl ? renderButton(portalUrl, 'Open Case in Department Portal') : ''}
      </td>
    </tr>
  `;
  return renderWrapper(content);
}

/**
 * 4. Email to Applicant on Status Change
 */
export function renderApplicantStatusChangeEmail({
  applicantName,
  referenceNumber,
  subject,
  oldStatus,
  newStatus,
  remarks,
  changedByRole,
  updatedAt,
  portalUrl,
}) {
  const oldBadge = formatStatus(oldStatus);
  const newBadge = formatStatus(newStatus);

  const content = `
    <tr>
      <td>
        ${renderHeader('Grievance Status Updated', 'Admission Grievance Redressal Portal')}
      </td>
    </tr>
    <tr>
      <td style="padding: 28px 32px;">
        <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.5; color: ${BASE_STYLES.slateText};">
          Dear <strong>${applicantName || 'Applicant'}</strong>,
        </p>
        <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: ${BASE_STYLES.slateText};">
          The status of your grievance <strong>${referenceNumber}</strong> has been updated by the committee.
        </p>

        <!-- Status Transition Box -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: ${BASE_STYLES.navyTint}; border: 1px solid ${BASE_STYLES.navyBorder}; border-radius: 8px; padding: 18px 20px; margin-bottom: 22px;">
          <tr>
            <td align="center">
              <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: ${BASE_STYLES.primaryNavy}; margin-bottom: 8px;">
                Status Transition
              </div>
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background-color: ${oldBadge.bg}; color: ${oldBadge.text}; border: 1px solid ${oldBadge.border}; padding: 6px 14px; border-radius: 6px; font-size: 13px; font-weight: 600;">
                    ${oldBadge.label}
                  </td>
                  <td style="padding: 0 12px; font-size: 16px; font-weight: 700; color: ${BASE_STYLES.primaryNavy};">
                    &rarr;
                  </td>
                  <td style="background-color: ${newBadge.bg}; color: ${newBadge.text}; border: 1px solid ${newBadge.border}; padding: 6px 16px; border-radius: 6px; font-size: 14px; font-weight: 700;">
                    ${newBadge.label}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <!-- Details Table -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid ${BASE_STYLES.navyBorder}; border-radius: 6px; overflow: hidden; margin-bottom: 20px;">
          ${renderDetailRow('Reference ID', `<strong style="font-family: monospace;">${referenceNumber}</strong>`)}
          ${renderDetailRow('Subject', subject)}
          ${renderDetailRow('Updated On', updatedAt || 'Just now')}
          ${changedByRole ? renderDetailRow('Updated By', changedByRole, true) : ''}
        </table>

        <!-- Official Remarks / Explanation -->
        <div style="background-color: #FFFFFF; border-left: 4px solid ${newBadge.text}; border-top: 1px solid #E2E8F0; border-right: 1px solid #E2E8F0; border-bottom: 1px solid #E2E8F0; border-radius: 0 6px 6px 0; padding: 14px 18px; margin-bottom: 22px;">
          <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: ${BASE_STYLES.primaryNavy}; margin-bottom: 6px;">
            Official Staff Remarks
          </div>
          <div style="font-size: 13px; color: ${BASE_STYLES.slateText}; line-height: 1.6; white-space: pre-wrap;">
            ${remarks || 'No additional remarks provided.'}
          </div>
        </div>

        ${
          newStatus === 'awaiting_information'
            ? `
        <div style="background-color: #FAF5FF; border: 1px solid #E9D5FF; border-radius: 6px; padding: 12px 16px; margin-bottom: 20px;">
          <strong style="color: #6B21A8; font-size: 13px;">Action Required from You:</strong>
          <p style="margin: 4px 0 0 0; font-size: 12px; color: #581C87; line-height: 1.5;">
            The review committee has requested additional details or verification documents. Please log into the portal and reply in the discussion thread.
          </p>
        </div>`
            : ''
        }

        ${
          newStatus === 'resolved'
            ? `
        <div style="background-color: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 6px; padding: 12px 16px; margin-bottom: 20px;">
          <strong style="color: #065F46; font-size: 13px;">Resolution Completed:</strong>
          <p style="margin: 4px 0 0 0; font-size: 12px; color: #047857; line-height: 1.5;">
            Your admission grievance has been marked as resolved. You can inspect the final audit status and download any verified corrections in your portal dashboard.
          </p>
        </div>`
            : ''
        }

        ${portalUrl ? renderButton(portalUrl, 'View Grievance in Portal') : ''}

        <p style="margin: 20px 0 0 0; font-size: 12px; color: ${BASE_STYLES.mutedText}; line-height: 1.5;">
          For any questions or clarification regarding this update, you can post a message directly on your grievance detail page.
        </p>
      </td>
    </tr>
  `;
  return renderWrapper(content);
}
