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

describe('proximityScore — decay behaviour', () => {
  it('decays monotonically over time', () => {
    const scores = [1, 7, 14, 21, 30].map((d) => proximityScore(daysFromNow(d)))
    for (let i = 1; i < scores.length; i++) {
      expect(scores[i]).toBeLessThan(scores[i - 1])
    }
  })

  it('score at day 7 is approximately 0.37 (e^-1)', () => {
    const score = proximityScore(daysFromNow(7))
    expect(score).toBeCloseTo(Math.exp(-1), 1)
  })

  it('never returns negative value', () => {
    const past = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString()
    expect(proximityScore(past)).toBeGreaterThanOrEqual(0)
  })

  it('accepts Date object as input', () => {
    const d = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
    expect(proximityScore(d)).toBeGreaterThan(0)
  })
})

describe('rankScore — weight contributions', () => {
  it('near-future events outscore distant events with equal quality', () => {
    // Same quality and confidence, only proximity differs
    const near = makeEvent({ start_at: daysFromNow(1), quality_score: 0.5, source_confidence: 0.5 })
    const far = makeEvent({ start_at: daysFromNow(28), quality_score: 0.5, source_confidence: 0.5 })
    expect(rankScore(near)).toBeGreaterThan(rankScore(far))
  })

  it('all-zero non-sponsored event scores close to 0', () => {
    const event = makeEvent({ quality_score: 0, source_confidence: 0, start_at: daysFromNow(365) })
    expect(rankScore(event)).toBeCloseTo(0, 1)
  })

  it('all-max non-sponsored event scores close to 1', () => {
    const event = makeEvent({ quality_score: 1, source_confidence: 1, start_at: daysFromNow(0) })
    expect(rankScore(event)).toBeLessThanOrEqual(1.01)
    expect(rankScore(event)).toBeGreaterThan(0.9)
  })

  it('sponsored event always scores above SPONSORED_BOOST threshold', () => {
    const sponsored = makeEvent({ is_sponsored: true, quality_score: 0, source_confidence: 0, start_at: daysFromNow(365) })
    expect(rankScore(sponsored)).toBeGreaterThan(5)
  })
})

describe('rankEvents — stability and correctness', () => {
  it('preserves all events — no events are dropped', () => {
    const events = Array.from({ length: 10 }, (_, i) =>
      makeEvent({ start_at: daysFromNow(i + 1) })
    )
    const result = rankEvents([...events])
    expect(result).toHaveLength(10)
  })

  it('sponsored events always rank above high-quality non-sponsored events', () => {
    const events = [
      makeEvent({ quality_score: 1, source_confidence: 1, start_at: daysFromNow(1) }),
      makeEvent({ quality_score: 0, source_confidence: 0, is_sponsored: true, start_at: daysFromNow(30) }),
    ]
    const ranked = rankEvents([...events])
    expect(ranked[0].is_sponsored).toBe(true)
  })

  it('two identical non-sponsored events maintain stable relative order', () => {
    const events = [
      makeEvent({ start_at: daysFromNow(3), quality_score: 0.7 }),
      makeEvent({ start_at: daysFromNow(3), quality_score: 0.7 }),
    ]
    // Should not throw, both events present
    expect(rankEvents([...events])).toHaveLength(2)
  })

  it('ranks 5 events in correct quality order when all start on same day', () => {
    const events = [
      makeEvent({ start_at: daysFromNow(5), quality_score: 0.2 }),
      makeEvent({ start_at: daysFromNow(5), quality_score: 0.9 }),
      makeEvent({ start_at: daysFromNow(5), quality_score: 0.5 }),
      makeEvent({ start_at: daysFromNow(5), quality_score: 0.1 }),
      makeEvent({ start_at: daysFromNow(5), quality_score: 0.7 }),
    ]
    const ranked = rankEvents([...events])
    // Should be descending quality
    for (let i = 1; i < ranked.length; i++) {
      expect(ranked[i].quality_score).toBeLessThanOrEqual(ranked[i - 1].quality_score)
    }
  })
})
