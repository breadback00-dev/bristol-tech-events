import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  BristolAiEventbriteAdapter,
  BristolBlockchainEventbriteAdapter,
  BristolCreativeTechEventbriteAdapter,
  BristolCyberEventbriteAdapter,
  BristolFounderEventbriteAdapter,
  BristolGreenTechEventbriteAdapter,
  BristolNetworkingEventbriteAdapter,
  BristolTalksEventbriteAdapter,
  BristolWorkshopEventbriteAdapter,
} from '../layered-eventbrite'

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
  }
}

function serverDataFor(result: Record<string, unknown>) {
  return {
    search_data: {
      events: {
        pagination: { page_count: 1, object_count: 1 },
        results: [result],
      },
    },
  }
}

describe('Layered Eventbrite adapters', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps AI results only in the AI adapter', async () => {
    const { chromium } = await import('playwright')
    vi.mocked(chromium.launch).mockResolvedValue(
      makeBrowserMock(
        serverDataFor({
          eid: '1',
          name: 'Bristol AI Builders',
          url: 'https://www.eventbrite.co.uk/e/bristol-ai-builders-tickets-1',
          summary: 'Generative AI, LLMs and ML in production.',
          start_date: '2026-06-10',
          start_time: '18:00:00',
          primary_venue: { name: 'Engine Shed', address: { city: 'Bristol', postal_code: 'BS1' } },
        })
      ).browserMock as never
    )

    const events = await new BristolAiEventbriteAdapter('ai-source').fetchEvents()
    expect(events).toHaveLength(1)
    expect(events[0]?.parsed_snapshot_json?.['tags']).toEqual(['meetup', 'ai'])
  })

  it('filters out hype results from the blockchain adapter', async () => {
    const { chromium } = await import('playwright')
    vi.mocked(chromium.launch).mockResolvedValue(
      makeBrowserMock(
        serverDataFor({
          eid: '2',
          name: 'Crypto Bull Run Night',
          url: 'https://www.eventbrite.co.uk/e/crypto-bull-run-night-tickets-2',
          summary: 'Price predictions and passive income ideas.',
          start_date: '2026-06-11',
          start_time: '18:00:00',
          primary_venue: { name: 'Venue', address: { city: 'Bristol', postal_code: 'BS1' } },
          tags: [{ display_name: 'Web3', tag: 'web3' }],
        })
      ).browserMock as never
    )

    const events = await new BristolBlockchainEventbriteAdapter('blockchain-source').fetchEvents()
    expect(events).toHaveLength(0)
  })

  it('keeps creative-tech results in the creative-tech adapter', async () => {
    const { chromium } = await import('playwright')
    vi.mocked(chromium.launch).mockResolvedValue(
      makeBrowserMock(
        serverDataFor({
          eid: '3',
          name: 'UX Design Systems Meetup',
          url: 'https://www.eventbrite.co.uk/e/ux-design-systems-meetup-tickets-3',
          summary: 'Immersive product design and user experience for builders.',
          start_date: '2026-06-12',
          start_time: '18:00:00',
          primary_venue: { name: 'Watershed', address: { city: 'Bristol', postal_code: 'BS1' } },
        })
      ).browserMock as never
    )

    const events = await new BristolCreativeTechEventbriteAdapter('creative-source').fetchEvents()
    expect(events).toHaveLength(1)
    expect(events[0]?.parsed_snapshot_json?.['tags']).toEqual(['meetup', 'creative-tech'])
  })

  it('filters out non-tech craft workshops from the workshop adapter', async () => {
    const { chromium } = await import('playwright')
    vi.mocked(chromium.launch).mockResolvedValue(
      makeBrowserMock(
        serverDataFor({
          eid: '30',
          name: 'Pottery Workshop',
          url: 'https://www.eventbrite.co.uk/e/pottery-workshop-tickets-30',
          summary: 'A hands-on clay workshop for beginners.',
          start_date: '2026-06-20',
          start_time: '13:00:00',
          primary_venue: { name: 'Studio', address: { city: 'Bristol', postal_code: 'BS1' } },
        })
      ).browserMock as never
    )

    const events = await new BristolWorkshopEventbriteAdapter('workshop-source').fetchEvents()
    expect(events).toHaveLength(0)
  })

  it('filters out non-tech sustainability craft events from the green-tech adapter', async () => {
    const { chromium } = await import('playwright')
    vi.mocked(chromium.launch).mockResolvedValue(
      makeBrowserMock(
        serverDataFor({
          eid: '31',
          name: 'Eco Crafts',
          url: 'https://www.eventbrite.co.uk/e/eco-crafts-tickets-31',
          summary: 'Sustainable making and crafting with reused materials.',
          start_date: '2026-06-21',
          start_time: '13:00:00',
          primary_venue: { name: 'Community Space', address: { city: 'Bristol', postal_code: 'BS1' } },
        })
      ).browserMock as never
    )

    const events = await new BristolGreenTechEventbriteAdapter('green-source').fetchEvents()
    expect(events).toHaveLength(0)
  })

  it('filters out generic business talks from the talks adapter when they are not tech-relevant', async () => {
    const { chromium } = await import('playwright')
    vi.mocked(chromium.launch).mockResolvedValue(
      makeBrowserMock(
        serverDataFor({
          eid: '32',
          name: 'Become a Category of One',
          url: 'https://www.eventbrite.co.uk/e/become-a-category-of-one-tickets-32',
          summary: 'A keynote on personal positioning and brand growth for consultants.',
          start_date: '2026-06-22',
          start_time: '18:00:00',
          primary_venue: { name: 'Business Lounge', address: { city: 'Bristol', postal_code: 'BS1' } },
        })
      ).browserMock as never
    )

    const events = await new BristolTalksEventbriteAdapter('talks-source').fetchEvents()
    expect(events).toHaveLength(0)
  })

  it('filters out talks that only look tech because of platform category tags', async () => {
    const { chromium } = await import('playwright')
    vi.mocked(chromium.launch).mockResolvedValue(
      makeBrowserMock(
        serverDataFor({
          eid: '33',
          name: 'Guest Talk by Sir Example',
          url: 'https://www.eventbrite.co.uk/e/guest-talk-tickets-33',
          summary: 'A guest talk by a visiting speaker.',
          start_date: '2026-06-23',
          start_time: '18:00:00',
          primary_venue: { name: 'Venue', address: { city: 'Swindon', postal_code: 'SN1' } },
          tags: [
            { display_name: 'High Tech', tag: 'high-tech' },
            { display_name: 'Seminar or Talk', tag: 'seminar' },
          ],
        })
      ).browserMock as never
    )

    const events = await new BristolTalksEventbriteAdapter('talks-source').fetchEvents()
    expect(events).toHaveLength(0)
  })

  it('keeps founder results in the founder adapter', async () => {
    const { chromium } = await import('playwright')
    vi.mocked(chromium.launch).mockResolvedValue(
      makeBrowserMock(
        serverDataFor({
          eid: '4',
          name: 'Startup Founder Investor Night',
          url: 'https://www.eventbrite.co.uk/e/founder-investor-night-tickets-4',
          summary: 'A startup networking evening for founders, investors, and early-stage tech teams.',
          start_date: '2026-06-13',
          start_time: '18:00:00',
          primary_venue: { name: 'Engine Shed', address: { city: 'Bristol', postal_code: 'BS1' } },
        })
      ).browserMock as never
    )
    const events = await new BristolFounderEventbriteAdapter('founder-source').fetchEvents()
    expect(events).toHaveLength(1)
  })

  it('keeps cyber results in the cyber adapter', async () => {
    const { chromium } = await import('playwright')
    vi.mocked(chromium.launch).mockResolvedValue(
      makeBrowserMock(
        serverDataFor({
          eid: '5',
          name: 'Cloud Security for Software Teams',
          url: 'https://www.eventbrite.co.uk/e/cloud-security-roundtable-tickets-5',
          summary: 'A cyber evening on AppSec, cloud security, and OT security for software teams.',
          start_date: '2026-06-14',
          start_time: '18:00:00',
          primary_venue: { name: 'Temple Studios', address: { city: 'Bristol', postal_code: 'BS1' } },
        })
      ).browserMock as never
    )
    const events = await new BristolCyberEventbriteAdapter('cyber-source').fetchEvents()
    expect(events).toHaveLength(1)
  })

  it('keeps tech networking results in the networking adapter', async () => {
    const { chromium } = await import('playwright')
    vi.mocked(chromium.launch).mockResolvedValue(
      makeBrowserMock(
        serverDataFor({
          eid: '6',
          name: 'Bristol Tech Morning Mixer for SaaS Founders',
          url: 'https://www.eventbrite.co.uk/e/tech-morning-mixer-tickets-6',
          summary: 'Networking to connect the Bristol tech, SaaS, and startup community.',
          start_date: '2026-06-15',
          start_time: '08:00:00',
          primary_venue: { name: 'Engine Shed', address: { city: 'Bristol', postal_code: 'BS1' } },
        })
      ).browserMock as never
    )
    const events = await new BristolNetworkingEventbriteAdapter('networking-source').fetchEvents()
    expect(events).toHaveLength(1)
  })

  it('keeps tech talks results in the talks adapter', async () => {
    const { chromium } = await import('playwright')
    vi.mocked(chromium.launch).mockResolvedValue(
      makeBrowserMock(
        serverDataFor({
          eid: '7',
          name: 'AI Product Leaders Panel',
          url: 'https://www.eventbrite.co.uk/e/digital-futures-panel-tickets-7',
          summary: 'A keynote panel and Q&A on AI product strategy with guest speakers.',
          start_date: '2026-06-16',
          start_time: '18:00:00',
          primary_venue: { name: 'Watershed', address: { city: 'Bristol', postal_code: 'BS1' } },
        })
      ).browserMock as never
    )
    const events = await new BristolTalksEventbriteAdapter('talks-source').fetchEvents()
    expect(events).toHaveLength(1)
  })

  it('keeps tech workshop results in the workshop adapter', async () => {
    const { chromium } = await import('playwright')
    vi.mocked(chromium.launch).mockResolvedValue(
      makeBrowserMock(
        serverDataFor({
          eid: '8',
          name: 'Hands-on React Workshop for Developers',
          url: 'https://www.eventbrite.co.uk/e/hands-on-react-workshop-tickets-8',
          summary: 'Bring your laptop for guided exercises in software engineering with React and TypeScript.',
          start_date: '2026-06-17',
          start_time: '18:00:00',
          primary_venue: { name: 'SETsquared', address: { city: 'Bristol', postal_code: 'BS1' } },
        })
      ).browserMock as never
    )
    const events = await new BristolWorkshopEventbriteAdapter('workshop-source').fetchEvents()
    expect(events).toHaveLength(1)
  })

  it('keeps climate-tech results in the green-tech adapter', async () => {
    const { chromium } = await import('playwright')
    vi.mocked(chromium.launch).mockResolvedValue(
      makeBrowserMock(
        serverDataFor({
          eid: '9',
          name: 'Climate Tech Net Zero Innovation Forum',
          url: 'https://www.eventbrite.co.uk/e/net-zero-innovation-forum-tickets-9',
          summary: 'Climate tech, clean energy, and circular economy discussion for innovators.',
          start_date: '2026-06-18',
          start_time: '18:00:00',
          primary_venue: { name: 'Future Leap', address: { city: 'Bristol', postal_code: 'BS8' } },
        })
      ).browserMock as never
    )
    const events = await new BristolGreenTechEventbriteAdapter('green-source').fetchEvents()
    expect(events).toHaveLength(1)
  })
})
