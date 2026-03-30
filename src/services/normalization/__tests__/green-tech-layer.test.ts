import { describe, expect, it } from 'vitest'
import { detectGreenTechSignals } from '../green-tech-layer'

describe('detectGreenTechSignals', () => {
  it('marks clear climate and net-zero events as green-tech', () => {
    const result = detectGreenTechSignals(
      'Net Zero Innovation Forum',
      'A climate tech evening on decarbonisation and carbon capture'
    )

    expect(result.isGreenTechRelevant).toBe(true)
    expect(result.score).toBeGreaterThanOrEqual(3)
    expect(result.matchedSignals).toContain('core-green-tech')
  })

  it('marks circular economy and reuse events as green-tech', () => {
    const result = detectGreenTechSignals(
      'Waste to Worth',
      'Repair, sharing, reuse and circular economy practices for Bristol communities'
    )

    expect(result.isGreenTechRelevant).toBe(true)
    expect(result.matchedSignals.length).toBeGreaterThan(0)
  })

  it('can use source tags as green-tech evidence', () => {
    const result = detectGreenTechSignals(
      'Builders Meetup',
      'A community event for operators',
      ['sustainability']
    )

    expect(result.isGreenTechRelevant).toBe(true)
    expect(result.matchedSignals).toContain('sustainability-systems')
  })

  it('does not mark generic innovation events as green-tech', () => {
    const result = detectGreenTechSignals(
      'Innovation Breakfast',
      'A session on future product strategy and startup growth'
    )

    expect(result.isGreenTechRelevant).toBe(false)
    expect(result.score).toBe(0)
  })
})
