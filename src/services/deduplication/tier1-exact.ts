import { supabase } from '@/src/lib/supabase'

/**
 * Tier 1 — Exact title match (case-insensitive).
 *
 * Two events are considered exact duplicates when their normalised titles are
 * identical. This catches same-event-different-source pairs reliably.
 *
 * Returns the number of new dedupe candidates created.
 */
export async function runTier1Deduplication(newEventId: string): Promise<number> {
  // Fetch the new event's title
  const { data: newEvent, error } = await supabase
    .from('canonical_events')
    .select('id, title')
    .eq('id', newEventId)
    .single()

  if (error || !newEvent) {
    console.warn(`[tier1] Event ${newEventId} not found`)
    return 0
  }

  const normalised = normaliseTitle(newEvent.title as string)

  // Find all published events with the same normalised title (excluding itself)
  const { data: candidates, error: searchError } = await supabase
    .from('canonical_events')
    .select('id, title')
    .eq('status', 'published')
    .neq('id', newEventId)

  if (searchError) {
    throw new Error(`[tier1] Failed to search canonical events: ${searchError.message}`)
  }

  const matches = (candidates ?? []).filter(
    (e) => normaliseTitle(e.title as string) === normalised
  )

  let candidatesCreated = 0

  for (const match of matches) {
    const { error: insertError } = await supabase.from('dedupe_candidates').insert({
      event_a_id: newEventId,
      event_b_id: match.id,
      tier: 'tier1',
      similarity_score: 1.0,
      resolved: false,
      resolution: 'pending',
    })

    if (insertError) {
      // Unique constraint — pair already recorded
      if (insertError.code === '23505') continue
      console.warn(`[tier1] dedupe_candidates insert failed: ${insertError.message}`)
      continue
    }

    await supabase.from('review_queue').insert({
      canonical_event_id: newEventId,
      reason: `Tier 1 exact title match with event ${match.id} ("${match.title}")`,
      status: 'pending',
    })

    candidatesCreated++
  }

  return candidatesCreated
}

/**
 * Normalise a title for exact-match comparison:
 * - lowercase
 * - collapse whitespace
 * - strip leading/trailing whitespace
 * - remove common punctuation that varies between sources (hyphens, colons, pipes)
 */
export function normaliseTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[-–—:|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
