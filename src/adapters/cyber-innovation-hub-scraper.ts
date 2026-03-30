import { launchBrowser } from '@/src/lib/browser'
import { BaseAdapter } from './base'
import type { RawEvent } from '@/src/types'

const CYBER_INNOVATION_HUB_EVENTS_URL = 'https://cyberinnovationhub.wales/events/'

interface ListingEvent {
  title: string
  url: string
  location: string | null
  dateText: string | null
  category: string | null
}

function urlToExternalId(url: string): string {
  const parts = url.replace(/\/$/, '').split('/').filter(Boolean)
  const slug = parts[parts.length - 1] ?? url.slice(-60)
  return `cyberinnovationhub:${slug}`
}

function parseDate(dateText: string | null): { startAt: string | null; endAt: string | null } {
  if (!dateText) return { startAt: null, endAt: null }

  const single = dateText.match(
    /(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\s+(\d{4})\s+\|\s+(\d{1,2}:\d{2})\s+[–-]\s+(\d{1,2}:\d{2})/i
  )
  if (single) {
    const [, day, month, year, startTime, endTime] = single
    const start = new Date(`${month} ${day}, ${year} ${startTime} GMT+0100`)
    const end = new Date(`${month} ${day}, ${year} ${endTime} GMT+0100`)
    return {
      startAt: Number.isNaN(start.getTime()) ? null : start.toISOString(),
      endAt: Number.isNaN(end.getTime()) ? null : end.toISOString(),
    }
  }

  const multi = dateText.match(
    /(\d{1,2})-(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\s+(\d{4})\s+\|\s+(\d{1,2}:\d{2})\s+[–-]\s+(\d{1,2}:\d{2})/i
  )
  if (multi) {
    const [, startDay, endDay, month, year, startTime, endTime] = multi
    const start = new Date(`${month} ${startDay}, ${year} ${startTime} GMT+0100`)
    const end = new Date(`${month} ${endDay}, ${year} ${endTime} GMT+0100`)
    return {
      startAt: Number.isNaN(start.getTime()) ? null : start.toISOString(),
      endAt: Number.isNaN(end.getTime()) ? null : end.toISOString(),
    }
  }

  return { startAt: null, endAt: null }
}

function extractPostcode(location: string | null): string | null {
  if (!location) return null
  const match = location.match(/\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/i)
  return match ? match[0].toUpperCase() : null
}

function extractCity(location: string | null): string {
  const text = (location ?? '').toLowerCase()
  if (text.includes('newport')) return 'Newport'
  if (text.includes('cardiff')) return 'Cardiff'
  return ''
}

function isTargetLocation(location: string | null): boolean {
  const text = (location ?? '').toLowerCase()
  return text.includes('newport') || text.includes('cardiff') || /\b(CF|NP)\d/i.test(location ?? '')
}

function buildParsedSnapshot(item: ListingEvent): Record<string, unknown> {
  const { startAt, endAt } = parseDate(item.dateText)

  return {
    title: item.title,
    description: null,
    source_url: item.url,
    start_at: startAt,
    end_at: endAt,
    timezone: 'Europe/London',
    venue_name: item.location?.split(',')[0]?.trim() ?? 'Cyber Innovation Hub',
    venue_city: extractCity(item.location),
    venue_postcode: extractPostcode(item.location),
    organizer_name: 'Cyber Innovation Hub',
    ticket_url: item.url,
    is_online: false,
    is_free: null,
    tags: ['meetup', 'cyber', item.category?.toLowerCase() === 'conference' ? 'conference' : 'workshop'],
  }
}

export class CyberInnovationHubScraperAdapter extends BaseAdapter {
  readonly sourceId: string
  readonly sourceName = 'Cyber Innovation Hub (scraper)'

  constructor(sourceId: string) {
    super()
    this.sourceId = sourceId
  }

  async fetchEvents(): Promise<RawEvent[]> {
    const browser = await launchBrowser()

    try {
      const context = await browser.newContext({
        userAgent:
          'Mozilla/5.0 (compatible; BristolTechEvents/1.0; +https://bristoltechevents.co.uk)',
      })
      const page = await context.newPage()

      try {
        await page.goto(CYBER_INNOVATION_HUB_EVENTS_URL, {
          waitUntil: 'networkidle',
          timeout: 30_000,
        })

        const listingEvents = await page.evaluate((): ListingEvent[] => {
          const cards = Array.from(document.querySelectorAll('.event-item'))
          const items = cards.map((card) => ({
            title:
              card.querySelector('.event-content a')?.textContent?.replace(/\s+/g, ' ').trim()
              ?? '',
            url:
              (card.querySelector('.event-content a') as HTMLAnchorElement | null)?.href
              ?? '',
            location:
              card.querySelector('.event-location')?.textContent?.replace(/\s+/g, ' ').trim()
              ?? null,
            dateText:
              card.querySelector('.event-date-time')?.textContent?.replace(/\s+/g, ' ').trim()
              ?? null,
            category:
              card.querySelector('.event-tax')?.textContent?.replace(/\s+/g, ' ').trim()
              ?? null,
          }))

          return items.filter((item) => item.title && item.url)
        })

        const filtered = listingEvents.filter((item) => {
          const parsed = parseDate(item.dateText)
          return !!parsed.startAt && isTargetLocation(item.location)
        })

        console.log(`[cyber-innovation-hub] ${filtered.length} target events via listing scrape`)
        await context.close()

        return filtered.map((item) => ({
          id: '',
          ...this.buildRawEvent(
            this.sourceId,
            urlToExternalId(item.url),
            item.url,
            item as unknown as Record<string, unknown>,
            buildParsedSnapshot(item)
          ),
        }))
      } catch (err) {
        console.warn(
          '[cyber-innovation-hub] scrape failed —',
          err instanceof Error ? err.message : String(err)
        )
      }

      await context.close()
    } finally {
      await browser.close()
    }

    return []
  }
}
