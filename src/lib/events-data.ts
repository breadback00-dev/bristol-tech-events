import { supabase } from './supabase'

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
  tags: string[]
  is_free: boolean | null
}

export async function getUpcomingEvents(limit = 50): Promise<PublicEvent[]> {
  const { data, error } = await supabase
    .from('canonical_events')
    .select(`
      id, title, short_description, start_at, end_at, timezone,
      primary_ticket_url, is_sponsored, quality_score,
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

  return (data ?? []).map((row) => {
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
      tags,
      is_free: isFree,
    }
  })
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
      primary_ticket_url, is_sponsored, quality_score,
      venues ( name, postcode ),
      event_tags ( tag )
    `)
    .eq('status', 'published')
    .gte('start_at', new Date().toISOString())
    .in('id', ids)
    .order('start_at', { ascending: true })
    .limit(limit)

  if (error) return []

  return (data ?? []).map((row) => {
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
      tags,
      is_free: tags.includes('free') || null,
    }
  })
}
