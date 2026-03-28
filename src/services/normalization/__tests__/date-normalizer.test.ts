import { describe, it, expect, vi, afterEach } from 'vitest'
import { normalizeDate, normalizeDates, isUpcoming } from '../date-normalizer'

describe('normalizeDate', () => {
  it('converts valid ISO string to UTC ISO', () => {
    const result = normalizeDate('2026-04-15T18:30:00.000Z')
    expect(result).toBe('2026-04-15T18:30:00.000Z')
  })

  it('converts date-only string', () => {
    const result = normalizeDate('2026-04-15')
    expect(result).toBeTruthy()
    expect(isNaN(new Date(result!).getTime())).toBe(false)
  })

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

  it('returns null for random text', () => {
    expect(normalizeDate('Tuesday evening')).toBeNull()
  })
})

describe('normalizeDates', () => {
  it('returns normalized dates for complete snapshot', () => {
    const result = normalizeDates({
      start_at: '2026-04-15T18:30:00.000Z',
      end_at: '2026-04-15T21:00:00.000Z',
      timezone: 'Europe/London',
    })
    expect(result).not.toBeNull()
    expect(result?.start_at).toBe('2026-04-15T18:30:00.000Z')
    expect(result?.end_at).toBe('2026-04-15T21:00:00.000Z')
    expect(result?.timezone).toBe('Europe/London')
  })

  it('returns null when start_at is missing', () => {
    const result = normalizeDates({ end_at: '2026-04-15T21:00:00.000Z' })
    expect(result).toBeNull()
  })

  it('returns null when start_at is invalid', () => {
    const result = normalizeDates({ start_at: 'invalid date' })
    expect(result).toBeNull()
  })

  it('handles missing end_at gracefully', () => {
    const result = normalizeDates({ start_at: '2026-04-15T18:30:00.000Z' })
    expect(result).not.toBeNull()
    expect(result?.end_at).toBeNull()
  })

  it('defaults timezone to Europe/London when missing', () => {
    const result = normalizeDates({ start_at: '2026-04-15T18:30:00.000Z' })
    expect(result?.timezone).toBe('Europe/London')
  })

  it('preserves provided timezone', () => {
    const result = normalizeDates({
      start_at: '2026-04-15T18:30:00.000Z',
      timezone: 'America/New_York',
    })
    expect(result?.timezone).toBe('America/New_York')
  })
})

describe('isUpcoming', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns true for future event', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-04-01T12:00:00Z'))
    expect(isUpcoming('2026-04-15T18:30:00.000Z')).toBe(true)
  })

  it('returns false for past event (more than 1 hour ago)', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-04-15T20:00:00Z'))
    expect(isUpcoming('2026-04-15T18:00:00.000Z')).toBe(false)
  })

  it('returns true for event within the last hour (grace period)', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-04-15T18:30:00Z'))
    expect(isUpcoming('2026-04-15T18:00:00.000Z')).toBe(true)
  })
})
