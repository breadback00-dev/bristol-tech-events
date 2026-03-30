import { EventbriteScraperAdapter } from './eventbrite-scraper'
import type { RawEvent } from '@/src/types'

const SOUTH_WEST_FOUNDERS_EVENTBRITE_URL =
  'https://www.eventbrite.co.uk/d/united-kingdom--bristol/south-west-founders--events/'

export class SouthWestFoundersEventbriteAdapter extends EventbriteScraperAdapter {
  readonly sourceName = 'South West Founders (Eventbrite)'

  constructor(sourceId: string) {
    super(sourceId, {
      baseUrl: SOUTH_WEST_FOUNDERS_EVENTBRITE_URL,
      sourceName: 'South West Founders (Eventbrite)',
      externalIdPrefix: 'eventbrite',
      defaultTags: ['meetup', 'founder', 'networking'],
      maxPages: 1,
    })
  }

  override async fetchEvents(): Promise<RawEvent[]> {
    const events = await super.fetchEvents()

    return events.filter((event) => {
      const snapshot = event.parsed_snapshot_json ?? {}
      const haystack = [
        typeof snapshot['title'] === 'string' ? snapshot['title'] : null,
        typeof snapshot['description'] === 'string' ? snapshot['description'] : null,
        event.source_url,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return haystack.includes('south west founders')
    })
  }
}
