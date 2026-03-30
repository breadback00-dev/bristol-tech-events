import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FutureLeapScraperAdapter } from '../future-leap-scraper'

vi.mock('playwright', () => ({
  chromium: {
    launch: vi.fn(),
  },
}))

function makePageMock() {
  return {
    goto: vi.fn().mockResolvedValue(null),
    evaluate: vi.fn(),
    close: vi.fn().mockResolvedValue(null),
  }
}

function makeBrowserMock(listingPage: ReturnType<typeof makePageMock>, detailPages: ReturnType<typeof makePageMock>[]) {
  let pageIndex = 0
  const contextMock = {
    newPage: vi.fn().mockImplementation(async () => {
      if (pageIndex === 0) {
        pageIndex++
        return listingPage
      }
      const page = detailPages[pageIndex - 1]
      pageIndex++
      return page
    }),
    close: vi.fn().mockResolvedValue(null),
  }

  const browserMock = {
    newContext: vi.fn().mockResolvedValue(contextMock),
    close: vi.fn().mockResolvedValue(null),
  }

  return { browserMock, contextMock }
}

describe('FutureLeapScraperAdapter', () => {
  const SOURCE_ID = 'future-leap-source-id'

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns correct adapter identity', () => {
    const adapter = new FutureLeapScraperAdapter(SOURCE_ID)
    expect(adapter.sourceId).toBe(SOURCE_ID)
    expect(adapter.sourceName).toBe('Future Leap (scraper)')
  })

  it('extracts listing links and detail metadata', async () => {
    const { chromium } = await import('playwright')
    const listingPage = makePageMock()
    const detailPageA = makePageMock()
    const detailPageB = makePageMock()
    const { browserMock } = makeBrowserMock(listingPage, [detailPageA, detailPageB])
    vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

    listingPage.evaluate.mockResolvedValueOnce([
      {
        title: 'Win More Work in 2026: For Bristol Builders',
        url: 'https://futureleap.co.uk/win-more-work-in-2026-for-bristol-builders/',
      },
      {
        title: 'Cycle & Co-work',
        url: 'https://futureleap.co.uk/cycle-co-work/',
      },
    ])

    detailPageA.evaluate.mockResolvedValueOnce({
      title: 'Win More Work in 2026: For Bristol Builders',
      ogDescription:
        'Thurs 26th March | 5:30pm – 7:30pm | Grounded Bedminster, BS3 4HL Get Tickets Running a trade business is a constant juggle.',
      bodyText: 'Grounded Bedminster BS3 4HL Get Tickets',
      ticketUrl: 'https://www.eventbrite.co.uk/e/future-leap-builders',
      publishedTime: '2026-03-26T14:46:12+00:00',
    })

    detailPageB.evaluate.mockResolvedValueOnce({
      title: 'Cycle & Co-work',
      ogDescription:
        'April 8, 2026 | 9:00am – 11:00am | Future Leap Clifton, Bristol Join us for a morning of co-working.',
      bodyText: 'Future Leap Clifton Bristol',
      ticketUrl: null,
      publishedTime: '2026-04-01T10:00:00+00:00',
    })

    const adapter = new FutureLeapScraperAdapter(SOURCE_ID)
    const events = await adapter.fetchEvents()

    expect(events).toHaveLength(2)
    expect(events[0]?.external_id).toBe('futureleap:win-more-work-in-2026-for-bristol-builders')
    expect(events[0]?.parsed_snapshot_json?.['venue_postcode']).toBe('BS3 4HL')
    expect(events[0]?.parsed_snapshot_json?.['start_at']).toBe('2026-03-26T16:30:00.000Z')
    expect(events[0]?.parsed_snapshot_json?.['end_at']).toBe('2026-03-26T18:30:00.000Z')
    expect(events[0]?.parsed_snapshot_json?.['ticket_url']).toBe(
      'https://www.eventbrite.co.uk/e/future-leap-builders'
    )
    expect(events[1]?.parsed_snapshot_json?.['venue_name']).toBe('Future Leap Clifton')
    expect(events[1]?.parsed_snapshot_json?.['venue_city']).toBe('Bristol')
    expect(events[1]?.parsed_snapshot_json?.['tags']).toEqual(['meetup', 'green-tech'])
  })

  it('returns empty array when listing navigation fails', async () => {
    const { chromium } = await import('playwright')
    const listingPage = makePageMock()
    const { browserMock } = makeBrowserMock(listingPage, [])
    vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)
    listingPage.goto.mockRejectedValue(new Error('Connection refused'))

    const adapter = new FutureLeapScraperAdapter(SOURCE_ID)
    await expect(adapter.fetchEvents()).resolves.toEqual([])
  })
})
