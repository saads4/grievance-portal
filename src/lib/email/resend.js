import { Resend } from 'resend';

/**
 * Resend Email Delivery Client & Dispatcher
 * Strictly runs on the server side - never exposes credentials to client bundle.
 */

let cachedResend = null;

export function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey.startsWith('re_123456789')) {
    return null;
  }
  if (!cachedResend) {
    cachedResend = new Resend(apiKey.trim());
  }
  return cachedResend;
}

export function getSenderEmail() {
  return (
    process.env.EMAIL_FROM ||
    'DJSCE Grievance Portal <onboarding@resend.dev>'
  );
}

/**
 * Dispatches an HTML email via Resend.
 * Non-throwing: All errors are caught and logged safely.
 *
 * @param {Object} options
 * @param {string|string[]} options.to - Recipient email(s)
 * @param {string} options.subject - Subject line
 * @param {string} options.html - Rendered HTML body
 * @param {string} [options.replyTo] - Optional reply-to address
 * @returns {Promise<{ success: boolean, id?: string, error?: string, skipped?: boolean }>}
 */
export async function sendEmail({ to, subject, html, replyTo }) {
  const recipients = Array.isArray(to) ? to.filter(Boolean) : [to].filter(Boolean);

  if (recipients.length === 0) {
    console.warn('[Resend Dispatcher] No valid recipient email address provided.');
    return { success: false, error: 'No recipients provided' };
  }

  const resend = getResendClient();

  if (!resend) {
    console.warn(
      `[Resend Dispatcher] Skipped email to ${recipients.join(', ')}: RESEND_API_KEY is not configured or using placeholder in .env.local.`
    );
    return {
      success: false,
      skipped: true,
      error: 'RESEND_API_KEY is not set. Configure it in .env.local to enable real email delivery.',
    };
  }

  let finalRecipients = recipients;
  let finalSubject = subject;

  // Optional: In development/sandbox mode on Resend's free tier, redirect all outbound mail
  // to the verified account owner email so arbitrary test applicant addresses don't trigger Resend 403.
  if (process.env.NOTIFICATION_TEST_REDIRECT) {
    const redirectTarget = process.env.NOTIFICATION_TEST_REDIRECT.trim();
    finalRecipients = [redirectTarget];
    finalSubject = `[DEV TEST -> intended for: ${recipients.join(', ')}] ${subject}`;
  }

  const fromAddress = getSenderEmail();

  try {
    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to: finalRecipients,
      subject: finalSubject,
      html,
      replyTo: replyTo || undefined,
    });

    if (error) {
      console.error(`[Resend Error] Failed sending to ${finalRecipients.join(', ')}:`, error);
      return { success: false, error: error.message || 'Resend API returned error' };
    }

    console.log(
      `[Resend Success] Email sent to ${recipients.join(', ')} | ID: ${data?.id} | Subject: "${subject}"`
    );
    return { success: true, id: data?.id };
  } catch (err) {
    console.error(`[Resend Exception] Unexpected exception sending to ${recipients.join(', ')}:`, err);
    return { success: false, error: err.message || 'Internal exception sending email' };
  }
}
