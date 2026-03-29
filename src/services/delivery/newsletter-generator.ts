import { supabase } from '@/src/lib/supabase'

export interface DigestEvent {
  id: string
  title: string
  start_at: string
  venue_name: string | null
  primary_ticket_url: string | null
  is_free: boolean | null
  tags: string[]
}

export interface WeeklyDigest {
  subject: string
  html: string
  eventCount: number
  // Accept string | Date — Inngest step.run() serializes Date to string via JSON
  weekStart: Date | string
  weekEnd: Date | string
}

/**
 * Fetch published events for the next 7 days.
 */
export async function getDigestEvents(): Promise<DigestEvent[]> {
  const now = new Date()
  const weekAhead = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  const { data, error } = await supabase
    .from('canonical_events')
    .select(`
      id, title, start_at, primary_ticket_url,
      venues ( name ),
      event_tags ( tag )
    `)
    .eq('status', 'published')
    .gte('start_at', now.toISOString())
    .lte('start_at', weekAhead.toISOString())
    .order('start_at', { ascending: true })
    .limit(20)

  if (error) {
    console.error('[newsletter] getDigestEvents:', error.message)
    return []
  }

  return (data ?? []).map((row) => {
    const venue = row.venues as unknown as { name: string } | null
    const tags = (row.event_tags as unknown as Array<{ tag: string }>).map((t) => t.tag)
    return {
      id: row.id as string,
      title: row.title as string,
      start_at: row.start_at as string,
      venue_name: venue?.name ?? null,
      primary_ticket_url: row.primary_ticket_url as string | null,
      is_free: tags.includes('free') || null,
      tags,
    }
  })
}

function formatEventDate(isoString: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/London',
  }).format(new Date(isoString))
}

function renderEventRow(event: DigestEvent): string {
  const dateStr = formatEventDate(event.start_at)
  const venue = event.venue_name ? ` @ ${event.venue_name}` : ''
  const freeLabel = event.is_free ? ' · Free' : ''
  const ticketLink = event.primary_ticket_url
    ? `<a href="${event.primary_ticket_url}" style="color:#4F46E5;text-decoration:none;">Register →</a>`
    : ''

  return `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid #f0f0f0;">
        <p style="margin:0 0 4px;font-size:16px;font-weight:600;color:#111;">${event.title}</p>
        <p style="margin:0;font-size:13px;color:#666;">${dateStr}${venue}${freeLabel}</p>
        ${ticketLink ? `<p style="margin:4px 0 0;">${ticketLink}</p>` : ''}
      </td>
    </tr>`
}

/**
 * Generate a weekly digest email for the given events.
 * Accepts events as a parameter so the caller can control what goes in.
 */
export function buildDigestHtml(events: DigestEvent[], weekStart: Date): string {
  const weekLabel = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/London',
  }).format(weekStart)

  const rows = events.map(renderEventRow).join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Bristol Tech Events — week of ${weekLabel}</title>
</head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;padding:24px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background:#4F46E5;padding:24px 32px;">
              <h1 style="margin:0;color:#fff;font-size:22px;">Bristol Tech Events</h1>
              <p style="margin:4px 0 0;color:#c7d2fe;font-size:14px;">Week of ${weekLabel}</p>
            </td>
          </tr>
          <!-- Events list -->
          <tr>
            <td style="padding:24px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                ${rows || '<tr><td style="padding:12px 0;color:#666;">No events this week — check back soon!</td></tr>'}
              </table>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:16px 32px;background:#f8f8f8;border-top:1px solid #eee;">
              <p style="margin:0;font-size:12px;color:#999;">
                You're receiving this because you subscribed to Bristol Tech Events.
                <a href="{{unsubscribe_url}}" style="color:#999;">Unsubscribe</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

/**
 * Generate a full weekly digest ready for sending.
 */
export async function generateWeeklyDigest(): Promise<WeeklyDigest> {
  const weekStart = new Date()
  const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000)

  const events = await getDigestEvents()
  const html = buildDigestHtml(events, weekStart)

  const weekLabel = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
  }).format(weekStart)

  return {
    subject: `Bristol Tech Events — ${events.length} event${events.length !== 1 ? 's' : ''} this week (${weekLabel})`,
    html,
    eventCount: events.length,
    weekStart,
    weekEnd,
  }
}
