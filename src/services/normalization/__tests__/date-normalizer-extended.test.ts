import { describe, it, expect } from 'vitest'
import { normalizeDate, normalizeDates, isUpcoming } from '../date-normalizer'

describe('normalizeDate', () => {
  it('returns null for null input', () => {
    expect(normalizeDate(null)).toBeNull()
  })

  it('returns null for undefined input', () => {
    expect(normalizeDate(undefined)).toBeNull()
  })

  it('returns null for empty string', () => {
    expect(normalizeDate('')).toBeNull()
  })

  it('returns null for invalid date string', () => {
    expect(normalizeDate('not-a-date')).toBeNull()
  })

  it('returns null for partial date strings', () => {
    expect(normalizeDate('2026-13-45')).toBeNull() // invalid month/day
  })

  it('converts a UTC ISO string unchanged', () => {
    const iso = '2026-04-15T18:00:00.000Z'
    const result = normalizeDate(iso)
    expect(result).toBe(iso)
  })

  it('converts a BST datetime to UTC', () => {
    // BST is UTC+1, so 19:00 BST = 18:00 UTC
    const bst = '2026-06-15T19:00:00+01:00'
    const result = normalizeDate(bst)
    expect(result).toBe('2026-06-15T18:00:00.000Z')
  })

  it('converts a GMT datetime to UTC (same)', () => {
    const gmt = '2026-01-15T18:00:00+00:00'
    const result = normalizeDate(gmt)
    expect(result).toBe('2026-01-15T18:00:00.000Z')
  })

  it('handles date-only strings', () => {
    const result = normalizeDate('2026-04-15')
    expect(result).not.toBeNull()
    expect(result).toContain('2026-04-15')
  })

  it('returns ISO string ending in Z', () => {
    const result = normalizeDate('2026-04-15T18:00:00Z')
    expect(result).toMatch(/Z$/)
  })
})

describe('normalizeDates', () => {
  it('returns null when start_at is missing', () => {
    expect(normalizeDates({})).toBeNull()
  })

  it('returns null when start_at is null', () => {
    expect(normalizeDates({ start_at: null })).toBeNull()
  })

  it('returns null when start_at is invalid', () => {
    expect(normalizeDates({ start_at: 'garbage' })).toBeNull()
  })

  it('returns normalized dates with end_at when provided', () => {
    const result = normalizeDates({
      start_at: '2026-04-15T18:00:00Z',
      end_at: '2026-04-15T21:00:00Z',
    })
    expect(result).not.toBeNull()
    expect(result!.start_at).toBe('2026-04-15T18:00:00.000Z')
    expect(result!.end_at).toBe('2026-04-15T21:00:00.000Z')
  })

  it('returns null end_at when not provided', () => {
    const result = normalizeDates({ start_at: '2026-04-15T18:00:00Z' })
    expect(result!.end_at).toBeNull()
  })

  it('returns null end_at when end_at is invalid', () => {
    const result = normalizeDates({ start_at: '2026-04-15T18:00:00Z', end_at: 'bad' })
    expect(result!.end_at).toBeNull()
  })

  it('defaults timezone to Europe/London when not provided', () => {
    const result = normalizeDates({ start_at: '2026-04-15T18:00:00Z' })
    expect(result!.timezone).toBe('Europe/London')
  })

  it('uses timezone from snapshot when provided', () => {
    const result = normalizeDates({
      start_at: '2026-04-15T18:00:00Z',
      timezone: 'America/New_York',
    })
    expect(result!.timezone).toBe('America/New_York')
  })

  it('converts BST start_at to UTC', () => {
    const result = normalizeDates({ start_at: '2026-07-10T19:00:00+01:00' })
    expect(result!.start_at).toBe('2026-07-10T18:00:00.000Z')
  })

  it('returns object with all three fields', () => {
    const result = normalizeDates({ start_at: '2026-04-15T18:00:00Z' })
    expect(result).toHaveProperty('start_at')
    expect(result).toHaveProperty('end_at')
    expect(result).toHaveProperty('timezone')
  })
})

describe('isUpcoming', () => {
  it('returns true for a future event', () => {
    const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    expect(isUpcoming(future)).toBe(true)
  })

  it('returns false for an event 2 days in the past', () => {
    const past = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
    expect(isUpcoming(past)).toBe(false)
  })

  it('returns true for an event that started 30 minutes ago (within grace period)', () => {
    const recent = new Date(Date.now() - 30 * 60 * 1000).toISOString()
    expect(isUpcoming(recent)).toBe(true)
  })

  it('returns false for an event that started 2 hours ago (outside grace period)', () => {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
    expect(isUpcoming(twoHoursAgo)).toBe(false)
  })

  it('returns true for an event starting right now', () => {
    const now = new Date().toISOString()
    expect(isUpcoming(now)).toBe(true)
  })

  it('returns true for an event 1 year in the future', () => {
    const far = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
    expect(isUpcoming(far)).toBe(true)
  })
})
