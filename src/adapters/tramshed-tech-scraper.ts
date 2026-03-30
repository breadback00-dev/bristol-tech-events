import { launchBrowser } from '@/src/lib/browser'
import { BaseAdapter } from './base'
import type { RawEvent } from '@/src/types'

const TRAMSHED_EVENTS_URL = 'https://www.tramshedtech.co.uk/events/'

interface ListingLink {
  title: string
  url: string
}

interface JsonLdEvent {
  '@type'?: string
  name?: string
  url?: string
  description?: string
  startDate?: string
  endDate?: string
  location?: {
    '@type'?: string
    name?: string
    address?: {
      streetAddress?: string
      addressLocality?: string
      postalCode?: string
    }
  }
  organizer?: {
    '@type'?: string
    name?: string
  }
}

function urlToExternalId(url: string): string {
  const parts = url.replace(/\/$/, '').split('/').filter(Boolean)
  const slug = parts[parts.length - 1] ?? url.slice(-60)
  return `tramshed:${slug}`
}

function buildParsedSnapshot(sourceUrl: string, detail: JsonLdEvent): Record<string, unknown> {
  const address = detail.location?.address

  return {
    title: detail.name ?? null,
    description: detail.description ?? null,
    source_url: sourceUrl,
    start_at: detail.startDate ? new Date(detail.startDate).toISOString() : null,
    end_at: detail.endDate ? new Date(detail.endDate).toISOString() : null,
    timezone: 'Europe/London',
    venue_name: detail.location?.name ?? 'Tramshed Tech',
    venue_city: address?.addressLocality ?? 'Cardiff',
    venue_postcode: address?.postalCode ?? null,
    organizer_name: detail.organizer?.name ?? 'Tramshed Tech',
    ticket_url: sourceUrl,
    is_online: false,
    is_free: true,
    tags: ['meetup', 'founder', 'networking'],
  }
}

function isNearBristolTramshedEvent(detail: JsonLdEvent): boolean {
  const city = detail.location?.address?.addressLocality?.toLowerCase() ?? ''
  const postcode = detail.location?.address?.postalCode?.toUpperCase() ?? ''
  return city === 'cardiff' || city === 'newport' || postcode.startsWith('CF') || postcode.startsWith('NP')
}

export class TramshedTechScraperAdapter extends BaseAdapter {
  readonly sourceId: string
  readonly sourceName = 'Tramshed Tech (scraper)'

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
        await page.goto(TRAMSHED_EVENTS_URL, {
          waitUntil: 'networkidle',
          timeout: 30_000,
        })

        const listingLinks = await page.evaluate((): ListingLink[] => {
          const anchors = Array.from(document.querySelectorAll('a[href*="/events/"]')) as HTMLAnchorElement[]
          const links = anchors
            .map((anchor) => ({
              title: anchor.textContent?.replace(/\s+/g, ' ').trim() ?? '',
              url: anchor.href,
            }))
            .filter(
              (item) =>
                item.title &&
                item.url.startsWith('https://www.tramshedtech.co.uk/events/') &&
                item.url !== 'https://www.tramshedtech.co.uk/events/' &&
                !item.url.includes('/cy/events/')
            )

          return Array.from(new Map(links.map((item) => [item.url, item])).values())
        })

