import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SouthWestFoundersEventbriteAdapter } from '../south-west-founders-eventbrite'

vi.mock('playwright', () => ({
  chromium: {
    launch: vi.fn(),
  },
}))

function makeBrowserMock(serverData: unknown) {
  const pageMock = {
    goto: vi.fn().mockResolvedValue(null),
    evaluate: vi.fn().mockResolvedValue(serverData),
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
  }
}

describe('SouthWestFoundersEventbriteAdapter', () => {
  const SOURCE_ID = 'south-west-founders-source-id'

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns correct adapter identity', () => {
    const adapter = new SouthWestFoundersEventbriteAdapter(SOURCE_ID)
    expect(adapter.sourceId).toBe(SOURCE_ID)
    expect(adapter.sourceName).toBe('South West Founders (Eventbrite)')
  })

  it('applies founder/networking tags to eventbrite results', async () => {
    const { chromium } = await import('playwright')
    const serverData = {
      search_data: {
        events: {
          pagination: { page_count: 1, object_count: 1 },
          results: [
            {
              eid: '1277514503269',
              name: 'South West Founders',
              url: 'https://www.eventbrite.co.uk/e/south-west-founders-tickets-1277514503269',
              summary: 'Monthly meetup for South West tech startup founders.',
              start_date: '2026-06-04',
              start_time: '18:00:00',
              end_date: '2026-06-04',
              end_time: '20:00:00',
              timezone: 'Europe/London',
              is_online_event: false,
              is_free: true,
              primary_venue: {
                name: 'Temple Studios',
                address: { city: 'Bristol', postal_code: 'BS1 6QA' },
              },
            },
          ],
        },
      },
    }

    const { browserMock } = makeBrowserMock(serverData)
    vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

    const adapter = new SouthWestFoundersEventbriteAdapter(SOURCE_ID)
    const events = await adapter.fetchEvents()

    expect(events).toHaveLength(1)
    expect(events[0]?.parsed_snapshot_json?.['tags']).toEqual([
      'meetup',
      'founder',
      'networking',
    ])
    expect(events[0]?.parsed_snapshot_json?.['venue_name']).toBe('Temple Studios')
  })
})
