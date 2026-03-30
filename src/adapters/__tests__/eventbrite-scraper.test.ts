import { describe, it, expect, vi, beforeEach } from 'vitest'
import { EventbriteScraperAdapter } from '../eventbrite-scraper'

// Real-shape fixture based on Eventbrite's window.__SERVER_DATA__ structure
const MOCK_SERVER_DATA_PAGE_1 = {
  search_data: {
    events: {
      pagination: { page_count: 2, object_count: 3 },
      results: [
        {
          eid: '987654321',
          name: 'Bristol Tech Summit 2026',
          url: 'https://www.eventbrite.co.uk/e/bristol-tech-summit-2026-tickets-987654321',
          summary: 'Annual Bristol tech summit bringing together 500+ engineers.',
          start_date: '2026-06-15',
          start_time: '09:00:00',
          end_date: '2026-06-15',
          end_time: '18:00:00',
          timezone: 'Europe/London',
          is_online_event: false,
          is_free: false,
          image: { url: 'https://img.evbuc.com/test/123.jpg' },
          primary_venue: {
            name: 'Engine Shed',
            address: {
              address_1: 'Station Approach',
              city: 'Bristol',
              postal_code: 'BS1 6QH',
              region: 'England',
            },
          },
          primary_organizer_id: 'org123',
          tags: [{ display_name: 'Tech', prefix: 'EventbriteCategory', tag: 'tech' }],
        },
        {
          eid: '111222333',
          name: 'Free AI Workshop Bristol',
          url: 'https://www.eventbrite.co.uk/e/free-ai-workshop-bristol-tickets-111222333',
          summary: 'Hands-on workshop on building LLM applications.',
          start_date: '2026-04-10',
          start_time: '18:30:00',
          end_date: '2026-04-10',
          end_time: '21:00:00',
          timezone: 'Europe/London',
          is_online_event: false,
          is_free: true,
          image: { url: 'https://img.evbuc.com/test/456.jpg' },
          primary_venue: {
            name: 'Watershed',
            address: {
              address_1: '1 Canon\'s Road',
              city: 'Bristol',
              postal_code: 'BS1 5TX',
              region: 'England',
            },
          },
          primary_organizer_id: 'org456',
          tags: [],
        },
      ],
    },
  },
}

const MOCK_SERVER_DATA_PAGE_2 = {
  search_data: {
    events: {
      pagination: { page_count: 2, object_count: 3 },
      results: [
        {
          eid: '444555666',
          name: 'Bristol Startup Pitch Night',
          url: 'https://www.eventbrite.co.uk/e/bristol-startup-pitch-night-tickets-444555666',
          summary: 'Watch Bristol founders pitch to investors.',
          start_date: '2026-05-20',
          start_time: '19:00:00',
          end_date: '2026-05-20',
          end_time: '22:00:00',
          timezone: 'Europe/London',
          is_online_event: false,
          is_free: false,
          image: null,
          primary_venue: {
            name: 'SETsquared Bristol',
            address: {
              address_1: 'Senate House',
              city: 'Bristol',
              postal_code: 'BS8 1TH',
              region: 'England',
            },
          },
          primary_organizer_id: 'org789',
          tags: [],
        },
      ],
    },
  },
}

const EMPTY_SERVER_DATA = {
  search_data: {
    events: {
      pagination: { page_count: 1, object_count: 0 },
      results: [],
    },
  },
}

// Mock the chromium browser
function makeBrowserMock(pageDataByUrl: Record<string, unknown>) {
  const pageMock = {
    goto: vi.fn().mockResolvedValue(null),
    evaluate: vi.fn().mockImplementation(async () => {
      // Return data based on current URL
      return Object.values(pageDataByUrl)[0]
    }),
    waitForTimeout: vi.fn().mockResolvedValue(null),
    close: vi.fn().mockResolvedValue(null),
  }

  const contextMock = {
    newPage: vi.fn().mockResolvedValue(pageMock),
    close: vi.fn().mockResolvedValue(null),
  }

  return {
    browserMock: {
      newContext: vi.fn().mockResolvedValue(contextMock),
      close: vi.fn().mockResolvedValue(null),
    },
    pageMock,
    contextMock,
  }
}

// We mock playwright at the module level
vi.mock('playwright', () => ({
  chromium: {
    launch: vi.fn(),
  },
}))

