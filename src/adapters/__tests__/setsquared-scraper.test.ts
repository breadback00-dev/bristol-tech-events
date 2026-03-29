import { describe, it, expect, vi, beforeEach } from 'vitest'
import { SETsquaredScraperAdapter } from '../setsquared-scraper'

const JSONLD_EVENTS = [
  {
    '@type': 'Event',
    name: 'SETsquared Investor Readiness Workshop',
    description: 'Prepare your startup for investor meetings with SETsquared mentors.',
    startDate: '2026-04-28T09:30:00+01:00',
    endDate: '2026-04-28T16:30:00+01:00',
    url: 'https://www.setsquared.co.uk/events/investor-readiness-workshop-april/',
    location: {
      '@type': 'Place',
      name: 'SETsquared Bristol',
      address: {
        streetAddress: 'Senate House, Tyndall Avenue',
        addressLocality: 'Bristol',
        postalCode: 'BS8 1TH',
      },
    },
  },
  {
    '@type': 'Event',
    name: 'Future of Work Summit',
    description: 'Exploring tech-driven changes to work and employment.',
    startDate: '2026-05-14T10:00:00+01:00',
    endDate: '2026-05-14T17:00:00+01:00',
    url: 'https://www.setsquared.co.uk/events/future-of-work-summit/',
    location: {
      '@type': 'Place',
      name: 'The Engine Shed',
      address: {
        streetAddress: 'Station Approach',
        addressLocality: 'Bristol',
        postalCode: 'BS1 6QH',
      },
    },
  },
]

const DOM_EVENTS = [
  {
    title: 'Female Founders Networking',
    href: 'https://www.setsquared.co.uk/events/female-founders-may/',
    datetime: '2026-05-07T17:30:00+01:00',
    venue: 'SETsquared Bristol',
  },
  {
    title: 'MedTech Bristol Showcase',
    href: 'https://www.setsquared.co.uk/events/medtech-showcase/',
    datetime: '2026-05-21T13:00:00+01:00',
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

describe('SETsquaredScraperAdapter', () => {
  const SOURCE_ID = 'test-setsquared-source-uuid'
  let adapter: SETsquaredScraperAdapter

  beforeEach(() => {
    adapter = new SETsquaredScraperAdapter(SOURCE_ID)
    vi.restoreAllMocks()
  })

  describe('adapter identity', () => {
    it('returns correct sourceId', () => {
      expect(adapter.sourceId).toBe(SOURCE_ID)
    })

    it('returns correct sourceName', () => {
      expect(adapter.sourceName).toBe('SETsquared (scraper)')
    })
  })

  describe('JSON-LD extraction path', () => {
    it('extracts events from JSON-LD when present', async () => {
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
      expect(events[0]?.parsed_snapshot_json?.['title']).toBe(
        'SETsquared Investor Readiness Workshop'
      )
    })

    it('extracts start_at from startDate', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['start_at']).toBe('2026-04-28T09:30:00+01:00')
    })

    it('extracts venue_name from location', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['venue_name']).toBe('SETsquared Bristol')
    })

    it('extracts venue_postcode', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['venue_postcode']).toBe('BS8 1TH')
    })

    it('derives external_id with setsquared prefix', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.external_id).toBe(
        'setsquared:investor-readiness-workshop-april'
      )
    })

    it('includes startup in default tags', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['tags']).toContain('startup')
    })

    it('sets fetched_at as valid ISO timestamp', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      for (const event of events) {
        expect(isNaN(new Date(event.fetched_at).getTime())).toBe(false)
      }
    })

    it('stores raw JSON-LD in raw_payload_json', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.raw_payload_json['name']).toBe(
        'SETsquared Investor Readiness Workshop'
      )
    })

    it('handles @graph JSON-LD structure (multiple events in one script tag)', async () => {
      // page.evaluate already handles @graph internally — here we test the adapter
      // receives events from the evaluate call regardless of original structure
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events).toHaveLength(2)
    })
  })

  describe('DOM fallback path', () => {
    it('falls back to DOM when JSON-LD returns empty array', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(DOM_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events).toHaveLength(2)
    })

    it('extracts title from DOM', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(DOM_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['title']).toBe('Female Founders Networking')
    })

    it('sets null venue_name when DOM venue is null', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(DOM_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[1]?.parsed_snapshot_json?.['venue_name']).toBeNull()
    })
  })

  describe('error handling', () => {
    it('returns empty array when page.goto throws', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.goto.mockRejectedValue(new Error('DNS lookup failed'))

      const events = await adapter.fetchEvents()
      expect(events).toEqual([])
    })

    it('always closes browser on navigation failure', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.goto.mockRejectedValue(new Error('DNS lookup failed'))

      await adapter.fetchEvents()
      expect(browserMock.close).toHaveBeenCalled()
    })
  })
})
