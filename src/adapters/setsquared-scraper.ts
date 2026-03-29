import { launchBrowser } from '@/src/lib/browser'
import { BaseAdapter } from './base'
import type { RawEvent } from '@/src/types'

// SETsquared Bristol — University-linked startup accelerator and events
// robots.txt allows scraping (re-verify before deploy)
const SETSQUARED_EVENTS_URL = 'https://www.setsquared.co.uk/events/'

interface JsonLdEvent {
  '@type'?: string
  name?: string
  description?: string
  startDate?: string
  endDate?: string
  url?: string
  eventStatus?: string
  location?: {
    '@type'?: string
    name?: string
    address?: {
      streetAddress?: string
      addressLocality?: string
      postalCode?: string
    }
  }
}

interface DomEvent {
  title: string | null
  href: string | null
  datetime: string | null
  venue: string | null
}

function urlToExternalId(url: string, prefix: string): string {
  const parts = url.replace(/\/$/, '').split('/').filter(Boolean)
  const slug = parts[parts.length - 1] ?? url.slice(-60)
  return `${prefix}:${slug}`
}

function buildParsedSnapshot(
  title: string | null,
  description: string | null,
  startAt: string | null,
  endAt: string | null,
  venueName: string | null,
  venueCity: string | null,
  venuePostcode: string | null,
  sourceUrl: string
): Record<string, unknown> {
  return {
    title,
    description,
    source_url: sourceUrl,
    start_at: startAt,
    end_at: endAt,
    timezone: 'Europe/London',
    is_online: false,
    venue_name: venueName,
    venue_city: venueCity ?? 'Bristol',
    venue_postcode: venuePostcode,
    is_free: null,
    tags: ['startup', 'meetup'],
  }
}

export class SETsquaredScraperAdapter extends BaseAdapter {
  readonly sourceId: string
  readonly sourceName = 'SETsquared (scraper)'

  constructor(sourceId: string) {
    super()
    this.sourceId = sourceId
  }

  async fetchEvents(): Promise<RawEvent[]> {
    const browser = await launchBrowser()
    const allRawEvents: RawEvent[] = []

    try {
      const context = await browser.newContext({
        userAgent:
          'Mozilla/5.0 (compatible; BristolTechEvents/1.0; +https://bristoltechevents.co.uk)',
      })
      const page = await context.newPage()

      try {
        await page.goto(SETSQUARED_EVENTS_URL, {
          waitUntil: 'networkidle',
          timeout: 30_000,
        })

        // Strategy 1: schema.org Event JSON-LD
        const jsonLdEvents = await page.evaluate((): JsonLdEvent[] => {
          const events: JsonLdEvent[] = []
          const scripts = document.querySelectorAll('script[type="application/ld+json"]')
          for (const script of Array.from(scripts)) {
            try {
              const parsed = JSON.parse(script.textContent ?? '') as unknown
              const items: unknown[] = Array.isArray(parsed)
                ? parsed
                : (parsed as Record<string, unknown>)['@graph']
                  ? ((parsed as Record<string, unknown>)['@graph'] as unknown[])
                  : [parsed]
              for (const item of items) {
                if ((item as JsonLdEvent)['@type'] === 'Event') {
                  events.push(item as JsonLdEvent)
                }
              }
            } catch {
              // ignore malformed JSON-LD blocks
            }
          }
          return events
        })

        if (jsonLdEvents.length > 0) {
          for (const event of jsonLdEvents) {
            if (!event.name) continue
            const sourceUrl = event.url ?? SETSQUARED_EVENTS_URL
            const externalId = event.url ? urlToExternalId(event.url, 'setsquared') : null
            const loc = event.location
            const addr = loc?.address
            const parsedSnapshot = buildParsedSnapshot(
              event.name,
              event.description ?? null,
              event.startDate ?? null,
              event.endDate ?? null,
              loc?.name ?? null,
              addr?.addressLocality ?? 'Bristol',
              addr?.postalCode ?? null,
              sourceUrl
            )
            allRawEvents.push({
              id: '',
              ...this.buildRawEvent(
                this.sourceId,
                externalId,
                sourceUrl,
                event as unknown as Record<string, unknown>,
                parsedSnapshot
              ),
            })
          }
          console.log(`[setsquared] ${allRawEvents.length} events via JSON-LD`)
        } else {
          // Strategy 2: DOM scraping
          // NOTE: Verify selectors against live setsquared.co.uk/events/ before deploying;
          // SETsquared uses WordPress — selectors target common WP page builders.
          const domEvents = await page.evaluate((): DomEvent[] => {
            const results: DomEvent[] = []
            const cards = document.querySelectorAll(
              [
                '.event-card',
                '.events-post',
                'article.post-type-event',
                '[class*="event_listing"]',
                '.elementor-post',
              ].join(', ')
            )
            for (const card of Array.from(cards)) {
              const linkEl = card.querySelector(
                'a[href*="/event"], h2 a, h3 a, h4 a, .event-title a'
              ) as HTMLAnchorElement | null
              const titleEl = card.querySelector('h2, h3, h4, .event-title, .entry-title')
              const dateEl = card.querySelector(
                'time[datetime], .event-date, .tribe-event-date-start, [class*="date"]'
              )
              const venueEl = card.querySelector(
                '.event-venue, .tribe-venue, .venue, [class*="location"]'
              )
              results.push({
                title: titleEl?.textContent?.trim() ?? linkEl?.textContent?.trim() ?? null,
                href: linkEl?.href ?? null,
                datetime:
                  dateEl?.getAttribute('datetime') ?? dateEl?.textContent?.trim() ?? null,
                venue: venueEl?.textContent?.trim() ?? null,
              })
            }
            return results.filter((r) => r.title !== null && r.href !== null)
          })

          for (const item of domEvents) {
            const sourceUrl = item.href ?? SETSQUARED_EVENTS_URL
            const externalId = item.href ? urlToExternalId(item.href, 'setsquared') : null
            const parsedSnapshot = buildParsedSnapshot(
              item.title,
              null,
              item.datetime,
              null,
              item.venue,
              'Bristol',
              null,
              sourceUrl
            )
            allRawEvents.push({
              id: '',
              ...this.buildRawEvent(
                this.sourceId,
                externalId,
                sourceUrl,
                item as unknown as Record<string, unknown>,
                parsedSnapshot
              ),
            })
          }
          console.log(`[setsquared] ${allRawEvents.length} events via DOM`)
        }
      } catch (err) {
        console.warn(
          '[setsquared] scrape failed —',
          err instanceof Error ? err.message : String(err)
        )
      }

      await context.close()
    } finally {
      await browser.close()
    }

    return allRawEvents
  }
}
