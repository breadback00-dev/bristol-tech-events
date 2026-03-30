/**
 * Ranking algorithm for Bristol Tech Events.
 *
 * Score = sponsored_boost + proximity_score * W_PROXIMITY
 *       + quality_score   * W_QUALITY
 *       + source_confidence * W_SOURCE
 *
 * Weights are tuned so that:
 *  - Events in the next 3 days rank highest among equals
 *  - Quality (completeness of metadata) breaks ties
 *  - Source confidence is a small tiebreaker
 *  - Sponsored events always float to the top
 */

const W_PROXIMITY = 0.5
const W_QUALITY = 0.35
const W_SOURCE = 0.15
const SPONSORED_BOOST = 10 // ensures sponsored always outrank organic

/**
 * Compute a proximity score (0–1) that decays over 30 days.
 * Events starting today score 1.0; events 30+ days away score ~0.
 */
export function proximityScore(startAt: string | Date): number {
  const now = Date.now()
  const eventMs = new Date(startAt).getTime()
  const daysUntil = Math.max(0, (eventMs - now) / (1000 * 60 * 60 * 24))

  // Exponential decay: half-life ≈ 7 days
  return Math.exp(-daysUntil / 7)
}

export interface RankableEvent {
  start_at: string
  quality_score: number
  source_confidence: number
  is_sponsored: boolean
  sponsor_expires_at?: string | null
}

function isSponsorActive(event: RankableEvent, nowMs: number): boolean {
  if (!event.is_sponsored) return false
  if (!event.sponsor_expires_at) return true
  return new Date(event.sponsor_expires_at).getTime() > nowMs
}

/**
 * Compute a rank score for an event. Higher = shown first.
 */
export function rankScore(event: RankableEvent): number {
  const nowMs = Date.now()
  const base =
    proximityScore(event.start_at) * W_PROXIMITY +
    event.quality_score * W_QUALITY +
    event.source_confidence * W_SOURCE

  return isSponsorActive(event, nowMs) ? base + SPONSORED_BOOST : base
}

/**
 * Sort events by rank score descending.
 * Mutates in place and returns the array for chaining.
 */
export function rankEvents<T extends RankableEvent>(events: T[]): T[] {
  return events.sort((a, b) => rankScore(b) - rankScore(a))
}
