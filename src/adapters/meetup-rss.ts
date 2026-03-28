import { BaseAdapter } from './base'
import type { RawEvent } from '@/src/types'

// Verified active Bristol tech Meetup groups — March 2026
// To add a group: append to this array with slug and category tag
export const BRISTOL_MEETUP_GROUPS = [
  // General / Developer
  { slug: 'codehub-bristol', tags: ['meetup'] },
  // JavaScript / Frontend
  { slug: 'southwest-js', tags: ['meetup'] },
  { slug: 'php-sw', tags: ['meetup'] },
  // AI / ML / Data
  { slug: 'databristol', tags: ['meetup', 'ai'] },
  { slug: 'pydata-bristol', tags: ['meetup', 'ai'] },
  { slug: 'bristol-machine-learning', tags: ['meetup', 'ai'] },
  { slug: 'bristol-data-science-and-machine-learning-study-group', tags: ['meetup', 'ai'] },
  { slug: 'bristol-ai-brainwave', tags: ['meetup', 'ai'] },
  { slug: 'bristol-data-intelligence-network', tags: ['meetup', 'ai'] },
  { slug: 'mindstone-bristol-ai-meetup', tags: ['meetup', 'ai'] },
  // Design / UX
  { slug: 'swux-meetup-com', tags: ['meetup'] },
  // DevOps / Cloud
  { slug: 'aws-user-group-bristol', tags: ['meetup'] },
  // Data
  { slug: 'south-west-data', tags: ['meetup'] },
  // Product / Founder
  { slug: 'producttank-bristol', tags: ['meetup', 'founder'] },
  // Women in Tech
  { slug: 'Womens-Tech-Hub-Bristol', tags: ['meetup'] },
  // Green Tech
  { slug: 'greentech-south-west', tags: ['meetup', 'green-tech'] },
] as const

// The source ID for Meetup in the sources table
const MEETUP_SOURCE_ID = '00000000-0000-0000-0000-000000000001' // resolved at runtime

interface RssItem {
  title: string
  link: string
  description: string
  pubDate: string
  guid: string
  'geo:lat'?: string
  'geo:long'?: string
}

function parseRssXml(xml: string): RssItem[] {
  const items: RssItem[] = []
  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/g)

  for (const match of itemMatches) {
    const block = match[1] ?? ''
    const get = (tag: string) => {
      const m = block.match(new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>|<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`))
      return m ? (m[1] ?? m[2] ?? '').trim() : ''
    }

    const title = get('title')
    const link = get('link')
    const description = get('description')
    const pubDate = get('pubDate')
    const guid = get('guid')

    if (title && link) {
      items.push({ title, link, description, pubDate, guid })
    }
  }

  return items
}

function extractExternalId(guid: string, link: string): string {
  // Meetup event URLs: https://www.meetup.com/group-slug/events/123456789/
  const fromLink = link.match(/\/events\/(\d+)/)
  if (fromLink?.[1]) return fromLink[1]
  const fromGuid = guid.match(/\/events\/(\d+)/)
  if (fromGuid?.[1]) return fromGuid[1]
  return guid
}

function parseDate(pubDate: string): string {
  if (!pubDate) return new Date().toISOString()
  const d = new Date(pubDate)
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString()
}

export class MeetupRssAdapter extends BaseAdapter {
  readonly sourceId: string
  readonly sourceName = 'Meetup (RSS)'
  private readonly delayMs: number

  constructor(sourceId: string, options: { delayMs?: number } = {}) {
    super()
    this.sourceId = sourceId
    this.delayMs = options.delayMs ?? 500
  }

  async fetchEvents(): Promise<RawEvent[]> {
    const allRawEvents: RawEvent[] = []

    for (const group of BRISTOL_MEETUP_GROUPS) {
      const rssUrl = `https://www.meetup.com/${group.slug}/events/rss/`

      let xml: string
      try {
        const response = await fetch(rssUrl, {
          headers: { 'User-Agent': 'BristolTechEvents/1.0 (+https://bristoltechevents.co.uk)' },
          signal: AbortSignal.timeout(10_000),
        })

        if (!response.ok) {
          console.warn(`[meetup-rss] ${group.slug}: HTTP ${response.status} — skipping`)
          continue
        }

        xml = await response.text()
      } catch (err) {
        console.warn(`[meetup-rss] ${group.slug}: fetch failed —`, err instanceof Error ? err.message : err)
        continue
      }

      const items = parseRssXml(xml)

      for (const item of items) {
        const externalId = extractExternalId(item.guid, item.link)

        const rawEvent = this.buildRawEvent(
          this.sourceId,
          `meetup:${group.slug}:${externalId}`,
          item.link,
          {
            group_slug: group.slug,
            title: item.title,
            link: item.link,
            description: item.description,
            pub_date: item.pubDate,
            guid: item.guid,
            tags: group.tags,
          },
          {
            title: item.title,
            source_url: item.link,
            start_at: parseDate(item.pubDate),
            description: item.description,
            group_slug: group.slug,
            tags: group.tags,
          }
        )

        allRawEvents.push({ id: '', ...rawEvent })
      }

      // Respect rate limit between group fetches
      if (this.delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, this.delayMs))
      }
    }

    return allRawEvents
  }
}

export { MEETUP_SOURCE_ID }
