import { launchBrowser } from '@/src/lib/browser'
import { BaseAdapter } from './base'
import { inferTags, normaliseSourceTags } from '@/src/services/normalization/tag-inferrer'
import type { RawEvent } from '@/src/types'

const UWE_BDAS_URL = 'https://www.uwe.ac.uk/events/bristol-distinguished-address-series'
const UWE_BASE_URL = 'https://www.uwe.ac.uk'

interface ListingLink {
  title: string
  url: string
}

interface JsonLdEvent {
  '@type'?: string
  name?: string
  description?: string
  startDate?: string
  endDate?: string
  location?: Array<{ '@type'?: string; name?: string }>
}

interface DetailSnapshot {
  event: JsonLdEvent | null
  pageTitle: string | null
  ticketUrl: string | null
  locationText: string | null
  relatedLabels: string[]
  descriptionText: string | null
  isFree: boolean | null
}

function urlToExternalId(url: string): string {
  const parts = url.replace(/\/$/, '').split('/').filter(Boolean)
  const slug = parts[parts.length - 1] ?? url.slice(-60)
  return `uwe:${slug}`
}

function extractPostcode(text: string | null): string | null {
  if (!text) return null
  const match = text.match(/\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/i)
  return match ? match[0].toUpperCase() : null
}

function inferVenueCity(text: string | null): string | null {
  if (!text) return null
  return text.toLowerCase().includes('bristol') ? 'Bristol' : null
}

function buildParsedSnapshot(sourceUrl: string, detail: DetailSnapshot): Record<string, unknown> {
  const event = detail.event
  const title =
    detail.pageTitle
    ?? (event?.name && !event.name.startsWith('bdas-') ? event.name : null)
    ?? event?.name
    ?? null
  const locationName = event?.location?.find((item) => item['@type'] === 'Place')?.name ?? null
  const description =
    detail.descriptionText && detail.descriptionText !== 'Description'
      ? detail.descriptionText
      : (event?.description && event.description !== 'Description' ? event.description : null)
  const relatedTags = normaliseSourceTags(detail.relatedLabels.map((label) => label.toLowerCase()))
  const inferredTags = inferTags(title ?? '', description ?? '')
  const semanticTags = detail.relatedLabels.some((label) => /sustainability/i.test(label))
    ? ['green-tech' as const]
    : []
  const tags = Array.from(new Set([...relatedTags, ...semanticTags, ...inferredTags, 'talks']))

  return {
    title,
    description,
    source_url: sourceUrl,
    start_at: event?.startDate ?? null,
    end_at: event?.endDate ?? null,
    timezone: 'Europe/London',
    venue_name: locationName,
    venue_city: inferVenueCity(detail.locationText) ?? 'Bristol',
    venue_postcode: extractPostcode(detail.locationText),
    organizer_name: 'UWE Bristol',
    ticket_url: detail.ticketUrl,
    is_online: detail.locationText?.toLowerCase().includes('online:') ?? false,
    is_free: detail.isFree,
    tags,
  }
}

function isRelevantEvent(title: string, description: string, labels: string[]): boolean {
  const text = `${title} ${description} ${labels.join(' ')}`
  return /\b(innovation|technology|digital|engineering|science|sustainability|circular|climate|startup|enterprise|future|robotics|ai|creative|economy)\b/i.test(
    text
  )
}

export class UweEventsScraperAdapter extends BaseAdapter {
  readonly sourceId: string
  readonly sourceName = 'UWE Events (scraper)'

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
        await page.goto(UWE_BDAS_URL, {
          waitUntil: 'networkidle',
          timeout: 30_000,
        })

        const listingLinks = await page.evaluate(
          ({ baseUrl }): ListingLink[] => {
            const anchors = Array.from(
              document.querySelectorAll('main a[href^="/events/bdas-"]')
            ) as HTMLAnchorElement[]

            const links = anchors
              .map((anchor) => ({
                title: anchor.textContent?.trim() ?? '',
                url: new URL(anchor.getAttribute('href') ?? '', baseUrl).toString(),
              }))
              .filter((item) => item.title.length > 0)

            return Array.from(new Map(links.map((item) => [item.url, item])).values())
          },
          { baseUrl: UWE_BASE_URL }
        )

        for (const item of listingLinks) {
          const detailPage = await context.newPage()

          try {
            await detailPage.goto(item.url, {
              waitUntil: 'networkidle',
              timeout: 30_000,
            })

            const detail = await detailPage.evaluate((): DetailSnapshot => {
              const scripts = Array.from(
                document.querySelectorAll('script[type="application/ld+json"]')
              )
              let event: JsonLdEvent | null = null

              for (const script of scripts) {
                try {
                  const parsed = JSON.parse(script.textContent ?? '') as Record<string, unknown>
                  if (parsed['@type'] === 'Event') {
                    event = parsed as JsonLdEvent
                    break
                  }
                } catch {
                  // ignore malformed JSON-LD
                }
              }

              const ticketUrl =
                (document.querySelector('.c-cta-bar__btn') as HTMLAnchorElement | null)?.href ?? null

              const pageTitle =
                document.querySelector('meta[property="og:title"]')?.getAttribute('content')?.split('|')[0]?.trim()
                ?? document.querySelector('h1')?.textContent?.trim()
                ?? null

              const locationText =
                document
                  .querySelector('.c-event-location-content__address')
                  ?.textContent?.replace(/\s+/g, ' ')
                  .trim() ?? null

              const relatedLabels = Array.from(
                document.querySelectorAll('.c-relatedevents-bar__label')
              )
                .map((node) => node.textContent?.trim() ?? '')
                .filter(Boolean)

              const descriptionText =
                Array.from(document.querySelectorAll('.c-copy-section'))
                  .find((section) =>
                    section.querySelector('.c-copy-section__title')?.textContent?.trim() === 'Description'
                  )
                  ?.querySelector('.c-copy-section__text')
                  ?.textContent?.replace(/\s+/g, ' ')
                  .trim() ?? null

              const isFree = /cost:\s*free/i.test(document.body?.textContent ?? '')

              return { event, pageTitle, ticketUrl, locationText, relatedLabels, descriptionText, isFree }
            })

            const title =
              detail.pageTitle
              ?? (detail.event?.name && !detail.event.name.startsWith('bdas-') ? detail.event.name : item.title)
            const description =
              detail.descriptionText && detail.descriptionText !== 'Description'
                ? detail.descriptionText
                : (detail.event?.description && detail.event.description !== 'Description'
                    ? detail.event.description
                    : '')

            if (!detail.event || !isRelevantEvent(title, description, detail.relatedLabels)) {
              continue
            }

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
                  related_labels: detail.relatedLabels,
                  ticket_url: detail.ticketUrl,
                },
                parsedSnapshot
              ),
            })
          } catch (err) {
            console.warn(
              `[uwe-events] detail scrape failed for ${item.url} —`,
              err instanceof Error ? err.message : String(err)
            )
          } finally {
            await detailPage.close()
          }
        }

        console.log(`[uwe-events] ${allRawEvents.length} events via BDAS listing/detail scrape`)
      } catch (err) {
        console.warn(
          '[uwe-events] scrape failed —',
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
