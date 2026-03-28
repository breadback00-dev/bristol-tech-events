import { chromium } from 'playwright'
import { BaseAdapter } from './base'
import type { RawEvent } from '@/src/types'

// Eventbrite Bristol tech events search URL
// robots.txt allows scraping of /d/ paths
const EVENTBRITE_BASE_URL =
  'https://www.eventbrite.co.uk/d/united-kingdom--bristol/tech--events/'

// Max pages to scrape per run (20 events per page)
// Configurable to keep ingestion runs fast and polite
const DEFAULT_MAX_PAGES = 3

interface EventbriteServerData {
  search_data?: {
    events?: {
      pagination?: {
        page_count?: number
        object_count?: number
      }
      results?: EventbriteRawResult[]
    }
  }
}

interface EventbriteRawResult {
  eid?: string
  name?: string
  url?: string
  summary?: string
  start_date?: string
  start_time?: string
  end_date?: string
  end_time?: string
  timezone?: string
  is_online_event?: boolean
  image?: { url?: string }
  primary_venue?: {
    name?: string
    address?: {
      address_1?: string
      city?: string
      postal_code?: string
      region?: string
    }
  }
  primary_organizer_id?: string
  tags?: Array<{ display_name?: string; prefix?: string; tag?: string }>
  is_free?: boolean
}

function buildSourceUrl(page: number): string {
  return page === 1 ? EVENTBRITE_BASE_URL : `${EVENTBRITE_BASE_URL}?page=${page}`
}

function extractExternalId(result: EventbriteRawResult): string | null {
  if (result.eid) return `eventbrite:${result.eid}`
  if (result.url) {
    const match = result.url.match(/tickets-(\d+)/)
    if (match?.[1]) return `eventbrite:${match[1]}`
  }
  return null
}

function buildParsedSnapshot(result: EventbriteRawResult): Record<string, unknown> {
  const venue = result.primary_venue
  const address = venue?.address

  let startAt: string | null = null
  if (result.start_date && result.start_time) {
    const raw = `${result.start_date}T${result.start_time}`
    const d = new Date(raw)
    startAt = isNaN(d.getTime()) ? null : d.toISOString()
  }

  let endAt: string | null = null
  if (result.end_date && result.end_time) {
    const raw = `${result.end_date}T${result.end_time}`
    const d = new Date(raw)
    endAt = isNaN(d.getTime()) ? null : d.toISOString()
  }

  return {
    title: result.name ?? null,
    description: result.summary ?? null,
    source_url: result.url ?? null,
    start_at: startAt,
    end_at: endAt,
    timezone: result.timezone ?? 'Europe/London',
    is_online: result.is_online_event ?? false,
    venue_name: venue?.name ?? null,
    venue_address: address?.address_1 ?? null,
    venue_city: address?.city ?? null,
    venue_postcode: address?.postal_code ?? null,
    is_free: result.is_free ?? null,
    image_url: result.image?.url ?? null,
    tags: ['meetup'],
  }
}

export class EventbriteScraperAdapter extends BaseAdapter {
  readonly sourceId: string
  readonly sourceName = 'Eventbrite (scraper)'
  private readonly maxPages: number

  constructor(sourceId: string, options: { maxPages?: number } = {}) {
    super()
    this.sourceId = sourceId
    this.maxPages = options.maxPages ?? DEFAULT_MAX_PAGES
  }

  async fetchEvents(): Promise<RawEvent[]> {
    const browser = await chromium.launch({ headless: true })
    const allRawEvents: RawEvent[] = []

    try {
      const context = await browser.newContext({
        userAgent:
          'Mozilla/5.0 (compatible; BristolTechEvents/1.0; +https://bristoltechevents.co.uk)',
      })
      const page = await context.newPage()

      for (let pageNum = 1; pageNum <= this.maxPages; pageNum++) {
        const url = buildSourceUrl(pageNum)

        try {
          await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 })

          // Extract the embedded JSON blob — most reliable data source
          const serverData = await page.evaluate<EventbriteServerData | null>(() => {
            const scripts = Array.from(document.querySelectorAll('script'))
            for (const script of scripts) {
              const text = script.textContent ?? ''
              const match = text.match(/window\.__SERVER_DATA__\s*=\s*(\{[\s\S]*?\});?\s*(?:window\.|$|\n)/)
              if (match?.[1]) {
                try {
                  return JSON.parse(match[1]) as Record<string, unknown>
                } catch {
                  return null
                }
              }
            }
            return null
          })

          const results = serverData?.search_data?.events?.results ?? []

          if (results.length === 0) {
            console.log(`[eventbrite] page ${pageNum}: no results, stopping pagination`)
            break
          }

          const totalPages = serverData?.search_data?.events?.pagination?.page_count ?? 1
          const effectiveMax = Math.min(this.maxPages, totalPages)

          for (const result of results) {
            if (!result.name || !result.url) continue

            const externalId = extractExternalId(result)
            const parsedSnapshot = buildParsedSnapshot(result)

            const rawEvent = this.buildRawEvent(
              this.sourceId,
              externalId,
              result.url,
              result as unknown as Record<string, unknown>,
              parsedSnapshot
            )

            allRawEvents.push({ id: '', ...rawEvent })
          }

          console.log(
            `[eventbrite] page ${pageNum}/${effectiveMax}: ${results.length} events fetched`
          )

          // Polite delay between pages
          if (pageNum < effectiveMax) {
            await page.waitForTimeout(1_500)
          }
        } catch (err) {
          console.warn(
            `[eventbrite] page ${pageNum}: failed —`,
            err instanceof Error ? err.message : err
          )
          break
        }
      }

      await context.close()
    } finally {
      await browser.close()
    }

    return allRawEvents
  }
}
