import { describe, it, expect } from 'vitest'
import { proximityScore, rankScore, rankEvents } from '../ranking'

function daysFromNow(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

function event(start_at: string, quality_score = 0.5, source_confidence = 0.5, is_sponsored = false) {
  return { start_at, quality_score, source_confidence, is_sponsored, sponsor_expires_at: null as string | null }
}

describe('rankEvents — large lists', () => {
  it('correctly ranks 20 events by proximity', () => {
    const events = Array.from({ length: 20 }, (_, i) =>
      event(daysFromNow(i + 1), 0.5, 0.5)
    )
    const ranked = rankEvents([...events].reverse()) // feed in reverse order
    // First ranked should be the soonest
    expect(new Date(ranked[0].start_at) < new Date(ranked[1].start_at)).toBe(true)
  })

  it('multiple sponsored events all appear before non-sponsored', () => {
    const sponsored = [
      event(daysFromNow(10), 0.3, 0.3, true),
      event(daysFromNow(20), 0.3, 0.3, true),
    ]
    const organic = [
      event(daysFromNow(1), 1.0, 1.0, false),
      event(daysFromNow(2), 1.0, 1.0, false),
      event(daysFromNow(3), 1.0, 1.0, false),
    ]
    const ranked = rankEvents([...organic, ...sponsored])
    expect(ranked[0].is_sponsored).toBe(true)
    expect(ranked[1].is_sponsored).toBe(true)
    expect(ranked[2].is_sponsored).toBe(false)
  })

  it('source_confidence breaks ties between same-day same-quality events', () => {
    const low = event(daysFromNow(5), 0.6, 0.3)
    const high = event(daysFromNow(5), 0.6, 0.9)
    const ranked = rankEvents([low, high])
    expect(ranked[0].source_confidence).toBe(0.9)
  })

  it('expired sponsored events lose sponsored boost', () => {
    const expiredSponsored = {
      ...event(daysFromNow(8), 0.5, 0.5, true),
      sponsor_expires_at: daysFromNow(-1),
    }
    const organicSooner = event(daysFromNow(1), 0.6, 0.6, false)
    const ranked = rankEvents([expiredSponsored, organicSooner])
    expect(ranked[0].is_sponsored).toBe(false)
  })
})

describe('rankScore — boundary values', () => {
  it('score is 0 for event with all-zero fields starting far in future', () => {
    const e = event(daysFromNow(180), 0, 0)
    expect(rankScore(e)).toBeCloseTo(0, 2)
  })

  it('two events with same inputs produce identical scores', () => {
    const start = daysFromNow(5)
    const a = event(start, 0.7, 0.8)
    const b = event(start, 0.7, 0.8)
    expect(rankScore(a)).toBeCloseTo(rankScore(b), 8)
  })
})

describe('proximityScore — specific values', () => {
  it('score at day 0 is 1.0', () => {
    expect(proximityScore(new Date().toISOString())).toBeCloseTo(1.0, 1)
  })

  it('score at day 14 is approximately e^-2', () => {
    expect(proximityScore(daysFromNow(14))).toBeCloseTo(Math.exp(-2), 1)
  })

  it('score at day 21 is approximately e^-3', () => {
    expect(proximityScore(daysFromNow(21))).toBeCloseTo(Math.exp(-3), 1)
  })
})
