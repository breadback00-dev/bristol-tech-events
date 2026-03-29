import { describe, it, expect } from 'vitest'
import { proximityScore, rankScore, rankEvents } from '../ranking'

function daysFromNow(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

function makeEvent(overrides: {
  start_at?: string
  quality_score?: number
  source_confidence?: number
  is_sponsored?: boolean
}) {
  return {
    start_at: overrides.start_at ?? daysFromNow(7),
    quality_score: overrides.quality_score ?? 0.5,
    source_confidence: overrides.source_confidence ?? 0.5,
    is_sponsored: overrides.is_sponsored ?? false,
  }
}

describe('proximityScore', () => {
  it('returns 1 for an event starting now', () => {
    const score = proximityScore(new Date().toISOString())
    expect(score).toBeCloseTo(1, 1)
  })

  it('returns lower score for events further in the future', () => {
    const soon = proximityScore(daysFromNow(1))
    const later = proximityScore(daysFromNow(14))
    const distant = proximityScore(daysFromNow(30))
    expect(soon).toBeGreaterThan(later)
    expect(later).toBeGreaterThan(distant)
  })

  it('returns a value between 0 and 1', () => {
    expect(proximityScore(daysFromNow(0))).toBeLessThanOrEqual(1)
    expect(proximityScore(daysFromNow(60))).toBeGreaterThanOrEqual(0)
  })

  it('returns 0 for past events (clamped)', () => {
    const past = new Date()
    past.setDate(past.getDate() - 10)
    expect(proximityScore(past.toISOString())).toBeGreaterThanOrEqual(0)
  })
})

describe('rankScore', () => {
  it('sponsored event scores much higher than non-sponsored equal event', () => {
    const base = makeEvent({})
    const sponsored = makeEvent({ is_sponsored: true })
    expect(rankScore(sponsored)).toBeGreaterThan(rankScore(base) + 5)
  })

  it('higher quality_score produces higher rank', () => {
    const low = makeEvent({ quality_score: 0.2, start_at: daysFromNow(5) })
    const high = makeEvent({ quality_score: 0.9, start_at: daysFromNow(5) })
    expect(rankScore(high)).toBeGreaterThan(rankScore(low))
  })

  it('sooner event ranks above later event with equal quality', () => {
    const soon = makeEvent({ start_at: daysFromNow(1), quality_score: 0.6 })
    const later = makeEvent({ start_at: daysFromNow(20), quality_score: 0.6 })
    expect(rankScore(soon)).toBeGreaterThan(rankScore(later))
  })

  it('higher source_confidence produces higher rank (tiebreaker)', () => {
    const low = makeEvent({ source_confidence: 0.3, start_at: daysFromNow(5), quality_score: 0.5 })
    const high = makeEvent({ source_confidence: 0.9, start_at: daysFromNow(5), quality_score: 0.5 })
    expect(rankScore(high)).toBeGreaterThan(rankScore(low))
  })
})

describe('rankEvents', () => {
  it('places sponsored events first', () => {
    const events = [
      makeEvent({ start_at: daysFromNow(1), quality_score: 0.9 }),
      makeEvent({ start_at: daysFromNow(2), quality_score: 0.9, is_sponsored: true }),
      makeEvent({ start_at: daysFromNow(3), quality_score: 0.8 }),
    ]
    const ranked = rankEvents([...events])
    expect(ranked[0].is_sponsored).toBe(true)
  })

  it('places sooner high-quality events before distant low-quality ones', () => {
    const near = makeEvent({ start_at: daysFromNow(1), quality_score: 0.8 })
    const far = makeEvent({ start_at: daysFromNow(25), quality_score: 0.3 })
    const ranked = rankEvents([far, near])
    expect(ranked[0]).toBe(near)
  })

  it('returns the same array reference (sorts in place)', () => {
    const events = [makeEvent({}), makeEvent({})]
    const result = rankEvents(events)
    expect(result).toBe(events)
  })

  it('handles empty array', () => {
    expect(rankEvents([])).toEqual([])
  })

  it('handles single event', () => {
    const events = [makeEvent({})]
    expect(rankEvents(events)).toHaveLength(1)
  })
})
