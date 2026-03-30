import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WatershedScraperAdapter } from '../watershed-scraper'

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

function makeBrowserMock(
  listingPage: ReturnType<typeof makePageMock>,
  detailPages: ReturnType<typeof makePageMock>[]
) {
  let pageIndex = 0
  const contextMock = {
    newPage: vi.fn().mockImplementation(async () => {
      if (pageIndex === 0) {
        pageIndex += 1
        return listingPage
      }
      const page = detailPages[pageIndex - 1]
      pageIndex += 1
      return page
    }),
    close: vi.fn().mockResolvedValue(null),
  }

  return {
    browserMock: {
      newContext: vi.fn().mockResolvedValue(contextMock),
      close: vi.fn().mockResolvedValue(null),
    },
  }
}

describe('WatershedScraperAdapter', () => {
  const SOURCE_ID = 'watershed-source-id'

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns correct adapter identity', () => {
    const adapter = new WatershedScraperAdapter(SOURCE_ID)
    expect(adapter.sourceId).toBe(SOURCE_ID)
    expect(adapter.sourceName).toBe('Watershed / Pervasive Media Studio (scraper)')
  })

  it('keeps tech-relevant Pervasive Media Studio events and drops generic cinema', async () => {
    const { chromium } = await import('playwright')
    const listingPage = makePageMock()
    const techDetailPage = makePageMock()
    const cinemaDetailPage = makePageMock()
    const { browserMock } = makeBrowserMock(listingPage, [techDetailPage, cinemaDetailPage])
    vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

    listingPage.evaluate.mockResolvedValueOnce([
      {
        title: 'DMLab Bristol: Assistive Music Technology Workshop',
        url: 'https://www.watershed.co.uk/whatson/13903/dmlab-bristol-assistive-music-technology-workshop',
      },
      {
        title: 'La Grazia',
        url: 'https://www.watershed.co.uk/whatson/13862/la-grazia',
      },
    ])

    techDetailPage.evaluate.mockResolvedValueOnce({
      title: 'DMLab Bristol: Assistive Music Technology Workshop',
      description: 'Creative technology workshop for makers, musicians and technologists.',
      dateText: 'Thu 23 April 17:30-20:30',
      venueName: 'Pervasive Media Studio',
      categories: ['Creative Technology', 'Meet up', 'Networking', 'Talk', 'Workshop'],
      ticketUrl: 'https://www.watershed.co.uk/whatson/13903/dmlab-bristol-assistive-music-technology-workshop#booking-info',
      isFree: true,
      bodyText: 'Join makers, musicians and technologists to explore assistive music technology.',
    })

    cinemaDetailPage.evaluate.mockResolvedValueOnce({
      title: 'La Grazia',
      description: 'A standard cinema screening.',
      dateText: 'Thu 23 April 20:00-22:00',
      venueName: 'Watershed',
      categories: ['Cinema'],
      ticketUrl: null,
      isFree: false,
      bodyText: 'An evening film screening at Watershed cinema.',
    })

    const adapter = new WatershedScraperAdapter(SOURCE_ID)
    const events = await adapter.fetchEvents()

    expect(events).toHaveLength(1)
    expect(events[0]?.external_id).toBe('watershed:13903')
    expect(events[0]?.parsed_snapshot_json?.['venue_name']).toBe('Pervasive Media Studio')
    expect(events[0]?.parsed_snapshot_json?.['tags']).toEqual(
      expect.arrayContaining(['creative-tech', 'workshop', 'networking', 'free'])
    )
  })
})
