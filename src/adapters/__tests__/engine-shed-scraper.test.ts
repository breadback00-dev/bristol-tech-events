import { describe, it, expect, vi, beforeEach } from 'vitest'
import { EngineShedScraperAdapter } from '../engine-shed-scraper'

const JSONLD_EVENTS = [
  {
    '@type': 'Event',
    name: 'Entrepreneurship in Residence Showcase',
    description: 'University of Bristol entrepreneurs present their ventures.',
    startDate: '2026-05-12T17:30:00+01:00',
    endDate: '2026-05-12T20:00:00+01:00',
    url: 'https://engine-shed.co.uk/events/eir-showcase-may-2026/',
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
    name: 'Bristol-Bath Scaleup Workshop',
    description: 'Practical session for scaleup founders.',
    startDate: '2026-06-03T09:00:00+01:00',
    endDate: '2026-06-03T13:00:00+01:00',
    url: 'https://engine-shed.co.uk/events/scaleup-workshop-june/',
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
]

const DOM_EVENTS = [
  {
    title: 'Net Zero Innovation Forum',
    href: 'https://engine-shed.co.uk/events/net-zero-forum/',
    datetime: '2026-05-25T14:00:00+01:00',
    venue: 'Engine Shed',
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

describe('EngineShedScraperAdapter', () => {
  const SOURCE_ID = 'test-engineshed-source-uuid'
  let adapter: EngineShedScraperAdapter

  beforeEach(() => {
    adapter = new EngineShedScraperAdapter(SOURCE_ID)
    vi.restoreAllMocks()
  })

  describe('adapter identity', () => {
    it('returns correct sourceId', () => {
      expect(adapter.sourceId).toBe(SOURCE_ID)
    })

    it('returns correct sourceName', () => {
      expect(adapter.sourceName).toBe('Engine Shed (scraper)')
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

    it('extracts title', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['title']).toBe(
        'Entrepreneurship in Residence Showcase'
      )
    })

    it('extracts start_at', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['start_at']).toBe('2026-05-12T17:30:00+01:00')
    })

    it('defaults venue_name to Engine Shed when location is absent', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      const noLocation = [{ '@type': 'Event', name: 'Test Event', startDate: '2026-05-01T18:00:00+01:00', url: 'https://engine-shed.co.uk/events/test/' }]
      pageMock.evaluate.mockResolvedValueOnce(noLocation)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['venue_name']).toBe('Engine Shed')
    })

    it('defaults venue_postcode to BS1 6QH when address is absent', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      const noAddress = [{ '@type': 'Event', name: 'Test', url: 'https://engine-shed.co.uk/events/t/', startDate: '2026-05-01T18:00:00+01:00', location: { name: 'Engine Shed' } }]
      pageMock.evaluate.mockResolvedValueOnce(noAddress)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['venue_postcode']).toBe('BS1 6QH')
    })

    it('includes startup in tags', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['tags']).toContain('startup')
    })

    it('derives external_id with engineshed prefix', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.external_id).toBe('engineshed:eir-showcase-may-2026')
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

    it('generates unique external_ids', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValueOnce(JSONLD_EVENTS)

      const events = await adapter.fetchEvents()
      const ids = events.map((e) => e.external_id)
      expect(new Set(ids).size).toBe(ids.length)
    })
  })

  describe('DOM fallback path', () => {
    it('falls back to DOM when JSON-LD is empty', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(DOM_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events).toHaveLength(1)
    })

    it('extracts title from DOM', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(DOM_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['title']).toBe('Net Zero Innovation Forum')
    })

    it('uses engineshed prefix for DOM external_id', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(DOM_EVENTS)

      const events = await adapter.fetchEvents()
      expect(events[0]?.external_id).toBe('engineshed:net-zero-forum')
    })
  })

  describe('error handling', () => {
    it('returns empty array when navigation fails', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.goto.mockRejectedValue(new Error('Connection refused'))

      const events = await adapter.fetchEvents()
      expect(events).toEqual([])
    })

    it('closes browser even when navigation fails', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock()
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.goto.mockRejectedValue(new Error('Connection refused'))

      await adapter.fetchEvents()
      expect(browserMock.close).toHaveBeenCalled()
    })

    it('returns empty array when both strategies yield nothing', async () => {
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