describe('EventbriteScraperAdapter', () => {
  const SOURCE_ID = 'test-eventbrite-source-uuid'
  let adapter: EventbriteScraperAdapter

  beforeEach(() => {
    adapter = new EventbriteScraperAdapter(SOURCE_ID, { maxPages: 1 })
    vi.restoreAllMocks()
  })

  describe('adapter identity', () => {
    it('returns correct sourceId', () => {
      expect(adapter.sourceId).toBe(SOURCE_ID)
    })

    it('returns correct sourceName', () => {
      expect(adapter.sourceName).toBe('Eventbrite (scraper)')
    })
  })

  describe('data extraction — buildParsedSnapshot', () => {
    it('extracts title from event result', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['title']).toBe('Bristol Tech Summit 2026')
    })

    it('extracts start_at as ISO string', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      const startAt = events[0]?.parsed_snapshot_json?.['start_at'] as string
      expect(startAt).toBeTruthy()
      expect(isNaN(new Date(startAt).getTime())).toBe(false)
    })

    it('extracts venue name', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['venue_name']).toBe('Engine Shed')
    })

    it('extracts venue postcode', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['venue_postcode']).toBe('BS1 6QH')
    })

    it('captures is_free flag', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['is_free']).toBe(false)
      expect(events[1]?.parsed_snapshot_json?.['is_free']).toBe(true)
    })

    it('captures timezone', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['timezone']).toBe('Europe/London')
    })

    it('captures is_online flag', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['is_online']).toBe(false)
    })

    it('sets default tags to meetup', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      expect(events[0]?.parsed_snapshot_json?.['tags']).toContain('meetup')
    })

    it('filters out clearly non-tech Eventbrite rows even when they are in Bristol', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue({
        search_data: {
          events: {
            pagination: { page_count: 1, object_count: 1 },
            results: [
              {
                eid: '1979168065963',
                name: 'Drops: Conscious Dance (Bristol) with Raquel (DJ Amada)',
                url: 'https://www.eventbrite.co.uk/e/drops-conscious-dance-bristol-with-raquel-dj-amada-tickets-1979168065963',
                summary: 'A new monthly conscious dance event launched in January 2026!',
                start_date: '2026-04-25',
                start_time: '19:30:00',
                end_date: '2026-04-25',
                end_time: '21:30:00',
                timezone: 'Europe/London',
                is_online_event: false,
                is_free: false,
                primary_venue: {
                  name: '58th Bristol Scout Group,',
                  address: {
                    address_1: 'Gadshill Road',
                    city: 'Eastville',
                    postal_code: 'BS5 6LJ',
                    region: 'England',
                  },
                },
                tags: [
                  { display_name: 'Health & Wellness', prefix: 'EventbriteCategory', tag: 'EventbriteCategory/107' },
                  { display_name: 'Party or Social Gathering', prefix: 'EventbriteFormat', tag: 'EventbriteFormat/11' },
                  { display_name: 'Consciousdance', prefix: 'OrganizerTag', tag: 'OrganizerTag/Consciousdance' },
                ],
              },
            ],
          },
        },
      })

      const events = await adapter.fetchEvents()
      expect(events).toHaveLength(0)
    })

    it('filters out music club-night rows that mention tech house', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue({
        search_data: {
          events: {
            pagination: { page_count: 1, object_count: 1 },
            results: [
              {
                eid: '1982443766672',
                name: 'Frequency',
                url: 'https://www.eventbrite.com/e/frequency-tickets-1982443766672',
                summary:
                  'Come join us, Embraced Events & Riding High providing a night of Progressive, Latin, Funky & Tech House',
                start_date: '2026-05-02',
                start_time: '19:00:00',
                end_date: '2026-05-03',
                end_time: '01:00:00',
                timezone: 'Europe/London',
                is_online_event: false,
                is_free: false,
                primary_venue: {
                  name: 'Zed Alley',
                  address: {
                    address_1: 'Zed Alley',
                    city: 'Bristol',
                    postal_code: 'BS1',
                    region: 'England',
                  },
                },
                tags: [
                  { display_name: 'Music', prefix: 'EventbriteCategory', tag: 'EventbriteCategory/103' },
                  { display_name: 'Party or Social Gathering', prefix: 'EventbriteFormat', tag: 'EventbriteFormat/11' },
                  { display_name: 'Techhouse', prefix: 'OrganizerTag', tag: 'OrganizerTag/Techhouse' },
                  { display_name: 'electronic_dance_music', prefix: 'OrganizerTag', tag: 'OrganizerTag/electronic_dance_music' },
                ],
              },
            ],
          },
        },
      })

      const events = await adapter.fetchEvents()
      expect(events).toHaveLength(0)
    })
  })

  describe('external ID extraction', () => {
    it('extracts external_id from eid field', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      expect(events[0]?.external_id).toBe('eventbrite:987654321')
    })

    it('generates unique external_ids across all events', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      const ids = events.map((e) => e.external_id)
      const unique = new Set(ids)
      expect(unique.size).toBe(ids.length)
    })
  })

  describe('raw event structure', () => {
    it('sets source_id on all events', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      for (const event of events) {
        expect(event.source_id).toBe(SOURCE_ID)
      }
    })

    it('sets source_url to the event URL', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      expect(events[0]?.source_url).toContain('eventbrite.co.uk')
    })

    it('sets fetched_at as valid ISO timestamp', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      for (const event of events) {
        expect(isNaN(new Date(event.fetched_at).getTime())).toBe(false)
      }
    })

    it('stores raw Eventbrite payload in raw_payload_json', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1)

      const events = await adapter.fetchEvents()
      expect(events[0]?.raw_payload_json['eid']).toBe('987654321')
    })

    it('skips events with no name or url', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

      const dataWithInvalidEvent = {
        search_data: {
          events: {
            pagination: { page_count: 1, object_count: 3 },
            results: [
              { eid: '111', url: 'https://www.eventbrite.co.uk/e/test-111' }, // no name
              { eid: '222', name: 'Valid Tech Event', summary: 'A Bristol tech meetup for engineers', url: 'https://www.eventbrite.co.uk/e/valid-222' },
              { eid: '333', name: 'No URL Event' }, // no url
            ],
          },
        },
      }
      pageMock.evaluate.mockResolvedValue(dataWithInvalidEvent)

      const events = await adapter.fetchEvents()
      expect(events).toHaveLength(1)
      expect(events[0]?.raw_payload_json['eid']).toBe('222')
    })
  })

  describe('error handling', () => {
    it('returns empty array when server data is null', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(null)

      const events = await adapter.fetchEvents()
      expect(events).toEqual([])
    })

    it('returns empty array when results array is empty', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(EMPTY_SERVER_DATA)

      const events = await adapter.fetchEvents()
      expect(events).toEqual([])
    })

    it('stops pagination when page returns empty results', async () => {
      const twoPageAdapter = new EventbriteScraperAdapter(SOURCE_ID, { maxPages: 3 })
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

      let callCount = 0
      pageMock.evaluate.mockImplementation(async () => {
        callCount++
        if (callCount === 1) return MOCK_SERVER_DATA_PAGE_1
        return EMPTY_SERVER_DATA // page 2 is empty — should stop
      })

      const events = await twoPageAdapter.fetchEvents()
      expect(callCount).toBe(2) // stopped after empty page
      expect(events.length).toBe(2) // only page 1 results
    })

    it('closes browser even when page.goto throws', async () => {
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.goto.mockRejectedValue(new Error('Navigation failed'))

      const events = await adapter.fetchEvents()
      expect(events).toEqual([])
      expect(browserMock.close).toHaveBeenCalled()
    })
  })

  describe('pagination', () => {
    it('fetches multiple pages up to maxPages', async () => {
      const multiPageAdapter = new EventbriteScraperAdapter(SOURCE_ID, { maxPages: 2 })
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

      let callCount = 0
      pageMock.evaluate.mockImplementation(async () => {
        callCount++
        return callCount === 1 ? MOCK_SERVER_DATA_PAGE_1 : MOCK_SERVER_DATA_PAGE_2
      })

      const events = await multiPageAdapter.fetchEvents()
      expect(callCount).toBe(2)
      expect(events.length).toBe(3) // 2 from page 1 + 1 from page 2
    })

    it('respects maxPages limit even when more pages exist', async () => {
      const onePageAdapter = new EventbriteScraperAdapter(SOURCE_ID, { maxPages: 1 })
      const { chromium } = await import('playwright')
      const { browserMock, pageMock } = makeBrowserMock({})
      vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
      pageMock.evaluate.mockResolvedValue(MOCK_SERVER_DATA_PAGE_1) // 2 pages available

      const events = await onePageAdapter.fetchEvents()
      expect(pageMock.goto).toHaveBeenCalledTimes(1)
      expect(events.length).toBe(2)
    })
  })
})
