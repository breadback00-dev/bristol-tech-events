import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TramshedTechScraperAdapter } from '../tramshed-tech-scraper'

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

describe('TramshedTechScraperAdapter', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('extracts JSON-LD event details', async () => {
    const { chromium } = await import('playwright')
    const listingPage = makePageMock()
    const detailPage = makePageMock()
    const { browserMock } = makeBrowserMock(listingPage, [detailPage])
    vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

    listingPage.evaluate.mockResolvedValueOnce([
      { title: 'Breakfast Club', url: 'https://www.tramshedtech.co.uk/events/breakfast-club-15-04-2026/' },
    ])
    detailPage.evaluate.mockResolvedValueOnce({
      '@type': 'Event',
      name: 'Breakfast Club',
      description: 'Monthly networking breakfast.',
      startDate: '2026-04-15T09:30',
      endDate: '2026-04-15T10:00',
      location: { name: 'All Sites', address: { addressLocality: 'Cardiff', postalCode: 'CF149DH' } },
      organizer: { name: 'Tramshed Tech' },
    })

    const adapter = new TramshedTechScraperAdapter('tramshed-source')
    const events = await adapter.fetchEvents()

    expect(events).toHaveLength(1)
    expect(events[0]?.parsed_snapshot_json?.['venue_city']).toBe('Cardiff')
    expect(events[0]?.parsed_snapshot_json?.['tags']).toEqual(['meetup', 'founder', 'networking'])
    expect(events[0]?.parsed_snapshot_json?.['start_at']).toBeTruthy()
  })

  it('filters out Tramshed events outside the near-Bristol target area', async () => {
    const { chromium } = await import('playwright')
    const listingPage = makePageMock()
    const detailPage = makePageMock()
    const { browserMock } = makeBrowserMock(listingPage, [detailPage])
    vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

    listingPage.evaluate.mockResolvedValueOnce([
      { title: 'Free Coworking Day', url: 'https://www.tramshedtech.co.uk/events/free-coworking-day-30-04-2026/' },
    ])
    detailPage.evaluate.mockResolvedValueOnce({
      '@type': 'Event',
      name: 'Free Coworking Day',
      description: 'Coworking day in Swansea.',
      startDate: '2026-04-30T09:00',
      endDate: '2026-04-30T17:00',
      location: { name: 'Palace Swansea', address: { addressLocality: 'Swansea', postalCode: 'SA1 1NE' } },
      organizer: { name: 'Tramshed Tech' },
    })

    const adapter = new TramshedTechScraperAdapter('tramshed-source')
    const events = await adapter.fetchEvents()

    expect(events).toHaveLength(0)
  })
})
