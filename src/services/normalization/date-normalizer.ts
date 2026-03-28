/**
 * Date normalization for raw event snapshots.
 * All dates stored in DB as UTC. Display conversion happens in the UI.
 */

const LONDON_TZ = 'Europe/London'

export interface NormalizedDates {
  start_at: string      // UTC ISO string
  end_at: string | null // UTC ISO string or null
  timezone: string
}

/**
 * Normalizes a date string to a UTC ISO string.
 * Returns null if the date is invalid or missing.
 */
export function normalizeDate(raw: string | null | undefined): string | null {
  if (!raw) return null
  const d = new Date(raw)
  if (isNaN(d.getTime())) return null
  return d.toISOString()
}

/**
 * Produces normalized start_at / end_at / timezone from a parsed snapshot.
 * Falls back gracefully when fields are missing.
 */
export function normalizeDates(snapshot: Record<string, unknown>): NormalizedDates | null {
  const rawStart = snapshot['start_at'] as string | null | undefined
  const rawEnd = snapshot['end_at'] as string | null | undefined
  const rawTz = (snapshot['timezone'] as string | null | undefined) ?? LONDON_TZ

  const start_at = normalizeDate(rawStart)
  if (!start_at) return null

  const end_at = normalizeDate(rawEnd)

  return {
    start_at,
    end_at,
    timezone: rawTz,
  }
}

/**
 * Returns true if the event is in the future (or within the last hour).
 * Stale events from the past are not published.
 */
export function isUpcoming(start_at: string): boolean {
  const ONE_HOUR_MS = 60 * 60 * 1000
  return new Date(start_at).getTime() > Date.now() - ONE_HOUR_MS
}
