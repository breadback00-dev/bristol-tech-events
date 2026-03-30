import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CyNamScraperAdapter } from '../cynam-scraper'

vi.mock('playwright', () => ({
  chromium: { launch: vi.fn() },
}))

function makePageMock() {
  return {
    goto: vi.fn().mockResolvedValue(null),
    evaluate: vi.fn(),
    close: vi.fn().mockResolvedValue(null),
  }
}

function makeBrowserMock(listingPage: ReturnType<typeof makePageMock>, detailPages: ReturnType<typeof makePageMock>[]) {
  let index = 0
  const contextMock = {
    newPage: vi.fn().mockImplementation(async () => {
      if (index === 0) {
        index += 1
        return listingPage
      }
      const page = detailPages[index - 1]
      index += 1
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

describe('CyNamScraperAdapter', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('extracts cyberglos event details from listing/detail pages', async () => {
    const { chromium } = await import('playwright')
    const listingPage = makePageMock()
    const detailPage = makePageMock()
    const { browserMock } = makeBrowserMock(listingPage, [detailPage])
    vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

    listingPage.evaluate.mockResolvedValueOnce([
      {
        title: 'Headline Event: In the Eye of the Storm',
        url: 'https://cynam.org/events/headline-event-cyber-crisis/',
        dateText: '16 April, 2026',
      },
    ])

    detailPage.evaluate.mockResolvedValueOnce({
      title: 'Headline Event: In the Eye of the Storm',
      description: 'CyNam cyber crisis event.',
      dateBlock: 'Thursday, 16th April, 2026 6:00pm onwards Dunkertons Park, Dowdeswell Park London Rd, Cheltenham GL52 6UT',
      ticketUrl: 'https://luma.com/event/evt-S4k7wTkDHdP2ecl',
    })

    const adapter = new CyNamScraperAdapter('cynam-source')
    const events = await adapter.fetchEvents()

    expect(events).toHaveLength(1)
    expect(events[0]?.parsed_snapshot_json?.['venue_city']).toBe('Cheltenham')
    expect(events[0]?.parsed_snapshot_json?.['ticket_url']).toBe('https://luma.com/event/evt-S4k7wTkDHdP2ecl')
  })

  it('skips detail pages when no usable date can be parsed', async () => {
    const { chromium } = await import('playwright')
    const listingPage = makePageMock()
    const detailPage = makePageMock()
    const { browserMock } = makeBrowserMock(listingPage, [detailPage])
    vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

    listingPage.evaluate.mockResolvedValueOnce([
      {
        title: 'Agile Glos Meetup',
        url: 'https://cynam.org/events/agile-glos-meetup-apr/',
        dateText: 'April 2026',
      },
    ])

    detailPage.evaluate.mockResolvedValueOnce({
      title: 'Agile Glos Meetup',
      description: 'CyNam meetup without a parseable date string.',
      dateBlock: 'Join Agile Glos for their April meetup.',
      ticketUrl: null,
    })

    const adapter = new CyNamScraperAdapter('cynam-source')
    const events = await adapter.fetchEvents()

    expect(events).toHaveLength(0)
  })
})
