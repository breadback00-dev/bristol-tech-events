import { launchBrowser } from '@/src/lib/browser'
import { BaseAdapter } from './base'
import type { RawEvent } from '@/src/types'

// techSPARK Bristol tech events calendar
// robots.txt allows scraping (re-verify before deploy)
const TECHSPARK_CALENDAR_URL = 'https://techspark.co/calendar/'

// schema.org Event shape returned from JSON-LD extraction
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
    tags: ['meetup'],
  }
}

export class TechSparkScraperAdapter extends BaseAdapter {
  readonly sourceId: string
  readonly sourceName = 'techSPARK (scraper)'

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
        await page.goto(TECHSPARK_CALENDAR_URL, {
          waitUntil: 'networkidle',
          timeout: 30_000,
        })

        // Strategy 1: schema.org Event JSON-LD — most reliable when present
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
            const sourceUrl = event.url ?? TECHSPARK_CALENDAR_URL
            const externalId = event.url ? urlToExternalId(event.url, 'techspark') : null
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
          console.log(`[techspark] ${allRawEvents.length} events via JSON-LD`)
        } else {
          // Strategy 2: DOM scraping
          // NOTE: Verify selectors against live techspark.co/calendar/ before deploying;
          // techSPARK uses WordPress — these selectors target common event plugins.
          const domEvents = await page.evaluate((): DomEvent[] => {
            const results: DomEvent[] = []
            const cards = document.querySelectorAll(
              [
                'article.tribe-event',
                '.event-card',
                '.tribe_events_cat',
                '[class*="event-item"]',
              ].join(', ')
            )
            for (const card of Array.from(cards)) {
              const linkEl = card.querySelector(
                'h2 a, h3 a, h4 a, .tribe-event-title a, .event-title a'
              ) as HTMLAnchorElement | null
              const dateEl = card.querySelector(
                'time[datetime], .tribe-event-date-start, .event-date'
              )
              const venueEl = card.querySelector('.tribe-venue, .event-venue, .venue')
              results.push({
                title: linkEl?.textContent?.trim() ?? null,
                href: linkEl?.href ?? null,
                datetime:
                  dateEl?.getAttribute('datetime') ?? dateEl?.textContent?.trim() ?? null,
                venue: venueEl?.textContent?.trim() ?? null,
              })
            }
            return results.filter((r) => r.title !== null && r.href !== null)
          })

          for (const item of domEvents) {
            const sourceUrl = item.href ?? TECHSPARK_CALENDAR_URL
            const externalId = item.href ? urlToExternalId(item.href, 'techspark') : null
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
          console.log(`[techspark] ${allRawEvents.length} events via DOM`)
        }
      } catch (err) {
        console.warn(
          '[techspark] scrape failed —',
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
