import { launchBrowser } from '@/src/lib/browser'
import { BaseAdapter } from './base'
import type { RawEvent } from '@/src/types'

const FUTURE_LEAP_UPCOMING_URL = 'https://futureleap.co.uk/events/upcoming-events/'
const FUTURE_LEAP_BASE_URL = 'https://futureleap.co.uk'

interface ListingEventLink {
  title: string
  url: string
}

interface DetailSnapshot {
  title: string | null
  ogDescription: string | null
  bodyText: string | null
  ticketUrl: string | null
  publishedTime: string | null
}

function urlToExternalId(url: string): string {
  const parts = url.replace(/\/$/, '').split('/').filter(Boolean)
  const slug = parts[parts.length - 1] ?? url.slice(-60)
  return `futureleap:${slug}`
}

function parseDateTime(
  raw: string | null,
  publishedTime: string | null
): { startAt: string | null; endAt: string | null } {
  if (!raw) return { startAt: null, endAt: null }

  const publishedYear =
    publishedTime && !Number.isNaN(new Date(publishedTime).getTime())
      ? new Date(publishedTime).getUTCFullYear()
      : new Date().getUTCFullYear()

  const longDateMatch = raw.match(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}\b/i
  )
  const ordinalDateMatch = raw.match(
    /\b(?:Mon(?:day)?|Tue(?:sday)?|Wed(?:nesday)?|Thu(?:rs(?:day)?)?|Fri(?:day)?|Sat(?:urday)?|Sun(?:day)?)?\s*(\d{1,2})(?:st|nd|rd|th)\s+(January|February|March|April|May|June|July|August|September|October|November|December)\b/i
  )
  const timeMatches = [...raw.matchAll(/\b\d{1,2}:\d{2}\s?(?:am|pm)\b/gi)].map((m) => m[0])

  const dateText = longDateMatch?.[0]
    ?? (ordinalDateMatch ? `${ordinalDateMatch[2]} ${ordinalDateMatch[1]}, ${publishedYear}` : null)
  if (!dateText) return { startAt: null, endAt: null }

  const startTime = timeMatches[0] ?? null
  const endTime = timeMatches[1] ?? null

  const toIso = (timeText: string | null) => {
    if (!timeText) return null
    const normalizedTime = timeText.replace(/\s*/g, '').replace(/(am|pm)$/i, ' $1').toUpperCase()
    const normalized = `${dateText} ${normalizedTime}`
    const parsed = new Date(`${normalized} GMT+0100`)
    if (Number.isNaN(parsed.getTime())) return null
    return parsed.toISOString()
  }

  return {
    startAt: toIso(startTime),
    endAt: toIso(endTime),
  }
}

function extractPostcode(text: string | null): string | null {
  if (!text) return null
  const match = text.match(/\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/i)
  return match ? match[0].toUpperCase() : null
}

function extractVenueName(text: string | null): string | null {
  if (!text) return null

  const knownVenues = [
    'Future Leap Clifton',
    'Future Leap',
    'Grounded Bedminster',
    'M Shed',
  ]

  for (const venue of knownVenues) {
    if (text.toLowerCase().includes(venue.toLowerCase())) return venue
  }

  return text.toLowerCase().includes('future leap') ? 'Future Leap' : null
}

function buildDescription(ogDescription: string | null, bodyText: string | null): string | null {
  if (ogDescription) return ogDescription.trim()
  if (!bodyText) return null
  const compact = bodyText.replace(/\s+/g, ' ').trim()
  return compact.length > 400 ? compact.slice(0, 400).trim() : compact
}

function buildParsedSnapshot(
  sourceUrl: string,
  detail: DetailSnapshot
): Record<string, unknown> {
  const combinedText = [detail.ogDescription, detail.bodyText].filter(Boolean).join(' ')
  const { startAt, endAt } = parseDateTime(combinedText, detail.publishedTime)
  const postcode = extractPostcode(combinedText)
  const venueName = extractVenueName(combinedText) ?? 'Future Leap'

  return {
    title: detail.title,
    description: buildDescription(detail.ogDescription, detail.bodyText),
    source_url: sourceUrl,
    start_at: startAt,
    end_at: endAt,
    timezone: 'Europe/London',
    venue_name: venueName,
    venue_city: 'Bristol',
    venue_postcode: postcode,
    organizer_name: 'Future Leap',
    ticket_url: detail.ticketUrl,
    is_online: false,
    is_free: null,
    tags: ['meetup', 'green-tech'],
  }
}

export class FutureLeapScraperAdapter extends BaseAdapter {
  readonly sourceId: string
  readonly sourceName = 'Future Leap (scraper)'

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
        await page.goto(FUTURE_LEAP_UPCOMING_URL, {
          waitUntil: 'networkidle',
          timeout: 30_000,
        })

        const listingLinks = await page.evaluate(
          ({ baseUrl }): ListingEventLink[] => {
            const anchors = Array.from(
              document.querySelectorAll('.pp-post-title a, .pp-posts .pp-post-title a')
            ) as HTMLAnchorElement[]

            const links = anchors
              .map((anchor) => ({
                title: anchor.textContent?.trim() ?? '',
                url: anchor.href,
              }))
              .filter((item) => item.title && item.url.startsWith(baseUrl))

            return Array.from(
              new Map(links.map((item) => [item.url, item])).values()
            )
          },
          { baseUrl: FUTURE_LEAP_BASE_URL }
        )

        for (const item of listingLinks) {
          const detailPage = await context.newPage()

          try {
            await detailPage.goto(item.url, {
              waitUntil: 'networkidle',
              timeout: 30_000,
            })

            const detail = await detailPage.evaluate((): DetailSnapshot => {
              const ogDescription =
                document
                  .querySelector('meta[property="og:description"]')
                  ?.getAttribute('content')
                  ?.trim() ?? null

              const title =
                document.querySelector('meta[property="og:title"]')?.getAttribute('content')?.split('|')[0]?.trim()
                ?? document.querySelector('h1')?.textContent?.trim()
                ?? null

              const bodyText = document.body?.textContent?.replace(/\s+/g, ' ').trim() ?? null

              const ticketCandidates = Array.from(document.querySelectorAll('a[href]')) as HTMLAnchorElement[]
              const ticketUrl =
                ticketCandidates.find((anchor) => {
                  const label = anchor.textContent?.toLowerCase() ?? ''
                  const href = anchor.href.toLowerCase()
                  return (
                    label.includes('ticket') ||
                    label.includes('book') ||
                    href.includes('eventbrite') ||
                    href.includes('ticket')
                  )
                })?.href ?? null

              const publishedTime =
                document
                  .querySelector('meta[property="article:published_time"]')
                  ?.getAttribute('content')
                  ?.trim() ?? null

              return { title, ogDescription, bodyText, ticketUrl, publishedTime }
            })

            const parsedSnapshot = buildParsedSnapshot(item.url, detail)
            allRawEvents.push({
              id: '',
              ...this.buildRawEvent(
                this.sourceId,
                urlToExternalId(item.url),
                item.url,
                {
                  listing_title: item.title,
                  listing_url: item.url,
                  og_description: detail.ogDescription,
                  ticket_url: detail.ticketUrl,
                },
                parsedSnapshot
              ),
            })
          } catch (err) {
            console.warn(
              `[future-leap] detail scrape failed for ${item.url} —`,
              err instanceof Error ? err.message : String(err)
            )
          } finally {
            await detailPage.close()
          }
        }

        console.log(`[future-leap] ${allRawEvents.length} events via listing/detail scrape`)
      } catch (err) {
        console.warn(
          '[future-leap] scrape failed —',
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
