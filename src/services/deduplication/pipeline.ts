import { runTier1Deduplication } from './tier1-exact'
import { runTier2Deduplication } from './tier2-fuzzy'
import { embedCanonicalEvent, runTier3Deduplication } from './tier3-semantic'

export interface DeduplicationResult {
  tier1Candidates: number
  tier2Candidates: number
  tier3Candidates: number
  total: number
}

/**
 * Run all deduplication tiers for a newly created canonical event.
 *
 * Tier 1: exact title match (synchronous, cheap)
 * Tier 2: fuzzy title + same calendar day (synchronous, cheap)
 * Tier 3: semantic embedding similarity via pgvector (async, OpenAI call)
 *
 * Tier 3 is skipped if OPENAI_API_KEY is not set, so the pipeline degrades
 * gracefully in environments without it.
 */
export async function runDeduplicationPipeline(
  canonicalEventId: string
): Promise<DeduplicationResult> {
  const tier1 = await runTier1Deduplication(canonicalEventId)
  const tier2 = await runTier2Deduplication(canonicalEventId)

  let tier3 = 0
  if (process.env.OPENAI_API_KEY) {
    await embedCanonicalEvent(canonicalEventId)
    tier3 = await runTier3Deduplication(canonicalEventId)
  }

  return {
    tier1Candidates: tier1,
    tier2Candidates: tier2,
    tier3Candidates: tier3,
    total: tier1 + tier2 + tier3,
  }
}
