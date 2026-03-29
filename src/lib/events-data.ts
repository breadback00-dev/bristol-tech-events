import { supabase } from './supabase'
import { rankEvents } from './ranking'

/**
 * Build a URL-safe slug: kebab-cased title + first 8 chars of UUID.
 * Example: "bristol-ai-meetup-a1b2c3d4"
 */
export function buildEventSlug(title: string, id: string): string {
  const titleSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
  return `${titleSlug}-${id.slice(0, 8)}`
}

/** Extract the 8-char ID prefix from the end of a slug. */
export function extractIdPrefixFromSlug(slug: string): string {
  const parts = slug.split('-')
  return parts[parts.length - 1] ?? ''
}

export interface PublicEvent {
  id: string
  title: string
  short_description: string | null
  start_at: string
  end_at: string | null
  timezone: string
  venue_name: string | null
  venue_postcode: string | null
  primary_ticket_url: string | null
  is_sponsored: boolean
  quality_score: number
  source_confidence: number
  tags: string[]
  is_free: boolean | null
}

export interface DetailEvent extends PublicEvent {
  long_description: string | null
  venue_address: string | null
  venue_area: string | null
  organizer_name: string | null
  organizer_website: string | null
}

/**
 * Fetch a single event by the first 8 characters of its UUID.
 * Returns null if not found or not published.
 */
export async function getEventByIdPrefix(idPrefix: string): Promise<DetailEvent | null> {
  const { data, error } = await supabase
    .from('canonical_events')
    .select(`
      id, title, short_description, long_description, start_at, end_at, timezone,
      primary_ticket_url, is_sponsored, quality_score, source_confidence,
      venues ( name, postcode, address, area ),
      organizers ( name, website ),
      event_tags ( tag )
    `)
    .eq('status', 'published')
    .like('id', `${idPrefix}%`)
    .limit(1)
    .single()

  if (error || !data) return null

  const venue = data.venues as unknown as {
    name: string; postcode: string; address: string | null; area: string | null
  } | null
  const organizer = data.organizers as unknown as {
    name: string; website: string | null
  } | null
  const tags = (data.event_tags as unknown as Array<{ tag: string }>).map((t) => t.tag)

  return {
    id: data.id as string,
    title: data.title as string,
    short_description: data.short_description as string | null,
    long_description: data.long_description as string | null,
    start_at: data.start_at as string,
    end_at: data.end_at as string | null,
    timezone: data.timezone as string,
    venue_name: venue?.name ?? null,
    venue_postcode: venue?.postcode ?? null,
    venue_address: venue?.address ?? null,
    venue_area: venue?.area ?? null,
    organizer_name: organizer?.name ?? null,
    organizer_website: organizer?.website ?? null,
    primary_ticket_url: data.primary_ticket_url as string | null,
    is_sponsored: data.is_sponsored as boolean,
    quality_score: data.quality_score as number,
    source_confidence: data.source_confidence as number,
    tags,
    is_free: tags.includes('free') || null,
  }
}

export async function getUpcomingEvents(limit = 50): Promise<PublicEvent[]> {
  const { data, error } = await supabase
    .from('canonical_events')
    .select(`
      id, title, short_description, start_at, end_at, timezone,
      primary_ticket_url, is_sponsored, quality_score, source_confidence,
      venues ( name, postcode ),
      event_tags ( tag )
    `)
    .eq('status', 'published')
    .gte('start_at', new Date().toISOString())
    .order('start_at', { ascending: true })
    .limit(limit)

  if (error) {
    console.error('[events-data] getUpcomingEvents:', error.message)
    return []
  }

  const mapped = (data ?? []).map((row) => {
    const venue = row.venues as unknown as { name: string; postcode: string } | null
    const tags = (row.event_tags as unknown as Array<{ tag: string }>).map((t) => t.tag)
    const isFree = tags.includes('free') || null
    return {
      id: row.id as string,
      title: row.title as string,
      short_description: row.short_description as string | null,
      start_at: row.start_at as string,
      end_at: row.end_at as string | null,
      timezone: row.timezone as string,
      venue_name: venue?.name ?? null,
      venue_postcode: venue?.postcode ?? null,
      primary_ticket_url: row.primary_ticket_url as string | null,
      is_sponsored: row.is_sponsored as boolean,
      quality_score: row.quality_score as number,
      source_confidence: row.source_confidence as number,
      tags,
      is_free: isFree,
    }
  })

  return rankEvents(mapped)
}

export async function getEventsByTag(tag: string, limit = 50): Promise<PublicEvent[]> {
  const { data: taggedIds, error: tagError } = await supabase
    .from('event_tags')
    .select('canonical_event_id')
    .eq('tag', tag)

  if (tagError || !taggedIds?.length) return []

  const ids = taggedIds.map((r) => r.canonical_event_id as string)

  const { data, error } = await supabase
    .from('canonical_events')
    .select(`
      id, title, short_description, start_at, end_at, timezone,
      primary_ticket_url, is_sponsored, quality_score, source_confidence,
      venues ( name, postcode ),
      event_tags ( tag )
    `)
    .eq('status', 'published')
    .gte('start_at', new Date().toISOString())
    .in('id', ids)
    .order('start_at', { ascending: true })
    .limit(limit)

  if (error) return []

  const mapped = (data ?? []).map((row) => {
    const venue = row.venues as unknown as { name: string; postcode: string } | null
    const tags = (row.event_tags as unknown as Array<{ tag: string }>).map((t) => t.tag)
    return {
      id: row.id as string,
      title: row.title as string,
      short_description: row.short_description as string | null,
      start_at: row.start_at as string,
      end_at: row.end_at as string | null,
      timezone: row.timezone as string,
      venue_name: venue?.name ?? null,
      venue_postcode: venue?.postcode ?? null,
      primary_ticket_url: row.primary_ticket_url as string | null,
      is_sponsored: row.is_sponsored as boolean,
      quality_score: row.quality_score as number,
      source_confidence: row.source_confidence as number,
      tags,
      is_free: tags.includes('free') || null,
    }
  })

  return rankEvents(mapped)
}
