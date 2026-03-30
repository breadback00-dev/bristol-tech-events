import { launchBrowser } from '@/src/lib/browser'
import { BaseAdapter } from './base'
import type { RawEvent } from '@/src/types'

const CYNAM_EVENTS_URL = 'https://cynam.org/events/'

interface ListingEvent {
  title: string
  url: string
  dateText: string | null
}

interface DetailSnapshot {
  title: string | null
  description: string | null
  dateBlock: string | null
  ticketUrl: string | null
}

function urlToExternalId(url: string): string {
  const parts = url.replace(/\/$/, '').split('/').filter(Boolean)
  const slug = parts[parts.length - 1] ?? url.slice(-60)
  return `cynam:${slug}`
}

function extractPostcode(text: string): string | null {
  const match = text.match(/\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/i)
  return match ? match[0].toUpperCase() : null
}

function parseCyNamDateBlock(text: string | null): { startAt: string | null; endAt: string | null } {
  if (!text) return { startAt: null, endAt: null }

  const match = text.match(
    /\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\s+(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+),?\s+(\d{4})\s+(\d{1,2}:\d{2})(?:pm|am)\s+onwards/i
  )

  if (!match) return { startAt: null, endAt: null }

  const [, day, month, year, time] = match
  const ampm = text.match(/(\d{1,2}:\d{2})(pm|am)/i)?.[2]?.toUpperCase() ?? 'PM'
  const normalized = `${month} ${day}, ${year} ${time} ${ampm}`
  const parsed = new Date(`${normalized} GMT+0100`)

  return Number.isNaN(parsed.getTime())
    ? { startAt: null, endAt: null }
    : { startAt: parsed.toISOString(), endAt: null }
}

function extractVenue(text: string | null): string | null {
  if (!text) return null
  const lines = text.split(/(?<=\d{4}\s+\d{1,2}:\d{2}(?:pm|am)\s+onwards)/i)
  const tail = lines[1] ?? text
  const venueMatch = tail.match(/([A-Za-z0-9'’&,\-\s]+Cheltenham\s+[A-Z]{2}\d{1,2}\s?\d[A-Z]{2})/i)
  if (venueMatch?.[1]) return venueMatch[1].trim()
  return null
}

function buildParsedSnapshot(sourceUrl: string, detail: DetailSnapshot): Record<string, unknown> {
  const dateBlock = detail.dateBlock ?? ''
  const { startAt, endAt } = parseCyNamDateBlock(dateBlock)
  const venueLine = extractVenue(dateBlock)
  const postcode = extractPostcode(dateBlock)

  return {
    title: detail.title,
    description: detail.description,
    source_url: sourceUrl,
    start_at: startAt,
    end_at: endAt,
    timezone: 'Europe/London',
    venue_name: venueLine ?? 'CyNam',
    venue_city: 'Cheltenham',
    venue_postcode: postcode,
    organizer_name: 'CyNam',
    ticket_url: detail.ticketUrl,
    is_online: false,
    is_free: null,
    tags: ['meetup', 'cyber', 'deep-tech', 'talks'],
  }
}

function hasParseableCyNamDate(detail: DetailSnapshot): boolean {
  return !!parseCyNamDateBlock(detail.dateBlock).startAt
}

export class CyNamScraperAdapter extends BaseAdapter {
  readonly sourceId: string
  readonly sourceName = 'CyNam (scraper)'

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
        await page.goto(CYNAM_EVENTS_URL, {
          waitUntil: 'networkidle',
          timeout: 30_000,
        })

        const listingEvents = await page.evaluate((): ListingEvent[] => {
          const cards = Array.from(document.querySelectorAll('.wp-block-cynam-query-events-card'))
          const items = cards.map((card) => {
            const titleAnchor = card.querySelector('h3 a, .wp-block-cynam-query-events-card__header-title a') as HTMLAnchorElement | null
            const dateText = card.querySelector('.wp-block-cynam-query-events-card__date')?.textContent?.replace(/\s+/g, ' ').trim() ?? null
            return {
              title: titleAnchor?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
              url: titleAnchor?.href ?? '',
              dateText,
            }
          })

          return items.filter((item) => item.title && item.url)
        })

        for (const item of listingEvents) {
          const detailPage = await context.newPage()

          try {
            await detailPage.goto(item.url, {
              waitUntil: 'networkidle',
              timeout: 30_000,
            })

            const detail = await detailPage.evaluate((): DetailSnapshot => {
              const title =
                document.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim() ?? null

              const description =
                document
                  .querySelector('meta[property="og:description"]')
                  ?.getAttribute('content')
                  ?.replace(/\s+/g, ' ')
                  .trim() ?? null

              const content =
                document
                  .querySelector('.entry-content, .wp-block-post-content')
                  ?.textContent?.replace(/\s+/g, ' ')
                  .trim() ?? null

              const ticketUrl =
                (Array.from(document.querySelectorAll('a[href]')) as HTMLAnchorElement[])
                  .find((anchor) => /register/i.test(anchor.textContent ?? ''))
                  ?.href ?? null

              return {
                title,
                description,
                dateBlock: content,
                ticketUrl,
              }
            })

            if (!hasParseableCyNamDate(detail)) {
              continue
            }

            allRawEvents.push({
              id: '',
              ...this.buildRawEvent(
                this.sourceId,
                urlToExternalId(item.url),
                item.url,
                {
                  listing_title: item.title,
                  listing_date: item.dateText,
                },
                buildParsedSnapshot(item.url, detail)
              ),
            })
          } catch (err) {
            console.warn(
              `[cynam] detail scrape failed for ${item.url} —`,
              err instanceof Error ? err.message : String(err)
            )
          } finally {
            await detailPage.close()
          }
        }

        console.log(`[cynam] ${allRawEvents.length} events via listing/detail scrape`)
      } catch (err) {
        console.warn(
          '[cynam] scrape failed —',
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
