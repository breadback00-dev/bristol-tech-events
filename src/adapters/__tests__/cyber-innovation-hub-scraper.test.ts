import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CyberInnovationHubScraperAdapter } from '../cyber-innovation-hub-scraper'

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

describe('CyberInnovationHubScraperAdapter', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('extracts location and date from listing cards', async () => {
    const { chromium } = await import('playwright')
    const pageMock = {
      goto: vi.fn().mockResolvedValue(null),
      evaluate: vi.fn().mockResolvedValue([
        {
          title: 'OT102: Foundations of OT Cyber Security – May',
          url: 'https://cyberinnovationhub.wales/events/foundations-of-ot-cyber-security-may/',
          location: 'Sbarc|Spark Building, Maindy Road, Cardiff, CF24 4HQ',
          dateText: '6-7th May 2026 | 09:00 – 17:00',
          category: 'Course',
        },
      ]),
      close: vi.fn().mockResolvedValue(null),
    }
    const { browserMock } = makeBrowserMock(pageMock)
    vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

    const adapter = new CyberInnovationHubScraperAdapter('cyberhub-source')
    const events = await adapter.fetchEvents()

    expect(events).toHaveLength(1)
    expect(events[0]?.parsed_snapshot_json?.['venue_city']).toBe('Cardiff')
    expect(events[0]?.parsed_snapshot_json?.['tags']).toEqual(['meetup', 'cyber', 'workshop'])
  })

  it('filters out non-target or dateless events at source level', async () => {
    const { chromium } = await import('playwright')
    const pageMock = {
      goto: vi.fn().mockResolvedValue(null),
      evaluate: vi.fn().mockResolvedValue([
        {
          title: 'London Security Expo',
          url: 'https://cyberinnovationhub.wales/events/london-security-expo/',
          location: '2 Savoy Place, London, WC2R 0BL',
          dateText: '22nd May 2026 | 09:00 – 17:00',
          category: 'Conference',
        },
        {
          title: 'Unknown Date Event',
          url: 'https://cyberinnovationhub.wales/events/unknown-date/',
          location: 'Sbarc|Spark Building, Cardiff, CF24 4HQ',
          dateText: null,
          category: 'Course',
        },
      ]),
      close: vi.fn().mockResolvedValue(null),
    }
    const { browserMock } = makeBrowserMock(pageMock)
    vi.mocked(chromium.launch).mockResolvedValue(browserMock as never)

    const adapter = new CyberInnovationHubScraperAdapter('cyberhub-source')
    const events = await adapter.fetchEvents()

    expect(events).toHaveLength(0)
  })
})
