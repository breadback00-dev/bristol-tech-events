import { supabase } from './supabase'
import { decideBristolLocation } from '@/src/services/normalization/location-filter'
import { normalizeDates, isUpcoming } from '@/src/services/normalization/date-normalizer'

export interface FetchRun {
  id: string
  source_name: string
  started_at: string
  completed_at: string | null
  status: string
  events_fetched: number
  events_new: number
  error_message: string | null
}

export interface RawEventRow {
  id: string
  source_name: string
  external_id: string | null
  source_url: string
  fetched_at: string
  title: string | null
  start_at: string | null
  venue_name: string | null
  is_free: boolean | null
  venue_city: string | null
  ticket_url: string | null
  has_description: boolean
}

export interface DataQualityStats {
  recentRowsScanned: number
  missingStartAt: number
  missingVenue: number
  missingCity: number
  missingTicketUrl: number
  missingDescription: number
}

export interface QualityFlaggedRow extends RawEventRow {
  issues: string[]
}

export interface NormalizationBlockedRow extends RawEventRow {
  blocker: string
}

export async function getRecentFetchRuns(limit = 20): Promise<FetchRun[]> {
  const { data, error } = await supabase
    .from('source_fetch_runs')
    .select(`
      id,
      started_at,
      completed_at,
      status,
      events_fetched,
      events_new,
      error_message,
      sources ( name )
    `)
    .order('started_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('[admin-data] getRecentFetchRuns:', error.message)
    return []
  }

  return (data ?? []).map((row) => ({
    id: row.id as string,
    source_name: (row.sources as unknown as { name: string } | null)?.name ?? '—',
    started_at: row.started_at as string,
    completed_at: row.completed_at as string | null,
    status: row.status as string,
    events_fetched: (row.events_fetched as number) ?? 0,
    events_new: (row.events_new as number) ?? 0,
    error_message: row.error_message as string | null,
  }))
}

export async function getRecentRawEvents(limit = 50): Promise<RawEventRow[]> {
  const { data, error } = await supabase
    .from('raw_events')
    .select(`
      id,
      external_id,
      source_url,
      fetched_at,
      parsed_snapshot_json,
      sources ( name )
    `)
    .order('fetched_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('[admin-data] getRecentRawEvents:', error.message)
    return []
  }

  return (data ?? []).map((row) => {
    const snap = (row.parsed_snapshot_json ?? {}) as Record<string, unknown>
    return {
      id: row.id as string,
      source_name: (row.sources as unknown as { name: string } | null)?.name ?? '—',
      external_id: row.external_id as string | null,
      source_url: row.source_url as string,
      fetched_at: row.fetched_at as string,
      title: (snap['title'] as string) ?? null,
      start_at: (snap['start_at'] as string) ?? null,
      venue_name: (snap['venue_name'] as string) ?? null,
      is_free: (snap['is_free'] as boolean) ?? null,
      venue_city: (snap['venue_city'] as string) ?? null,
      ticket_url: (snap['ticket_url'] as string) ?? null,
      has_description: typeof snap['description'] === 'string' && snap['description'].trim().length > 0,
    }
  })
}

