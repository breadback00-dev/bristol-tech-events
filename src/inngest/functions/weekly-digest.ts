import { inngest } from '../client'
import { supabase } from '@/src/lib/supabase'
import { generateWeeklyDigest } from '@/src/services/delivery/newsletter-generator'
import { sendWeeklyDigest, type DigestRecipient } from '@/src/services/delivery/resend-client'

/**
 * Fetch all confirmed, active subscribers.
 */
async function getConfirmedSubscribers(): Promise<DigestRecipient[]> {
  const { data, error } = await supabase
    .from('newsletter_subscribers')
    .select('email, unsubscribe_token')
    .eq('confirmed', true)
    .is('unsubscribed_at', null)

  if (error) {
    console.error('[weekly-digest] getConfirmedSubscribers:', error.message)
    return []
  }

  return (data ?? [])
    .filter((r) => r.email && r.unsubscribe_token)
    .map((r) => ({
      email: r.email as string,
      unsubscribeToken: r.unsubscribe_token as string,
    }))
}

/**
 * Scheduled function: generates and sends the weekly digest every Monday at 08:00 London time.
 * Trigger: cron '0 8 * * 1' (UTC — adjust if Inngest supports tz, else offset by +0/+1 for BST/GMT)
 */
export const sendWeeklyDigestJob = inngest.createFunction(
  {
    id: 'send-weekly-digest',
    name: 'Send Weekly Digest',
    // Concurrency: 1 — never run two digests simultaneously
    concurrency: { limit: 1 },
  },
  { cron: '0 8 * * 1' }, // Every Monday at 08:00 UTC
  async ({ step }) => {
    const digest = await step.run('generate-digest', async () => {
      return generateWeeklyDigest()
    })

    const recipients = await step.run('get-subscribers', async () => {
      return getConfirmedSubscribers()
    })

    if (recipients.length === 0) {
      return { sent: 0, skipped: true, reason: 'No confirmed subscribers' }
    }

    const result = await step.run('send-emails', async () => {
      return sendWeeklyDigest(digest, recipients)
    })

    console.log(
      `[weekly-digest] Sent to ${result.sent}/${recipients.length} subscribers. Failed: ${result.failed}`
    )

    return {
      eventCount: digest.eventCount,
      recipientCount: recipients.length,
      sent: result.sent,
      failed: result.failed,
    }
  }
)
