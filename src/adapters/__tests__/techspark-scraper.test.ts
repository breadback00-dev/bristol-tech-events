import { describe, it, expect, vi, beforeEach } from 'vitest'
import { TechSparkScraperAdapter } from '../techspark-scraper'

// Fixture: realistic JSON-LD Event objects as returned by page.evaluate
const JSONLD_EVENTS = [
  {
    '@type': 'Event',
    name: 'Bristol AI Summit 2026',
    description: 'Annual AI summit for Bristol tech community.',
    startDate: '2026-04-15T09:00:00+01:00',
    endDate: '2026-04-15T17:00:00+01:00',
    url: 'https://techspark.co/event/bristol-ai-summit-2026/',
    location: {
      '@type': 'Place',
      name: 'Engine Shed',
      address: {
        streetAddress: 'Station Approach',
        addressLocality: 'Bristol',
        postalCode: 'BS1 6QH',
      },
    },
  },
  {
    '@type': 'Event',
    name: 'Women in Tech Bristol Meetup',
    description: 'Monthly gathering for women in Bristol tech.',
    startDate: '2026-04-22T18:30:00+01:00',
    endDate: '2026-04-22T21:00:00+01:00',
    url: 'https://techspark.co/event/women-in-tech-bristol-april/',
    location: {
      '@type': 'Place',
      name: 'Watershed',
      address: {
        streetAddress: "1 Canon's Road",
        addressLocality: 'Bristol',
        postalCode: 'BS1 5TX',
      },
    },
  },
]

// Fixture: DOM scrape results (page.evaluate second call when JSON-LD returns empty)
const DOM_EVENTS = [
  {
    title: 'Bristol Founders Dinner',
    href: 'https://techspark.co/event/founders-dinner-may/',
    datetime: '2026-05-10T19:00:00+01:00',
    venue: 'The Clifton Sausage, Bristol',
  },
  {
    title: 'Deep Tech Bristol',
    href: 'https://techspark.co/event/deep-tech-bristol/',
    datetime: '2026-05-18T18:00:00+01:00',
    venue: null,
  },
]

vi.mock('playwright', () => ({
  chromium: {
    launch: vi.fn(),
  },
}))

function makeBrowserMock() {
  const pageMock = {
    goto: vi.fn().mockResolvedValue(null),
    evaluate: vi.fn(),
    close: vi.fn().mockResolvedValue(null),
  }
  const contextMock = {
    newPage: vi.fn().mockResolvedValue(pageMock),
    close: vi.fn().mockResolvedValue(null),
  }
  const browserMock = {
    newContext: vi.fn().mockResolvedValue(contextMock),
    close: vi.fn().mockResolvedValue(null),
  }
  return { browserMock, contextMock, pageMock }
}

describe('TechSparkScraperAdapter', () => {
  const SOURCE_ID = 'test-techspark-source-uuid'
  let adapter: TechSparkScraperAdapter

  beforeEach(() => {
    adapter = new TechSparkScraperAdapter(SOURCE_ID)
    vi.restoreAllMocks()
  })

  describe('adapter identity', () => {
    it('returns correct sourceId', () => {
      expect(adapter.sourceId).toBe(SOURCE_ID)
    })

    it('returns correct sourceName', () => {
      expect(adapter.sourceName).toBe('techSPARK (scraper)')
    })
  })

  describe('JSON-LD extraction path', () => {
    it('extracts events from schema.org JSON-LD when present', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events).toHaveLength(2)
    })

    it('extracts title from JSON-LD', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['title']).toBe('Bristol AI Summit 2026')
    })

    it('extracts start_at from JSON-LD startDate', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['start_at']).toBe('2026-04-15T09:00:00+01:00')
    })

    it('extracts end_at from JSON-LD endDate', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['end_at']).toBe('2026-04-15T17:00:00+01:00')
    })

    it('extracts venue_name from JSON-LD location', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['venue_name']).toBe('Engine Shed')
    })

    it('extracts venue_postcode from JSON-LD address', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['venue_postcode']).toBe('BS1 6QH')
    })

    it('extracts description', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['description']).toBe(
        'Annual AI summit for Bristol tech community.'
      )
    })

    it('derives external_id from event URL slug', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.external_id).toBe('techspark:bristol-ai-summit-2026')
    })

    it('sets source_url to event URL', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.source_url).toBe(
        'https://techspark.co/event/bristol-ai-summit-2026/'
      )
    })

    it('skips events with no name', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      const withUnnamed = [
        { '@type': 'Event', url: 'https://techspark.co/event/no-name/' }, // no name
        ...JSONLD_EVENTS,
      ]
      pageMock.evaluate.mockResolvedValueOnce(withUnnamed)

      const events = await adapter.fetchEvents()
      expect(events).toHaveLength(2) // only the 2 named events
    })

    it('sets timezone to Europe/London', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['timezone']).toBe('Europe/London')
    })

    it('sets is_online to false by default', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['is_online']).toBe(false)
    })

    it('includes meetup in tags', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['tags']).toContain('meetup')
    })

    it('sets source_id on all events', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      for (const event of events) {
        expect(event.source_id).toBe(SOURCE_ID)
      }
    })
  })

  describe('DOM fallback path', () => {
    it('falls back to DOM when JSON-LD returns empty', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate
        .mockResolvedValueOnce([]) // JSON-LD: empty
        .mockResolvedValueOnce(DOM_EVENTS) // DOM: results

      const events = await adapter.fetchEvents()
      expect(events).toHaveLength(2)
    })

    it('extracts title from DOM results', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(DOM_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['title']).toBe('Bristol Founders Dinner')
    })

    it('extracts start_at from DOM datetime', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(DOM_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['start_at']).toBe('2026-05-10T19:00:00+01:00')
    })

    it('derives external_id from event URL slug in DOM path', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(DOM_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.external_id).toBe('techspark:founders-dinner-may')
    })

    it('handles null venue gracefully in DOM path', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(DOM_EVENTS)

      const events = await adapter.fetchEvents()
      // DOM_EVENTS[1] has null venue — should not throw
      expect(events[1]?.parsed_snapshot_json?.['venue_name']).toBeNull()
    })
  })

  describe('error handling', () => {
    it('returns empty array when page.goto throws', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.goto.mockRejectedValue(new Error('Navigation timeout'))

      const events = await adapter.fetchEvents()
      expect(events).toEqual([])
    })

    it('closes browser even when navigation fails', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.goto.mockRejectedValue(new Error('Navigation timeout'))

      await adapter.fetchEvents()
      expect(browserMock.close).toHaveBeenCalled()
    })

    it('returns empty array when both JSON-LD and DOM return empty', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])

      const events = await adapter.fetchEvents()
      expect(events).toEqual([])
    })
  })
})
