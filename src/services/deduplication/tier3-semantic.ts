import { supabase } from '@/src/lib/supabase'
import { generateEmbedding, buildEmbeddingText } from './embedding'

// Threshold for considering two events semantically similar enough to deduplicate.
// Empirically tuned — raise to reduce false positives, lower to catch more pairs.
const SIMILARITY_THRESHOLD = 0.92

interface SimilarEvent {
  id: string
  similarity: number
}

/**
 * Generate and store an embedding for a canonical event.
 * Must be called after the event is inserted and before tier3 dedupe runs.
 */
export async function embedCanonicalEvent(canonicalEventId: string): Promise<void> {
  const { data: event, error } = await supabase
    .from('canonical_events')
    .select('id, title, short_description')
    .eq('id', canonicalEventId)
    .single()

  if (error || !event) {
    console.warn(`[tier3] embedCanonicalEvent: event ${canonicalEventId} not found`)
    return
  }

  const text = buildEmbeddingText(
    event.title as string,
    event.short_description as string | null
  )
  const embedding = await generateEmbedding(text)

  const { error: updateError } = await supabase
    .from('canonical_events')
    .update({ embedding: JSON.stringify(embedding) })
    .eq('id', canonicalEventId)

  if (updateError) {
    throw new Error(`[tier3] Failed to store embedding: ${updateError.message}`)
  }
}

/**
 * Find semantically similar published events using pgvector cosine similarity,
 * then queue any matches for human review.
 *
 * Returns the number of new dedupe candidates created.
 */
export async function runTier3Deduplication(newEventId: string): Promise<number> {
  const { data: similar, error } = await supabase.rpc('find_similar_events', {
    target_event_id: newEventId,
    threshold: SIMILARITY_THRESHOLD,
    max_results: 10,
  })

  if (error) {
    throw new Error(`[tier3] pgvector query failed: ${error.message}`)
  }

  const matches = (similar ?? []) as SimilarEvent[]
  let candidatesCreated = 0

  for (const match of matches) {
    const { error: insertError } = await supabase.from('dedupe_candidates').insert({
      event_a_id: newEventId,
      event_b_id: match.id,
      tier: 'tier3',
      similarity_score: match.similarity,
      resolved: false,
      resolution: 'pending',
    })

    if (insertError) {
      // Duplicate pair already recorded — skip
      if (insertError.code === '23505') continue
      console.warn(`[tier3] dedupe_candidates insert failed: ${insertError.message}`)
      continue
    }

    await supabase.from('review_queue').insert({
      canonical_event_id: newEventId,
      reason: `Semantic similarity ${(match.similarity * 100).toFixed(1)}% with event ${match.id}`,
      status: 'pending',
    })

    candidatesCreated++
  }

  return candidatesCreated
}
