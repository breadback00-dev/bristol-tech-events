import { launchBrowser } from '@/src/lib/browser'
import { BaseAdapter } from './base'
import type { RawEvent } from '@/src/types'

const WATERSHED_WHATSON_URL = 'https://www.watershed.co.uk/whatson'
const WATERSHED_BASE_URL = 'https://www.watershed.co.uk'
const BRISTOL_POSTCODE = 'BS1 5TX'

interface ListingLink {
  title: string
  url: string
}

interface DetailSnapshot {
  title: string | null
  description: string | null
  dateText: string | null
  venueName: string | null
  categories: string[]
  ticketUrl: string | null
  isFree: boolean | null
  bodyText: string | null
}

function urlToExternalId(url: string): string {
  const match = url.match(/\/whatson\/(\d+)\//)
  if (match?.[1]) return `watershed:${match[1]}`

  const parts = url.replace(/\/$/, '').split('/').filter(Boolean)
  const slug = parts[parts.length - 1] ?? url.slice(-60)
  return `watershed:${slug}`
}

function toIsoWithYear(dateText: string): { startAt: string | null; endAt: string | null } {
  const match = dateText.match(
    /\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}:\d{2})(?:-(\d{1,2}:\d{2}))?/i
  )
  if (!match) return { startAt: null, endAt: null }

  const day = match[1]
  const month = match[2]
  const startTime = match[3]
  const endTime = match[4] ?? null
  if (!day || !month || !startTime) return { startAt: null, endAt: null }
  const now = new Date()
  let year = now.getUTCFullYear()

  const parseLocal = (time: string) => {
    const parsed = new Date(`${month} ${day}, ${year} ${time}:00 GMT`)
    return Number.isNaN(parsed.getTime()) ? null : parsed
  }

  let start = parseLocal(startTime)
  if (!start) return { startAt: null, endAt: null }

  // If a scraped page is already pointing to the following year near year-end, roll forward.
  if (start.getTime() < now.getTime() - 1000 * 60 * 60 * 24 * 120) {
    year += 1
    start = parseLocal(startTime)
  }

  const end = endTime ? parseLocal(endTime) : null

  return {
    startAt: start?.toISOString() ?? null,
    endAt: end?.toISOString() ?? null,
  }
}

