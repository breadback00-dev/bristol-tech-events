import { launchBrowser } from '@/src/lib/browser'
import { BaseAdapter } from './base'
import type { RawEvent } from '@/src/types'

const HUB8_EVENTS_URL = 'https://hub8and.co/events/'

interface Hub8Event {
  title: string
  dateText: string | null
  description: string | null
  ticketUrl: string | null
}

function urlToExternalId(title: string): string {
  return `hub8:${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
}

function to24Hour(time: string, meridiem: string | undefined): string | null {
  const match = time.match(/^(\d{1,2}):(\d{2})$/)
  if (!match) return null

  let hours = Number.parseInt(match[1] ?? '', 10)
  const minutes = match[2]
  if (Number.isNaN(hours) || !minutes) return null

  const suffix = (meridiem ?? '').toLowerCase()
  if (suffix === 'pm' && hours < 12) hours += 12
  if (suffix === 'am' && hours === 12) hours = 0

  return `${String(hours).padStart(2, '0')}:${minutes}`
}

function parseHub8Date(text: string | null): { startAt: string | null; endAt: string | null } {
  if (!text) return { startAt: null, endAt: null }

  const match = text.match(
    /(\d{2})\.(\d{2})\.(\d{2})\s+(\d{1,2}:\d{2})(am|pm)?\s+[–-]\s+(\d{1,2}:\d{2})(am|pm)?(?:\s+\(([^)]+)\))?/i
  )
  if (!match) return { startAt: null, endAt: null }

  const [, day, month, yearShort, startTime, startMeridiem, endTime, endMeridiem] = match
  if (!day || !month || !yearShort || !startTime || !endTime) {
    return { startAt: null, endAt: null }
  }
  const year = `20${yearShort}`
  const normalizedStart = to24Hour(startTime, startMeridiem)
  const normalizedEnd = to24Hour(endTime, endMeridiem ?? startMeridiem)
  if (!normalizedStart || !normalizedEnd) return { startAt: null, endAt: null }

  const start = new Date(`${year}-${month}-${day}T${normalizedStart}:00+01:00`)
  const end = new Date(`${year}-${month}-${day}T${normalizedEnd}:00+01:00`)

  return {
    startAt: Number.isNaN(start.getTime()) ? null : start.toISOString(),
    endAt: Number.isNaN(end.getTime()) ? null : end.toISOString(),
  }
}

function buildParsedSnapshot(detail: Hub8Event): Record<string, unknown> {
  const { startAt, endAt } = parseHub8Date(detail.dateText)

  return {
    title: detail.title,
    description: detail.description,
    source_url: HUB8_EVENTS_URL,
    start_at: startAt,
    end_at: endAt,
    timezone: 'Europe/London',
    venue_name: 'Hub8 MX / Hub8 GC',
    venue_city: 'Cheltenham',
    venue_postcode: null,
    organizer_name: 'Hub8',
    ticket_url: detail.ticketUrl,
    is_online: false,
    is_free: true,
    tags: ['meetup', 'founder', 'networking', 'cyber'],
  }
}

export class Hub8ScraperAdapter extends BaseAdapter {
  readonly sourceId: string
  readonly sourceName = 'Hub8 (scraper)'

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
        await page.goto(HUB8_EVENTS_URL, {
          waitUntil: 'networkidle',
          timeout: 30_000,
        })

        const event = await page.evaluate((): Hub8Event | null => {
          const upcoming = document.querySelector('.events__listing-upcoming')
          if (!upcoming) return null

          const text = upcoming.textContent?.replace(/\s+/g, ' ').trim() ?? ''
          const titleMatch = text.match(/\d{2}\.\d{2}\.\d{2}\s+\d{1,2}:\d{2}(?:am|pm)?\s+[–-]\s+\d{1,2}:\d{2}(?:am|pm)?(?:\s+\([^)]+\))?\s+(.+?)\s+More info/i)
          const description = upcoming.querySelector('.eventdescription')?.textContent?.replace(/\s+/g, ' ').trim() ?? null
          const ticketUrl =
            (Array.from(upcoming.querySelectorAll('a[href]')) as HTMLAnchorElement[])
              .find((anchor) => /sign up here/i.test(anchor.textContent ?? ''))
              ?.href ?? null

          const dateMatch = text.match(/\d{2}\.\d{2}\.\d{2}\s+\d{1,2}:\d{2}(?:am|pm)?\s+[–-]\s+\d{1,2}:\d{2}(?:am|pm)?(?:\s+\([^)]+\))?/i)

          return titleMatch?.[1]
            ? {
                title: titleMatch[1].trim(),
                dateText: dateMatch?.[0] ?? null,
                description,
                ticketUrl,
              }
            : null
        })

        if (!event?.title) {
          console.log('[hub8] 0 events via listing scrape')
          await context.close()
          return []
        }

        console.log('[hub8] 1 event via listing scrape')
        await context.close()

        return [
          {
            id: '',
            ...this.buildRawEvent(
              this.sourceId,
              urlToExternalId(event.title),
              HUB8_EVENTS_URL,
              { listing_event: event as unknown as Record<string, unknown> },
              buildParsedSnapshot(event)
            ),
          },
        ]
      } catch (err) {
        console.warn(
          '[hub8] scrape failed —',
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
