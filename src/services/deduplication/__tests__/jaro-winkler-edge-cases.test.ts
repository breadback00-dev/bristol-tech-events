import { describe, it, expect } from 'vitest'
import { jaroWinkler } from '../tier2-fuzzy'

describe('jaroWinkler — edge cases', () => {
  it('handles single character strings', () => {
    expect(jaroWinkler('a', 'a')).toBe(1)
    expect(jaroWinkler('a', 'b')).toBeLessThan(1)
  })

  it('is not commutative but both directions > threshold for similar strings', () => {
    const ab = jaroWinkler('bristol ai meetup', 'bristol ai')
    const ba = jaroWinkler('bristol ai', 'bristol ai meetup')
    // Both should be > 0.7 (similar)
    expect(ab).toBeGreaterThan(0.7)
    expect(ba).toBeGreaterThan(0.7)
  })

  it('gives perfect score for identical strings of different lengths via same content', () => {
    expect(jaroWinkler('hello world', 'hello world')).toBe(1)
  })

  it('returns a value in [0, 1] for all inputs', () => {
    const pairs = [
      ['abc', 'xyz'],
      ['', 'abc'],
      ['abc', ''],
      ['test event', 'test event 2026'],
      ['a', 'abcdefgh'],
    ]
    for (const [a, b] of pairs) {
      const score = jaroWinkler(a, b)
      expect(score).toBeGreaterThanOrEqual(0)
      expect(score).toBeLessThanOrEqual(1)
    }
  })

  it('scores "Bristol Tech Meetup" vs "Bristol Tech Event" above 0.8', () => {
    expect(jaroWinkler('bristol tech meetup', 'bristol tech event')).toBeGreaterThan(0.8)
  })

  it('scores completely different strings below 0.7 (below dedupe threshold)', () => {
    expect(jaroWinkler('quantum computing symposium', 'evening yoga class')).toBeLessThan(0.7)
  })

  it('handles strings with numbers', () => {
    const score = jaroWinkler('bristol ai meetup 2026', 'bristol ai meetup 2025')
    expect(score).toBeGreaterThan(0.9)
  })

  it('handles strings with punctuation', () => {
    const score = jaroWinkler('ai workshop: hands-on', 'ai workshop hands on')
    expect(score).toBeGreaterThan(0.85)
  })
})

describe('jaroWinkler — prefix bonus', () => {
  it('gives higher score to strings sharing a 4-char prefix than non-sharing ones', () => {
    const withPrefix = jaroWinkler('abcd event one', 'abcd event two')
    const withoutPrefix = jaroWinkler('wxyz event one', 'abcd event two')
    expect(withPrefix).toBeGreaterThan(withoutPrefix)
  })

  it('caps prefix bonus at 4 characters', () => {
    // Both have 6-char common prefix — bonus should be same as 4-char cap
    const score4 = jaroWinkler('abcd extra', 'abcd extra different')
    const score6 = jaroWinkler('abcdef extra', 'abcdef extra different')
    // Both get max prefix bonus — scores should be comparable
    expect(Math.abs(score4 - score6)).toBeLessThan(0.15)
  })
})