function isLikelyTechEvent(detail: DetailSnapshot): boolean {
  const haystack = [
    detail.title,
    detail.description,
    detail.venueName,
    detail.categories.join(' '),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  if (detail.categories.some((category) => category.toLowerCase() === 'creative technology')) {
    return true
  }

  if (/\b(classified|director|cast|subtitled screening|film until|\d+\s+mins)\b/i.test(haystack)) {
    return false
  }

  return /\b(creative technology|assistive music technology|music tech|immersive|xr|vr|ar|robotics|maker|makers|hack(day|athon)?|interactive|technologists|engineers|accessible instruments|ai|data|coding)\b/i.test(
    haystack
  )
}

function inferTags(detail: DetailSnapshot): string[] {
  const tags = new Set<string>(['meetup', 'creative-tech'])
  const haystack = [
    detail.title,
    detail.description,
    detail.categories.join(' '),
    detail.bodyText,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  if (detail.isFree) tags.add('free')
  if (/\bworkshop\b/i.test(haystack)) tags.add('workshop')
  if (/\b(talk|q&a|speaker)\b/i.test(haystack)) tags.add('talks')
  if (/\bnetwork(ing)?|meet up|meetup\b/i.test(haystack)) tags.add('networking')
  if (/\bai\b/i.test(haystack)) tags.add('ai')
  if (/\brobotics|engineering|assistive music technology\b/i.test(haystack)) tags.add('deep-tech')

  return Array.from(tags)
}

function buildParsedSnapshot(sourceUrl: string, detail: DetailSnapshot): Record<string, unknown> {
  const { startAt, endAt } = toIsoWithYear(detail.dateText ?? '')

  return {
    title: detail.title,
    description: detail.description ?? detail.bodyText,
    source_url: sourceUrl,
    start_at: startAt,
    end_at: endAt,
    timezone: 'Europe/London',
    venue_name: detail.venueName ?? 'Watershed',
    venue_city: 'Bristol',
    venue_postcode: BRISTOL_POSTCODE,
    organizer_name: detail.venueName?.toLowerCase().includes('pervasive') === true
      ? 'Pervasive Media Studio'
      : 'Watershed',
    ticket_url: detail.ticketUrl,
    is_online: false,
    is_free: detail.isFree,
    tags: inferTags(detail),
  }
}

export class WatershedScraperAdapter extends BaseAdapter {
  readonly sourceId: string
  readonly sourceName = 'Watershed / Pervasive Media Studio (scraper)'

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
        await page.goto(WATERSHED_WHATSON_URL, {
          waitUntil: 'networkidle',
          timeout: 30_000,
        })

        const listingLinks = await page.evaluate(
          ({ baseUrl }): ListingLink[] => {
            const anchors = Array.from(
              document.querySelectorAll('a[href*="/whatson/"]')
            ) as HTMLAnchorElement[]

            const links = anchors
              .map((anchor) => ({
                title: anchor.textContent?.trim() ?? '',
                url: anchor.href,
              }))
              .filter(
                (item) =>
                  item.title &&
                  item.url.startsWith(baseUrl) &&
                  /\/whatson\/\d+\//.test(item.url) &&
                  !item.url.includes('#') &&
                  !item.url.includes('/season/')
              )

            return Array.from(new Map(links.map((item) => [item.url, item])).values())
          },
          { baseUrl: WATERSHED_BASE_URL }
        )

        for (const item of listingLinks) {
          const detailPage = await context.newPage()

          try {
            await detailPage.goto(item.url, {
              waitUntil: 'networkidle',
              timeout: 30_000,
            })

            const detail = await detailPage.evaluate((): DetailSnapshot => {
              const title =
                document.querySelector('h1')?.textContent?.trim()
                ?? document
                  .querySelector('meta[property="og:title"]')
                  ?.getAttribute('content')
                  ?.split('|')[0]
                  ?.trim()
                ?? null

              const description =
                document.querySelector('meta[property="og:description"]')?.getAttribute('content')?.trim()
                ?? null

              const dateText =
                Array.from(document.querySelectorAll('main *, article *'))
                  .map((node) => node.textContent?.replace(/\s+/g, ' ').trim() ?? '')
                  .find((text) =>
                    /(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+\d{1,2}\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}:\d{2}/i.test(
                      text
                    )
                  )
                ?? null

              const venueName =
                Array.from(document.querySelectorAll('main *, article *'))
                  .map((node) => node.textContent?.replace(/\s+/g, ' ').trim() ?? '')
                  .find((text) => /^(Pervasive Media Studio|Watershed)$/i.test(text))
                ?? null

              const categories = Array.from(document.querySelectorAll('a[href]'))
                .map((anchor) => anchor.textContent?.replace(/\s+/g, ' ').trim() ?? '')
                .filter((text) =>
                  ['Creative Technology', 'Meet up', 'Networking', 'Talk', 'Workshop', 'Drop-in activity'].includes(text)
                )

              const ticketUrl =
                (Array.from(document.querySelectorAll('a[href]')) as HTMLAnchorElement[])
                  .find((anchor) => {
                    const label = anchor.textContent?.toLowerCase() ?? ''
                    return label.includes('book ticket') || label.includes('book tickets')
                  })
                  ?.href ?? null

              const articleText =
                document.querySelector('article')?.textContent?.replace(/\s+/g, ' ').trim()
                ?? document.querySelector('main')?.textContent?.replace(/\s+/g, ' ').trim()
                ?? null
              const lowered = articleText?.toLowerCase() ?? ''
              const isFree = lowered.includes('this is a free event') || lowered.includes('tickets are free')
                ? true
                : null

              return { title, description, dateText, venueName, categories, ticketUrl, isFree, bodyText: articleText }
            })

            if (!isLikelyTechEvent(detail)) continue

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
                  categories: detail.categories,
                  ticket_url: detail.ticketUrl,
                },
                parsedSnapshot
              ),
            })
          } catch (err) {
            console.warn(
              `[watershed] detail scrape failed for ${item.url} —`,
              err instanceof Error ? err.message : String(err)
            )
          } finally {
            await detailPage.close()
          }
        }

        console.log(`[watershed] ${allRawEvents.length} tech-relevant events via listing/detail scrape`)
      } catch (err) {
        console.warn(
          '[watershed] scrape failed —',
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
