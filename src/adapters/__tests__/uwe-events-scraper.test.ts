import { beforeEach, describe, expect, it, vi } from 'vitest'
import { UweEventsScraperAdapter } from '../uwe-events-scraper'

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

  return { browserMock }
}

describe('UweEventsScraperAdapter', () => {
  const SOURCE_ID = 'uwe-source-id'

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns correct adapter identity', () => {
    const adapter = new UweEventsScraperAdapter(SOURCE_ID)
    expect(adapter.sourceId).toBe(SOURCE_ID)
    expect(adapter.sourceName).toBe('UWE Events (scraper)')
  })

  it('extracts relevant UWE event details from BDAS pages', async () => {
    const { chromium } = await import('playwright')
    const listingPage = makePageMock()
    const detailPage = makePageMock()
    const { browserMock } = makeBrowserMock(listingPage, [detailPage])
    vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

    listingPage.evaluate.mockResolvedValueOnce([
      {
        title: 'BDAS Waste to Worth',
        url: 'https://www.uwe.ac.uk/events/bdas-waste-to-worth',
      },
    ])

    detailPage.evaluate.mockResolvedValueOnce({
      event: {
        '@type': 'Event',
        name: 'bdas-waste-to-worth',
        description: 'Description',
        startDate: '2026-04-29T18:00:00.0000000+01:00',
        endDate: '2026-04-29T21:00:00.0000000+01:00',
        location: [{ '@type': 'Place', name: 'Watershed' }],
      },
      pageTitle: 'BDAS Waste to Worth: The Power of Repair Sharing and Reuse in Bristol',
      ticketUrl: 'https://www.eventbrite.co.uk/e/uwe-bdas-waste-to-worth',
      locationText: 'Watershed 1 Canons Road Harbourside Bristol BS1 5TX UK',
      relatedLabels: ['BDAS', 'Sustainability', 'Businesses'],
      descriptionText: 'How can circular economy practices such as repair, sharing, reuse and composting help Bristol communities?',
      isFree: true,
    })

    const adapter = new UweEventsScraperAdapter(SOURCE_ID)
    const events = await adapter.fetchEvents()

    expect(events).toHaveLength(1)
    expect(events[0]?.external_id).toBe('uwe:bdas-waste-to-worth')
    expect(events[0]?.parsed_snapshot_json?.['title']).toBe(
      'BDAS Waste to Worth: The Power of Repair Sharing and Reuse in Bristol'
    )
    expect(events[0]?.parsed_snapshot_json?.['venue_name']).toBe('Watershed')
    expect(events[0]?.parsed_snapshot_json?.['venue_postcode']).toBe('BS1 5TX')
    expect(events[0]?.parsed_snapshot_json?.['ticket_url']).toBe(
      'https://www.eventbrite.co.uk/e/uwe-bdas-waste-to-worth'
    )
    expect(events[0]?.parsed_snapshot_json?.['is_free']).toBe(true)
    expect(events[0]?.parsed_snapshot_json?.['tags']).toContain('green-tech')
    expect(events[0]?.parsed_snapshot_json?.['tags']).toContain('talks')
  })

  it('filters out irrelevant UWE events', async () => {
    const { chromium } = await import('playwright')
    const listingPage = makePageMock()
    const detailPage = makePageMock()
    const { browserMock } = makeBrowserMock(listingPage, [detailPage])
    vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

    listingPage.evaluate.mockResolvedValueOnce([
      {
        title: 'General campus open day',
        url: 'https://www.uwe.ac.uk/events/general-campus-open-day',
      },
    ])

    detailPage.evaluate.mockResolvedValueOnce({
      event: {
        '@type': 'Event',
        name: 'General campus open day',
        description: 'Visit campus and talk to staff.',
        startDate: '2026-05-10T09:00:00.0000000+01:00',
        endDate: '2026-05-10T16:00:00.0000000+01:00',
        location: [{ '@type': 'Place', name: 'Frenchay Campus' }],
      },
      pageTitle: 'General campus open day',
      ticketUrl: null,
      locationText: 'Frenchay Campus Bristol BS16 1QY',
      relatedLabels: ['Open day'],
      descriptionText: 'General admissions event.',
      isFree: null,
    })

    const adapter = new UweEventsScraperAdapter(SOURCE_ID)
    await expect(adapter.fetchEvents()).resolves.toEqual([])
  })
})
