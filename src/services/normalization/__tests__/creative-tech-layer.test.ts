import { describe, expect, it } from 'vitest'
import { detectCreativeTechSignals } from '../creative-tech-layer'

describe('detectCreativeTechSignals', () => {
  it('marks design and immersive events as creative-tech', () => {
    const result = detectCreativeTechSignals(
      'UX Design Systems Meetup',
      'An immersive evening on product design and user experience'
    )

    expect(result.isCreativeTechRelevant).toBe(true)
    expect(result.score).toBeGreaterThanOrEqual(3)
    expect(result.matchedSignals).toContain('core-creative-tech')
  })

  it('marks digital arts and media-tech events as creative-tech', () => {
    const result = detectCreativeTechSignals(
      'Assistive Music Technology Workshop',
      'Creative coding, digital arts and interactive media for makers'
    )

    expect(result.isCreativeTechRelevant).toBe(true)
    expect(result.matchedSignals.length).toBeGreaterThan(0)
  })

  it('can use source tags as creative-tech evidence', () => {
    const result = detectCreativeTechSignals(
      'Builders Meetup',
      'A community event',
      ['immersive']
    )

    expect(result.isCreativeTechRelevant).toBe(true)
    expect(result.matchedSignals).toContain('core-creative-tech')
  })

  it('does not mark generic business or software events as creative-tech', () => {
    const result = detectCreativeTechSignals(
      'Founder Breakfast',
      'A networking event for software startups and investors'
    )

    expect(result.isCreativeTechRelevant).toBe(false)
    expect(result.score).toBe(0)
  })
})
