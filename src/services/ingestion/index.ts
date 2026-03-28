import { supabase } from '@/src/lib/supabase'
import type { SourceAdapter, RawEvent } from '@/src/types'

export interface IngestResult {
  sourceId: string
  sourceName: string
  fetchRunId: string
  status: 'success' | 'partial' | 'failed'
  eventsFetched: number
  eventsNew: number
  eventsSkipped: number
  errorMessage: string | null
}

/**
 * Runs a single adapter, persists raw events to Supabase, and logs the fetch run.
 * Safe to call in parallel across adapters — each run is fully independent.
 */
export async function ingestSource(adapter: SourceAdapter): Promise<IngestResult> {
  // Open the fetch run
  const { data: runData, error: runError } = await supabase
    .from('source_fetch_runs')
    .insert({
      source_id: adapter.sourceId,
      status: 'running',
    })
    .select('id')
    .single()

  if (runError || !runData) {
    return {
      sourceId: adapter.sourceId,
      sourceName: adapter.sourceName,
      fetchRunId: '',
      status: 'failed',
      eventsFetched: 0,
      eventsNew: 0,
      eventsSkipped: 0,
      errorMessage: `Failed to create fetch run: ${runError?.message ?? 'unknown'}`,
    }
  }

  const fetchRunId = runData.id as string
  let events: RawEvent[] = []
  let errorMessage: string | null = null

  try {
    events = await adapter.fetchEvents()
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : String(err)
    await closeFetchRun(fetchRunId, 'failed', 0, 0, errorMessage)
    return {
      sourceId: adapter.sourceId,
      sourceName: adapter.sourceName,
      fetchRunId,
      status: 'failed',
      eventsFetched: 0,
      eventsNew: 0,
      eventsSkipped: 0,
      errorMessage,
    }
  }

  if (events.length === 0) {
    await closeFetchRun(fetchRunId, 'success', 0, 0, null)
    return {
      sourceId: adapter.sourceId,
      sourceName: adapter.sourceName,
      fetchRunId,
      status: 'success',
      eventsFetched: 0,
      eventsNew: 0,
      eventsSkipped: 0,
      errorMessage: null,
    }
  }

  // Upsert raw events — skip on conflict (raw_events are immutable after insert)
  // Conflict target: (source_id, external_id)
  const rows = events
    .filter((e) => e.external_id !== null)
    .map((e) => ({
      source_id: e.source_id,
      external_id: e.external_id,
      source_url: e.source_url,
      fetched_at: e.fetched_at,
      raw_payload_json: e.raw_payload_json,
      raw_html_hash: e.raw_html_hash,
      parsed_snapshot_json: e.parsed_snapshot_json,
    }))

  let eventsNew = 0
  let eventsSkipped = 0

  // Insert in batches of 50 to stay within Supabase limits
  const BATCH_SIZE = 50
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE)

    const { data: inserted, error: insertError } = await supabase
      .from('raw_events')
      .upsert(batch, {
        onConflict: 'source_id,external_id',
        ignoreDuplicates: true,
      })
      .select('id')

    if (insertError) {
      console.error(`[ingestion] ${adapter.sourceName} batch ${i / BATCH_SIZE + 1} failed:`, insertError.message)
      errorMessage = insertError.message
    } else {
      const insertedCount = inserted?.length ?? 0
      eventsNew += insertedCount
      eventsSkipped += batch.length - insertedCount
    }
  }

  const finalStatus = errorMessage
    ? eventsNew > 0
      ? 'partial'
      : 'failed'
    : 'success'

  await closeFetchRun(fetchRunId, finalStatus, events.length, eventsNew, errorMessage)

  return {
    sourceId: adapter.sourceId,
    sourceName: adapter.sourceName,
    fetchRunId,
    status: finalStatus,
    eventsFetched: events.length,
    eventsNew,
    eventsSkipped,
    errorMessage,
  }
}

async function closeFetchRun(
  fetchRunId: string,
  status: 'success' | 'partial' | 'failed',
  eventsFetched: number,
  eventsNew: number,
  errorMessage: string | null
) {
  await supabase
    .from('source_fetch_runs')
    .update({
      status,
      completed_at: new Date().toISOString(),
      events_fetched: eventsFetched,
      events_new: eventsNew,
      error_message: errorMessage,
    })
    .eq('id', fetchRunId)
}

/**
 * Looks up the Supabase source ID by name.
 * Returns null if the source is not found or is paused/errored.
 */
export async function getActiveSourceId(name: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('sources')
    .select('id, status')
    .eq('name', name)
    .single()

  if (error || !data) return null
  if ((data as { status: string }).status !== 'active') return null
  return (data as { id: string }).id
}
