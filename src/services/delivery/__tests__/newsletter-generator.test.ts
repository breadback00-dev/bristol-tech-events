import { describe, it, expect, vi, beforeEach } from 'vitest'
import { buildDigestHtml, generateWeeklyDigest, getDigestEvents } from '../newsletter-generator'
import type { DigestEvent } from '../newsletter-generator'

vi.mock('@/src/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
  },
}))

const MOCK_EVENTS: DigestEvent[] = [
  {
    id: 'evt-1',
    title: 'Bristol AI Founders Meetup',
    start_at: '2026-04-15T18:30:00+01:00',
    venue_name: 'Engine Shed',
    primary_ticket_url: 'https://meetup.com/bristol-ai/events/123',
    is_free: true,
    tags: ['ai', 'meetup', 'free'],
  },
  {
    id: 'evt-2',
    title: 'Startup Pitch Night',
    start_at: '2026-04-17T19:00:00+01:00',
    venue_name: 'Watershed',
    primary_ticket_url: 'https://eventbrite.co.uk/e/pitch-night-456',
    is_free: false,
    tags: ['startup'],
  },
  {
    id: 'evt-3',
    title: 'Online Webinar: React Patterns',
    start_at: '2026-04-18T12:00:00+01:00',
    venue_name: null,
    primary_ticket_url: null,
    is_free: true,
    tags: ['webinar', 'free'],
  },
]

describe('buildDigestHtml', () => {
  const weekStart = new Date('2026-04-13T00:00:00Z')

  it('includes all event titles in the HTML', () => {
    const html = buildDigestHtml(MOCK_EVENTS, weekStart)
    for (const event of MOCK_EVENTS) {
      expect(html).toContain(event.title)
    }
  })

  it('includes ticket links for events that have them', () => {
    const html = buildDigestHtml(MOCK_EVENTS, weekStart)
    expect(html).toContain('https://meetup.com/bristol-ai/events/123')
    expect(html).toContain('https://eventbrite.co.uk/e/pitch-night-456')
  })

  it('does not include Register link for events without ticket URL', () => {
    const html = buildDigestHtml([MOCK_EVENTS[2]!], weekStart)
    expect(html).not.toContain('Register →')
  })

  it('shows Register link for events with ticket URL', () => {
    const html = buildDigestHtml([MOCK_EVENTS[0]!], weekStart)
    expect(html).toContain('Register →')
  })

  it('includes unsubscribe placeholder', () => {
    const html = buildDigestHtml(MOCK_EVENTS, weekStart)
    expect(html).toContain('{{unsubscribe_url}}')
  })

  it('shows empty message when no events', () => {
    const html = buildDigestHtml([], weekStart)
    expect(html).toContain('No events this week')
  })

  it('is valid HTML document structure', () => {
    const html = buildDigestHtml(MOCK_EVENTS, weekStart)
    expect(html).toContain('<!DOCTYPE html>')
    expect(html).toContain('</html>')
  })

  it('includes week date in header', () => {
    const html = buildDigestHtml(MOCK_EVENTS, weekStart)
    // weekStart is 13 April 2026
    expect(html).toContain('April')
  })

  it('shows venue name when present', () => {
    const html = buildDigestHtml([MOCK_EVENTS[0]!], weekStart)
    expect(html).toContain('Engine Shed')
  })

  it('shows Free label for free events', () => {
    const html = buildDigestHtml([MOCK_EVENTS[0]!], weekStart)
    expect(html).toContain('Free')
  })
})

// Helper: build the raw Supabase row shape that getDigestEvents maps from
function toRawRow(event: DigestEvent) {
  return {
    id: event.id,
    title: event.title,
    start_at: event.start_at,
    primary_ticket_url: event.primary_ticket_url,
    venues: event.venue_name ? { name: event.venue_name } : null,
    event_tags: event.tags.map((t) => ({ tag: t })),
  }
}

function makeChain(events: DigestEvent[]) {
  return {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ data: events.map(toRawRow), error: null }),
  }
}

describe('generateWeeklyDigest', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns digest with correct event count', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    vi.mocked(supabase.from).mockReturnValue(makeChain(MOCK_EVENTS) as never)

    const digest = await generateWeeklyDigest()
    expect(digest.eventCount).toBe(3)
  })

  it('returns digest with subject containing event count', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    vi.mocked(supabase.from).mockReturnValue(makeChain(MOCK_EVENTS) as never)

    const digest = await generateWeeklyDigest()
    expect(digest.subject).toContain('3 events')
  })

  it('uses singular "event" when count is 1', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    vi.mocked(supabase.from).mockReturnValue(makeChain([MOCK_EVENTS[0]!]) as never)

    const digest = await generateWeeklyDigest()
    expect(digest.subject).toMatch(/1 event this week/)
  })

  it('weekEnd is 7 days after weekStart', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    vi.mocked(supabase.from).mockReturnValue(makeChain([]) as never)

    const digest = await generateWeeklyDigest()
    const diff = digest.weekEnd.getTime() - digest.weekStart.getTime()
    expect(diff).toBe(7 * 24 * 60 * 60 * 1000)
  })
})

describe('getDigestEvents', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns empty array on Supabase error', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const chain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({ data: null, error: { message: 'DB error' } }),
    }
    vi.mocked(supabase.from).mockReturnValue(chain as never)

    const events = await getDigestEvents()
    expect(events).toEqual([])
  })
})
