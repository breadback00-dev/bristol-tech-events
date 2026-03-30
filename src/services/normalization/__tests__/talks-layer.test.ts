import { describe, expect, it } from 'vitest'
import { detectTalksSignals } from '../talks-layer'

describe('detectTalksSignals', () => {
  it('marks clear panel and keynote formats as talks', () => {
    const result = detectTalksSignals(
      'Digital Futures Panel',
      'Join our keynote speakers for a Q&A on the future of AI'
    )

    expect(result.isTalksRelevant).toBe(true)
    expect(result.score).toBeGreaterThanOrEqual(3)
    expect(result.matchedSignals).toContain('core-talks')
  })

  it('marks seminar and webinar formats as talks', () => {
    const result = detectTalksSignals(
      'Technical Seminar Series',
      'A webinar with guest speakers and a deep dive into cloud infrastructure'
    )

    expect(result.isTalksRelevant).toBe(true)
    expect(result.matchedSignals.length).toBeGreaterThan(0)
  })

  it('can use source tags as talks evidence', () => {
    const result = detectTalksSignals(
      'Builders Evening',
      'A meetup for the community',
      ['panel']
    )

    expect(result.isTalksRelevant).toBe(true)
    expect(result.matchedSignals).toContain('core-talks')
  })

  it('does not mark a pure workshop as talks by default', () => {
    const result = detectTalksSignals(
      'Hands-on Python Workshop',
      'Learn by building a small app with guided exercises'
    )

    expect(result.isTalksRelevant).toBe(false)
    expect(result.score).toBe(0)
  })
})
