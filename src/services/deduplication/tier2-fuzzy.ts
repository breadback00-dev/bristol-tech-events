import { supabase } from '@/src/lib/supabase'
import { normaliseTitle } from './tier1-exact'

// A pair is a fuzzy duplicate when title similarity exceeds this threshold
// AND the events share the same date (day).
const TITLE_SIMILARITY_THRESHOLD = 0.82

/**
 * Tier 2 — Fuzzy title match on the same calendar day.
 *
 * Uses Jaro-Winkler similarity on normalised titles. If two events have
 * similar titles and start on the same UTC day, they are likely the same event
 * listed by different sources with slightly different naming.
 *
 * Returns the number of new dedupe candidates created.
 */
export async function runTier2Deduplication(newEventId: string): Promise<number> {
  const { data: newEvent, error } = await supabase
    .from('canonical_events')
    .select('id, title, start_at')
    .eq('id', newEventId)
    .single()

  if (error || !newEvent) {
    console.warn(`[tier2] Event ${newEventId} not found`)
    return 0
  }

  const newTitle = normaliseTitle(newEvent.title as string)
  const newDay = toUtcDay(newEvent.start_at as string)

  // Fetch published events starting within ±1 day to handle timezone edge cases
  const dayBefore = new Date(newDay)
  dayBefore.setUTCDate(dayBefore.getUTCDate() - 1)
  const dayAfter = new Date(newDay)
  dayAfter.setUTCDate(dayAfter.getUTCDate() + 1)

  const { data: candidates, error: searchError } = await supabase
    .from('canonical_events')
    .select('id, title, start_at')
    .eq('status', 'published')
    .neq('id', newEventId)
    .gte('start_at', dayBefore.toISOString())
    .lte('start_at', new Date(dayAfter.getTime() + 86_400_000).toISOString())

  if (searchError) {
    throw new Error(`[tier2] Failed to search canonical events: ${searchError.message}`)
  }

  let candidatesCreated = 0

  for (const candidate of candidates ?? []) {
    const candidateTitle = normaliseTitle(candidate.title as string)
    const candidateDay = toUtcDay(candidate.start_at as string)

    // Must be same calendar day
    if (candidateDay.getTime() !== newDay.getTime()) continue

    const similarity = jaroWinkler(newTitle, candidateTitle)
    if (similarity < TITLE_SIMILARITY_THRESHOLD) continue

    const { error: insertError } = await supabase.from('dedupe_candidates').insert({
      event_a_id: newEventId,
      event_b_id: candidate.id,
      tier: 'tier2',
      similarity_score: similarity,
      resolved: false,
      resolution: 'pending',
    })

    if (insertError) {
      if (insertError.code === '23505') continue
      console.warn(`[tier2] dedupe_candidates insert failed: ${insertError.message}`)
      continue
    }

    await supabase.from('review_queue').insert({
      canonical_event_id: newEventId,
      reason: `Tier 2 fuzzy match (${(similarity * 100).toFixed(1)}%) with event ${candidate.id} ("${candidate.title}")`,
      status: 'pending',
    })

    candidatesCreated++
  }

  return candidatesCreated
}

/** Truncate a datetime string to midnight UTC for same-day comparison. */
function toUtcDay(isoString: string): Date {
  const d = new Date(isoString)
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

/**
 * Jaro-Winkler similarity — returns 0..1.
 * Higher prefix weight (p=0.1) rewards titles with common beginnings,
 * which is typical for event series ("Bristol AI Meetup #12" vs "Bristol AI Meetup #13").
 */
export function jaroWinkler(a: string, b: string): number {
  if (a === b) return 1
  if (a.length === 0 || b.length === 0) return 0

  const jaro = jaroSimilarity(a, b)
  if (jaro < 0.7) return jaro

  // Common prefix length (max 4)
  let prefixLen = 0
  const maxPrefix = Math.min(4, Math.min(a.length, b.length))
  while (prefixLen < maxPrefix && a[prefixLen] === b[prefixLen]) prefixLen++

  return jaro + prefixLen * 0.1 * (1 - jaro)
}

function jaroSimilarity(a: string, b: string): number {
  const matchDistance = Math.floor(Math.max(a.length, b.length) / 2) - 1

  const aMatches = new Array<boolean>(a.length).fill(false)
  const bMatches = new Array<boolean>(b.length).fill(false)

  let matches = 0
  let transpositions = 0

  for (let i = 0; i < a.length; i++) {
    const start = Math.max(0, i - matchDistance)
    const end = Math.min(i + matchDistance + 1, b.length)

    for (let j = start; j < end; j++) {
      if (bMatches[j] || a[i] !== b[j]) continue
      aMatches[i] = true
      bMatches[j] = true
      matches++
      break
    }
  }

  if (matches === 0) return 0

  let k = 0
  for (let i = 0; i < a.length; i++) {
    if (!aMatches[i]) continue
    while (!bMatches[k]) k++
    if (a[i] !== b[k]) transpositions++
    k++
  }

  return (
    (matches / a.length + matches / b.length + (matches - transpositions / 2) / matches) / 3
  )
}
