import { launchBrowser } from '@/src/lib/browser'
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

function isTechRelevantEventbriteResult(result: EventbriteRawResult): boolean {
  const text = [
    result.name,
    result.summary,
    ...(result.tags ?? []).flatMap((tag) => [tag.display_name, tag.tag]),
  ]
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    .join(' ')
    .toLowerCase()

  const positiveSignals = [
    /\btech\b/,
    /\bai\b/,
    /artificial intelligence/,
    /machine learning/,
    /\bcyber\b/,
    /security/,
    /\bdata\b/,
    /\bdigital\b/,
    /software/,
    /\bdeveloper\b/,
    /\bengineering\b/,
    /\bengineers\b/,
    /\bproduct\b/,
    /\bstartup\b/,
    /\bfounder\b/,
    /\binnovation\b/,
    /\bworkshop\b/,
    /\bconference\b/,
    /\bsummit\b/,
    /\bhack/,
    /\bcomput/i,
    /\bfintech\b/,
    /\bgreen[- ]?tech\b/,
    /\bcreative tech\b/,
    /\bblockchain\b/,
    /\bweb3\b/,
    /\bethereum\b/,
    /\bsolidity\b/,
    /\bsmart contracts?\b/,
    /\bux\b/,
    /\bui\b/,
    /\bimmersive\b/,
    /\brobotics\b/,
    /\bdeep tech\b/,
  ]

  const negativeSignals = [
    /\bmusic\b/,
    /electronic.?dance.?music/,
    /health.?wellness/,
    /conscious.?dance/,
    /\bdance\b/,
    /\bdj\b/,
    /\bparty\b/,
    /\bclub\b/,
    /\bclub night\b/,
    /social gathering/,
    /\bmovement\b/,
    /\bmindful\b/,
    /\bhouse\b/,
    /\btech house\b/,
    /\btechhouse\b/,
    /progressive.?house/,
    /vocal.?house/,
    /latin.?music/,
    /\byoga\b/,
    /\bbreathwork\b/,
    /\bsound bath\b/,
    /\bmeditation\b/,
  ]

  if (negativeSignals.some((pattern) => pattern.test(text))) {
    return false
  }

  return positiveSignals.some((pattern) => pattern.test(text))
}

function buildSourceUrl(baseUrl: string, page: number): string {
  return page === 1 ? baseUrl : `${baseUrl}?page=${page}`
}

function extractExternalId(result: EventbriteRawResult, prefix: string): string | null {
  if (result.eid) return `${prefix}:${result.eid}`
  if (result.url) {
    const match = result.url.match(/tickets-(\d+)/)
    if (match?.[1]) return `${prefix}:${match[1]}`
  }
  return null
}

function buildParsedSnapshot(
  result: EventbriteRawResult,
  defaultTags: string[]
): Record<string, unknown> {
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
    tags: defaultTags,
  }
}

export class EventbriteScraperAdapter extends BaseAdapter {
  readonly sourceId: string
  readonly sourceName: string
  private readonly maxPages: number
  private readonly baseUrl: string
  private readonly externalIdPrefix: string
  private readonly defaultTags: string[]

  constructor(
    sourceId: string,
    options: {
      maxPages?: number
      baseUrl?: string
      sourceName?: string
      externalIdPrefix?: string
      defaultTags?: string[]
    } = {}
  ) {
    super()
    this.sourceId = sourceId
    this.maxPages = options.maxPages ?? DEFAULT_MAX_PAGES
    this.baseUrl = options.baseUrl ?? EVENTBRITE_BASE_URL
    this.sourceName = options.sourceName ?? 'Eventbrite (scraper)'
    this.externalIdPrefix = options.externalIdPrefix ?? 'eventbrite'
    this.defaultTags = options.defaultTags ?? ['meetup']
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

      for (let pageNum = 1; pageNum <= this.maxPages; pageNum++) {
        const url = buildSourceUrl(this.baseUrl, pageNum)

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
            if (!isTechRelevantEventbriteResult(result)) continue

            const externalId = extractExternalId(result, this.externalIdPrefix)
            const parsedSnapshot = buildParsedSnapshot(result, this.defaultTags)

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
