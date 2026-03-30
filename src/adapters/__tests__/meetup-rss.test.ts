import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  BathMeetupRssAdapter,
  BATH_MEETUP_GROUPS,
  MeetupRssAdapter,
  BRISTOL_MEETUP_GROUPS,
} from '../meetup-rss'

// Real RSS sample from meetup.com — captured from codehub-bristol feed
const REAL_RSS_FIXTURE = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:geo="http://www.w3.org/2003/01/geo/wgs84_pos#">
  <channel>
    <title>CodeHub Bristol Events</title>
    <link>https://www.meetup.com/codehub-bristol/events</link>
    <description>Upcoming events for CodeHub Bristol</description>
    <item>
      <title><![CDATA[Hack Night #42]]></title>
      <link>https://www.meetup.com/codehub-bristol/events/298765432/</link>
      <description><![CDATA[Monthly hack night at Engine Shed. All welcome.]]></description>
      <pubDate>Mon, 31 Mar 2026 18:30:00 +0000</pubDate>
      <guid>https://www.meetup.com/codehub-bristol/events/298765432/</guid>
    </item>
    <item>
      <title><![CDATA[Hack Night #43]]></title>
      <link>https://www.meetup.com/codehub-bristol/events/298765433/</link>
      <description><![CDATA[Monthly hack night. Bring your projects!]]></description>
      <pubDate>Mon, 28 Apr 2026 18:30:00 +0000</pubDate>
      <guid>https://www.meetup.com/codehub-bristol/events/298765433/</guid>
    </item>
  </channel>
</rss>`

const EMPTY_RSS_FIXTURE = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>No Events Group</title>
    <link>https://www.meetup.com/no-events-group/events</link>
    <description>No upcoming events</description>
  </channel>
</rss>`

const MALFORMED_RSS_FIXTURE = `<?xml version="1.0"?>
<rss version="2.0">
  <channel>
    <item>
      <title>Missing link item</title>
    </item>
    <item>
      <title><![CDATA[Valid Event]]></title>
      <link>https://www.meetup.com/some-group/events/123/</link>
      <pubDate>Tue, 01 Apr 2026 19:00:00 +0000</pubDate>
      <guid>https://www.meetup.com/some-group/events/123/</guid>
    </item>
  </channel>
</rss>`

describe('MeetupRssAdapter', () => {
  const SOURCE_ID = 'test-source-uuid'
  let adapter: MeetupRssAdapter

  beforeEach(() => {
    adapter = new MeetupRssAdapter(SOURCE_ID, { delayMs: 0 })
    vi.restoreAllMocks()
  })

  describe('group list', () => {
    it('has at least 10 active Bristol groups', () => {
      expect(BRISTOL_MEETUP_GROUPS.length).toBeGreaterThanOrEqual(10)
    })

    it('includes hidden-signal Bristol community groups', () => {
      const slugs = BRISTOL_MEETUP_GROUPS.map((group) => group.slug)
      expect(slugs).toContain('techie-brekkie')
      expect(slugs).toContain('the-bristol-tech-symposium')
      expect(slugs).toContain('es/tech-ethics-bristol')
      expect(slugs).toContain('bristol-technology-group')
    })

    it('includes blockchain, green-tech, and workshop source-expansion groups', () => {
      const slugs = BRISTOL_MEETUP_GROUPS.map((group) => group.slug)
      expect(slugs).toContain('greentech-south-west')
      expect(slugs).toContain('codehub-bristol')
      expect(slugs).toContain('software-crafters-bristol')
      expect(slugs).toContain('ibm-code-bristol')
      expect(slugs).toContain('offchain-bristol')
      expect(slugs).toContain('bristol-crypto-web3-meetup-group')
    })

    it('all groups have a non-empty slug', () => {
      for (const group of BRISTOL_MEETUP_GROUPS) {
        expect(group.slug).toBeTruthy()
        expect(group.slug.length).toBeGreaterThan(0)
      }
    })

    it('all groups have at least one tag', () => {
      for (const group of BRISTOL_MEETUP_GROUPS) {
        expect(group.tags.length).toBeGreaterThanOrEqual(1)
      }
    })

    it('has no duplicate slugs', () => {
      const slugs = BRISTOL_MEETUP_GROUPS.map((g) => g.slug)
      const unique = new Set(slugs)
      expect(unique.size).toBe(slugs.length)
    })
  })

  describe('adapter identity', () => {
    it('returns correct sourceId', () => {
      expect(adapter.sourceId).toBe(SOURCE_ID)
    })

    it('returns correct sourceName', () => {
      expect(adapter.sourceName).toBe('Meetup (RSS)')
    })
  })

  describe('fetchEvents — happy path', () => {
    it('returns raw events from a valid RSS feed', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(REAL_RSS_FIXTURE),
      }))

      const events = await adapter.fetchEvents()
      expect(events.length).toBeGreaterThan(0)
    })

    it('sets source_id on all events', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(REAL_RSS_FIXTURE),
      }))

      const events = await adapter.fetchEvents()
      for (const event of events) {
        expect(event.source_id).toBe(SOURCE_ID)
      }
    })

    it('extracts external_id from event URL', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(REAL_RSS_FIXTURE),
      }))

      const events = await adapter.fetchEvents()
      const firstEvent = events[0]
      expect(firstEvent?.external_id).toContain('298765432')
    })

    it('sets source_url to the event link', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(REAL_RSS_FIXTURE),
      }))

      const events = await adapter.fetchEvents()
      expect(events[0]?.source_url).toContain('meetup.com')
    })

    it('stores group_slug in raw_payload_json', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(REAL_RSS_FIXTURE),
      }))

      const events = await adapter.fetchEvents()
      expect(events[0]?.raw_payload_json['group_slug']).toBe('codehub-bristol')
    })

    it('stores tags in raw_payload_json', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(REAL_RSS_FIXTURE),
      }))

      const events = await adapter.fetchEvents()
      expect(Array.isArray(events[0]?.raw_payload_json['tags'])).toBe(true)
    })

    it('stores parsed_snapshot_json with title and start_at', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(REAL_RSS_FIXTURE),
      }))

      const events = await adapter.fetchEvents()
      const snapshot = events[0]?.parsed_snapshot_json
      expect(snapshot?.['title']).toBe('Hack Night #42')
      expect(snapshot?.['start_at']).toBeTruthy()
    })

    it('parses pubDate into a valid ISO string', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(REAL_RSS_FIXTURE),
      }))

      const events = await adapter.fetchEvents()
      const snapshot = events[0]?.parsed_snapshot_json
      const startAt = snapshot?.['start_at'] as string
      expect(() => new Date(startAt)).not.toThrow()
      expect(isNaN(new Date(startAt).getTime())).toBe(false)
    })
  })

  describe('fetchEvents — error handling', () => {
    it('skips a group that returns HTTP 404 and continues with others', async () => {
      let callCount = 0
      vi.stubGlobal('fetch', vi.fn().mockImplementation(() => {
        callCount++
        if (callCount === 1) {
          return Promise.resolve({ ok: false, status: 404, text: () => Promise.resolve('') })
        }
        return Promise.resolve({ ok: true, text: () => Promise.resolve(REAL_RSS_FIXTURE) })
      }))

      const events = await adapter.fetchEvents()
      // First group skipped, rest should still return events
      expect(events.length).toBeGreaterThan(0)
    })

    it('skips a group where fetch throws a network error', async () => {
      let callCount = 0
      vi.stubGlobal('fetch', vi.fn().mockImplementation(() => {
        callCount++
        if (callCount === 1) return Promise.reject(new Error('Network error'))
        return Promise.resolve({ ok: true, text: () => Promise.resolve(REAL_RSS_FIXTURE) })
      }))

      // Should not throw
      await expect(adapter.fetchEvents()).resolves.toBeDefined()
    })

    it('returns empty array when all groups fail', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('All down')))
      const events = await adapter.fetchEvents()
      expect(events).toEqual([])
    })
  })

  describe('fetchEvents — edge cases', () => {
    it('returns empty array for feed with no items', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(EMPTY_RSS_FIXTURE),
      }))

      const events = await adapter.fetchEvents()
      expect(events).toEqual([])
    })

    it('skips items missing a link', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(MALFORMED_RSS_FIXTURE),
      }))

      const events = await adapter.fetchEvents()
      // Only the valid item should be returned
      for (const event of events) {
        expect(event.source_url).toBeTruthy()
      }
    })

    it('handles missing pubDate gracefully — uses current time', async () => {
      const noPubDateRss = `<rss><channel>
        <item>
          <title><![CDATA[Event without date]]></title>
          <link>https://www.meetup.com/some-group/events/999/</link>
          <guid>https://www.meetup.com/some-group/events/999/</guid>
        </item>
      </channel></rss>`

      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(noPubDateRss),
      }))

      const events = await adapter.fetchEvents()
      const snapshot = events[0]?.parsed_snapshot_json
      expect(snapshot?.['start_at']).toBeTruthy()
      expect(isNaN(new Date(snapshot?.['start_at'] as string).getTime())).toBe(false)
    })

    it('generates unique external_ids per event', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(REAL_RSS_FIXTURE),
      }))

      const events = await adapter.fetchEvents()
      const ids = events.map((e) => e.external_id)
      const unique = new Set(ids)
      expect(unique.size).toBe(ids.length)
    })

    it('sets fetched_at as a valid ISO timestamp', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(REAL_RSS_FIXTURE),
      }))

      const events = await adapter.fetchEvents()
      for (const event of events) {
        expect(isNaN(new Date(event.fetched_at).getTime())).toBe(false)
      }
    })
  })
})

describe('BathMeetupRssAdapter', () => {
  it('targets the Bath Meetup group set', () => {
    expect(BATH_MEETUP_GROUPS.map((group) => group.slug)).toContain('bathspark')
  })

  it('stamps parsed snapshot with Bath venue_city', async () => {
    const adapter = new BathMeetupRssAdapter('bath-source-id', { delayMs: 0 })

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(REAL_RSS_FIXTURE),
    }))

    const events = await adapter.fetchEvents()
    expect(events[0]?.parsed_snapshot_json?.['venue_city']).toBe('Bath')
    expect(events[0]?.raw_payload_json['group_slug']).toBe('bathspark')
  })
})