        for (const item of listingLinks) {
          const detailPage = await context.newPage()

          try {
            await detailPage.goto(item.url, {
              waitUntil: 'networkidle',
              timeout: 30_000,
            })

            const detail = await detailPage.evaluate(
              ({ fallbackTitle }): JsonLdEvent | null => {
              const scripts = Array.from(
                document.querySelectorAll('script[type="application/ld+json"]')
              )

              for (const script of scripts) {
                try {
                  const parsed = JSON.parse(script.textContent ?? '') as unknown
                  const findEvent = (input: unknown): JsonLdEvent | null => {
                    if (!input || typeof input !== 'object') return null
                    if ((input as JsonLdEvent)['@type'] === 'Event') return input as JsonLdEvent
                    if (Array.isArray(input)) {
                      for (const item of input) {
                        const nested = findEvent(item)
                        if (nested) return nested
                      }
                    }
                    const graph = (input as { ['@graph']?: unknown })['@graph']
                    if (Array.isArray(graph)) {
                      for (const item of graph) {
                        const nested = findEvent(item)
                        if (nested) return nested
                      }
                    }
                    return null
                  }

                  const event = findEvent(parsed)
                  if (event) {
                    return event
                  }
                } catch {
                  const raw = script.textContent ?? ''
                  const startDate = raw.match(/"startDate"\s*:\s*"([^"]+)"/)?.[1] ?? undefined
                  const endDate = raw.match(/"endDate"\s*:\s*"([^"]+)"/)?.[1] ?? undefined
                  const description = raw.match(/"description"\s*:\s*"([\s\S]*?)",\s*"location"/)?.[1]
                    ?.replace(/&lt;[^&]+&gt;/g, ' ')
                    ?.replace(/\s+/g, ' ')
                    ?.trim()
                  const addressLocality = raw.match(/"addressLocality"\s*:\s*"([^"]+)"/)?.[1]
                  const postalCode = raw.match(/"postalCode"\s*:\s*"([^"]+)"/)?.[1]
                  const organizerName = raw.match(/"organizer"\s*:\s*\{[\s\S]*?"name"\s*:\s*"([^"]+)"/)?.[1]

                  if (startDate) {
                    return {
                      '@type': 'Event',
                      name:
                        document.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()
                        ?? fallbackTitle,
                      startDate,
                      ...(description ? { description } : {}),
                      ...(endDate ? { endDate } : {}),
                      url: window.location.href,
                      location: {
                        '@type': 'Place',
                        name: 'Tramshed Tech',
                        address: {
                          addressLocality: addressLocality ?? 'Cardiff',
                          ...(postalCode ? { postalCode } : {}),
                        },
                      },
                      organizer: {
                        '@type': 'Organization',
                        name: organizerName ?? 'Tramshed Tech',
                      },
                    }
                  }
                }
              }

              const dateText =
                document.querySelector('.event-calendar p, .event-details p')?.textContent?.replace(/\s+/g, ' ').trim()
                ?? null
              const locationText =
                document.querySelector('.event-location p, .event-location')?.textContent?.replace(/\s+/g, ' ').trim()
                ?? null
              const postcodeMatch = locationText?.match(/\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/i)
              const fallbackDescription =
                document
                  .querySelector('meta[property="og:description"]')
                  ?.getAttribute('content')
                  ?.replace(/\s+/g, ' ')
                  .trim()

              return {
                '@type': 'Event',
                name:
                  document.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()
                  ?? fallbackTitle,
                ...(fallbackDescription ? { description: fallbackDescription } : {}),
                ...(dateText ? { startDate: dateText } : {}),
                url: window.location.href,
                location: {
                  '@type': 'Place',
                  name: locationText ?? 'Tramshed Tech',
                  address: {
                    addressLocality: locationText?.toLowerCase().includes('cardiff') ? 'Cardiff' : 'Cardiff',
                    ...(postcodeMatch?.[0] ? { postalCode: postcodeMatch[0].toUpperCase() } : {}),
                  },
                },
                organizer: {
                  '@type': 'Organization',
                  name: 'Tramshed Tech',
                },
              }
            },
            { fallbackTitle: item.title }
            )

            if (!detail?.name || !detail.startDate || !isNearBristolTramshedEvent(detail)) continue

            allRawEvents.push({
              id: '',
              ...this.buildRawEvent(
                this.sourceId,
                urlToExternalId(item.url),
                item.url,
                {
                  listing_title: item.title,
                  json_ld: detail as unknown as Record<string, unknown>,
                },
                buildParsedSnapshot(item.url, detail)
              ),
            })
          } catch (err) {
            console.warn(
              `[tramshed] detail scrape failed for ${item.url} —`,
              err instanceof Error ? err.message : String(err)
            )
          } finally {
            await detailPage.close()
          }
        }

        console.log(`[tramshed] ${allRawEvents.length} events via listing/detail scrape`)
      } catch (err) {
        console.warn(
          '[tramshed] scrape failed —',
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
