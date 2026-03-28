import { supabase } from './supabase'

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
