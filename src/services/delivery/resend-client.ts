import { Resend } from 'resend'
import type { WeeklyDigest } from './newsletter-generator'

const FROM_ADDRESS = 'Bristol Tech Events <hello@bristoltechevents.co.uk>'
const CONFIRMATION_FROM = 'Bristol Tech Events <hello@bristoltechevents.co.uk>'
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://bristoltechevents.co.uk'

function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) throw new Error('Missing RESEND_API_KEY environment variable')
  return new Resend(apiKey)
}

export interface DigestRecipient {
  email: string
  unsubscribeToken: string
}

/**
 * Send the weekly digest to confirmed subscribers.
 * We send one-by-one so each recipient gets a unique unsubscribe link.
 */
export async function sendWeeklyDigest(
  digest: WeeklyDigest,
  recipients: DigestRecipient[]
): Promise<{ sent: number; failed: number }> {
  if (recipients.length === 0) return { sent: 0, failed: 0 }

  const resend = getResendClient()
  let sent = 0
  let failed = 0

  for (const recipient of recipients) {
    const unsubscribeUrl = `${BASE_URL}/api/newsletter/confirm?unsubscribe_token=${encodeURIComponent(recipient.unsubscribeToken)}`
    const personalizedHtml = digest.html.replaceAll('{{unsubscribe_url}}', unsubscribeUrl)

    try {
      await resend.emails.send({
        from: FROM_ADDRESS,
        to: recipient.email,
        subject: digest.subject,
        html: personalizedHtml,
      })
      sent++
    } catch (err) {
      console.error(
        `[resend] sendWeeklyDigest failed for ${recipient.email}:`,
        err instanceof Error ? err.message : err
      )
      failed++
    }
  }

  return { sent, failed }
}

/**
 * Send a double opt-in confirmation email.
 * The link contains the token so we can confirm the subscription.
 */
export async function sendConfirmationEmail(
  email: string,
  token: string
): Promise<void> {
  const resend = getResendClient()
  const confirmUrl = `${BASE_URL}/api/newsletter/confirm?token=${encodeURIComponent(token)}`

  await resend.emails.send({
    from: CONFIRMATION_FROM,
    to: email,
    subject: 'Confirm your Bristol Tech Events subscription',
    html: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Confirm subscription</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:32px;color:#111;">
  <h2 style="color:#4F46E5;">Almost there!</h2>
  <p>Click the button below to confirm your subscription to the Bristol Tech Events weekly digest.</p>
  <p style="margin:24px 0;">
    <a href="${confirmUrl}"
       style="background:#4F46E5;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;">
      Confirm subscription
    </a>
  </p>
  <p style="font-size:13px;color:#666;">
    If you didn't sign up, you can safely ignore this email.
    This link expires in 48 hours.
  </p>
</body>
</html>`,
  })
}
