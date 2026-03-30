import { describe, expect, it } from 'vitest'
import { detectWorkshopSignals } from '../workshop-layer'

describe('detectWorkshopSignals', () => {
  it('marks hands-on practical sessions as workshops', () => {
    const result = detectWorkshopSignals(
      'Hands-on Python Workshop',
      'Bring your laptop for guided exercises and learn by building'
    )

    expect(result.isWorkshopRelevant).toBe(true)
    expect(result.score).toBeGreaterThanOrEqual(3)
    expect(result.matchedSignals).toContain('core-workshop')
  })

  it('marks training and tutorial formats as workshops', () => {
    const result = detectWorkshopSignals(
      'Cloud Security Training',
      'An interactive tutorial with practical exercises'
    )

    expect(result.isWorkshopRelevant).toBe(true)
    expect(result.matchedSignals.length).toBeGreaterThan(0)
  })

  it('does not treat a talk-like masterclass as a workshop on soft wording alone', () => {
    const result = detectWorkshopSignals(
      'AI Masterclass Panel',
      'Join expert speakers for a keynote and panel conversation'
    )

    expect(result.isWorkshopRelevant).toBe(false)
  })

  it('does not mark generic learn language alone as a workshop', () => {
    const result = detectWorkshopSignals(
      'Evening Meetup',
      'Come and learn about the latest startup tools'
    )

    expect(result.isWorkshopRelevant).toBe(false)
    expect(result.score).toBeLessThan(2)
  })
})
