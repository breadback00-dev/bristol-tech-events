import { describe, expect, it } from 'vitest'
import { detectNetworkingSignals } from '../networking-layer'

describe('detectNetworkingSignals', () => {
  it('marks clear networking events as relevant', () => {
    const result = detectNetworkingSignals(
      'Tech Morning Mixer',
      'A networking event to connect the Bristol tech community'
    )

    expect(result.isNetworkingRelevant).toBe(true)
    expect(result.score).toBeGreaterThanOrEqual(3)
    expect(result.matchedSignals).toContain('core-networking')
  })

  it('marks drinks and community meetup formats as networking', () => {
    const result = detectNetworkingSignals(
      'End of Month Drinks',
      'Join us for community drinks, collaboration and co-working conversations'
    )

    expect(result.isNetworkingRelevant).toBe(true)
    expect(result.matchedSignals.length).toBeGreaterThan(0)
  })

  it('can use source tags as networking evidence', () => {
    const result = detectNetworkingSignals(
      'Builders Evening',
      'A meetup for local operators',
      ['mixer']
    )

    expect(result.isNetworkingRelevant).toBe(true)
    expect(result.matchedSignals).toContain('core-networking')
  })

  it('does not mark generic talks as networking by default', () => {
    const result = detectNetworkingSignals(
      'AI Panel Night',
      'An evening of talks and Q&A on model evaluation'
    )

    expect(result.isNetworkingRelevant).toBe(false)
    expect(result.score).toBe(0)
  })
})
