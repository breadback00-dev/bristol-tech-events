import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Hub8ScraperAdapter } from '../hub8-scraper'

vi.mock('playwright', () => ({
  chromium: { launch: vi.fn() },
}))

function makeBrowserMock(pageMock: {
  goto: ReturnType<typeof vi.fn>
  evaluate: ReturnType<typeof vi.fn>
  close: ReturnType<typeof vi.fn>
}) {
  const contextMock = {
    newPage: vi.fn().mockResolvedValue(pageMock),
    close: vi.fn().mockResolvedValue(null),
  }

  return {
    browserMock: {
      newContext: vi.fn().mockResolvedValue(contextMock),
      close: vi.fn().mockResolvedValue(null),
    },
  }
}

describe('Hub8ScraperAdapter', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('extracts the upcoming Hub8 listing', async () => {
    const { chromium } = await import('playwright')
    const pageMock = {
      goto: vi.fn().mockResolvedValue(null),
      evaluate: vi.fn().mockResolvedValue({
        title: 'Free Co-working Week Hub8 MX & Hub8 GC',
        dateText: '13.04.26 9:00am – 5:30pm (13–17 April)',
        description: 'Hub8 opens its doors for free co-working week.',
        ticketUrl: 'https://luma.com/ara987bm',
      }),
      close: vi.fn().mockResolvedValue(null),
    }
    const { browserMock } = makeBrowserMock(pageMock)
    vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

    const adapter = new Hub8ScraperAdapter('hub8-source')
    const events = await adapter.fetchEvents()

    expect(events).toHaveLength(1)
    expect(events[0]?.parsed_snapshot_json?.['venue_city']).toBe('Cheltenham')
    expect(events[0]?.parsed_snapshot_json?.['ticket_url']).toBe('https://luma.com/ara987bm')
    expect(events[0]?.parsed_snapshot_json?.['start_at']).toBeTruthy()
  })
})
