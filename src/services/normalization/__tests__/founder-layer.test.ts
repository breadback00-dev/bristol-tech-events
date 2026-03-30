import { describe, expect, it } from 'vitest'
import { detectFounderSignals } from '../founder-layer'

describe('detectFounderSignals', () => {
  it('marks core founder events as relevant', () => {
    const result = detectFounderSignals(
      'Bristol Founder Breakfast',
      'A startup meetup for founders, co-founders and investors'
    )

    expect(result.isFounderRelevant).toBe(true)
    expect(result.score).toBeGreaterThanOrEqual(3)
    expect(result.matchedSignals).toContain('core-founder')
  })

  it('marks accelerator and investor-readiness events as relevant', () => {
    const result = detectFounderSignals(
      'Investor Readiness Workshop',
      'Practical support for accelerator teams preparing for demo day'
    )

    expect(result.isFounderRelevant).toBe(true)
    expect(result.matchedSignals).toContain('growth-founder')
  })

  it('can use source tags as founder evidence', () => {
    const result = detectFounderSignals(
      'Builders Meetup',
      'Community event for ambitious operators',
      ['founders']
    )

    expect(result.isFounderRelevant).toBe(true)
    expect(result.matchedSignals).toContain('core-founder')
  })

  it('does not mark generic business networking as founder by default', () => {
    const result = detectFounderSignals(
      'Business Networking Evening',
      'Join local professionals for drinks and community updates'
    )

    expect(result.isFounderRelevant).toBe(false)
    expect(result.score).toBe(0)
  })
})