export async function getIngestionStats(): Promise<{
  totalRawEvents: number
  sourceCounts: Array<{ name: string; count: number }>
}> {
  const [countResult] = await Promise.all([
    supabase.from('raw_events').select('id', { count: 'exact', head: true }),
  ])

  const totalRawEvents = countResult.count ?? 0

  // Count per source via fetch runs
  const { data: runTotals } = await supabase
    .from('source_fetch_runs')
    .select('events_new, sources ( name )')
    .eq('status', 'success')

  const sourceCounts: Record<string, number> = {}
  for (const row of runTotals ?? []) {
    const name = (row.sources as unknown as { name: string } | null)?.name ?? 'Unknown'
    sourceCounts[name] = (sourceCounts[name] ?? 0) + ((row.events_new as number) ?? 0)
  }

  return {
    totalRawEvents,
    sourceCounts: Object.entries(sourceCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
  }
}

export async function getDataQualitySnapshot(limit = 250): Promise<{
  stats: DataQualityStats
  flaggedRows: QualityFlaggedRow[]
}> {
  const rows = await getRecentRawEvents(limit)

  const flaggedRows = rows
    .map((row) => {
      const issues: string[] = []
      if (!row.start_at) issues.push('missing date')
      if (!row.venue_name) issues.push('missing venue')
      if (!row.venue_city) issues.push('missing city')
      if (!row.ticket_url) issues.push('missing ticket URL')
      if (!row.has_description) issues.push('missing description')
      return { ...row, issues }
    })
    .filter((row) => row.issues.length > 0)

  return {
    stats: {
      recentRowsScanned: rows.length,
      missingStartAt: flaggedRows.filter((row) => row.issues.includes('missing date')).length,
      missingVenue: flaggedRows.filter((row) => row.issues.includes('missing venue')).length,
      missingCity: flaggedRows.filter((row) => row.issues.includes('missing city')).length,
      missingTicketUrl: flaggedRows.filter((row) => row.issues.includes('missing ticket URL')).length,
      missingDescription: flaggedRows.filter((row) => row.issues.includes('missing description')).length,
    },
    flaggedRows: flaggedRows.slice(0, 25),
  }
}

export async function getNormalizationBlockers(limit = 250): Promise<{
  stats: {
    scanned: number
    blockedByLocation: number
    blockedByDate: number
    blockedByPast: number
  }
  blockedRows: NormalizationBlockedRow[]
}> {
  const { data, error } = await supabase
    .from('raw_events')
    .select(`
      id,
      external_id,
      source_url,
      fetched_at,
      parsed_snapshot_json,
      sources ( name ),
      event_links ( raw_event_id )
    `)
    .order('fetched_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('[admin-data] getNormalizationBlockers:', error.message)
    return {
      stats: { scanned: 0, blockedByLocation: 0, blockedByDate: 0, blockedByPast: 0 },
      blockedRows: [],
    }
  }

  const blockedRows: NormalizationBlockedRow[] = []

  for (const row of data ?? []) {
    const linked = Array.isArray(row.event_links) && row.event_links.length > 0
    if (linked) continue

    const snap = (row.parsed_snapshot_json ?? {}) as Record<string, unknown>
    const base: RawEventRow = {
      id: row.id as string,
      source_name: (row.sources as unknown as { name: string } | null)?.name ?? '—',
      external_id: row.external_id as string | null,
      source_url: row.source_url as string,
      fetched_at: row.fetched_at as string,
      title: (snap['title'] as string) ?? null,
      start_at: (snap['start_at'] as string) ?? null,
      venue_name: (snap['venue_name'] as string) ?? null,
      is_free: (snap['is_free'] as boolean) ?? null,
      venue_city: (snap['venue_city'] as string) ?? null,
      ticket_url: (snap['ticket_url'] as string) ?? null,
      has_description: typeof snap['description'] === 'string' && snap['description'].trim().length > 0,
    }

    const locationDecision = decideBristolLocation({
      venue_city: base.venue_city,
      venue_postcode: (snap['venue_postcode'] as string) ?? null,
      venue_name: base.venue_name,
      title: base.title,
      description: (snap['description'] as string) ?? null,
      is_online: (snap['is_online'] as boolean) ?? null,
    })

    if (!locationDecision.keep) {
      blockedRows.push({ ...base, blocker: `location: ${locationDecision.reason}` })
      continue
    }

    const dates = normalizeDates(snap)
    if (!dates) {
      blockedRows.push({ ...base, blocker: 'date: could not parse start_at' })
      continue
    }

    if (!isUpcoming(dates.start_at)) {
      blockedRows.push({ ...base, blocker: 'past: start_at is no longer upcoming' })
    }
  }

  return {
    stats: {
      scanned: (data ?? []).length,
      blockedByLocation: blockedRows.filter((row) => row.blocker.startsWith('location:')).length,
      blockedByDate: blockedRows.filter((row) => row.blocker.startsWith('date:')).length,
      blockedByPast: blockedRows.filter((row) => row.blocker.startsWith('past:')).length,
    },
    blockedRows: blockedRows.slice(0, 25),
  }
}
