import { describe, expect, it } from 'vitest'
import { detectCyberSignals } from '../cyber-layer'

describe('detectCyberSignals', () => {
  it('marks core cyber events as relevant', () => {
    const result = detectCyberSignals(
      'Bristol Cybersecurity Meetup',
      'A community event on infosec, threat intelligence and incident response'
    )

    expect(result.isCyberRelevant).toBe(true)
    expect(result.score).toBeGreaterThanOrEqual(3)
    expect(result.matchedSignals).toContain('core-cyber')
  })

  it('marks applied security topics as cyber relevant', () => {
    const result = detectCyberSignals(
      'OT Security Workshop',
      'Hands-on lab covering cloud security and vulnerability management'
    )

    expect(result.isCyberRelevant).toBe(true)
    expect(result.matchedSignals).toContain('applied-cyber')
  })

  it('can use source tags as cyber evidence', () => {
    const result = detectCyberSignals(
      'Builders Meetup',
      'An evening for practitioners',
      ['infosec']
    )

    expect(result.isCyberRelevant).toBe(true)
    expect(result.matchedSignals).toContain('core-cyber')
  })

  it('does not mark generic engineering or startup events as cyber', () => {
    const result = detectCyberSignals(
      'Engineering Community Night',
      'Meet local founders and software teams for drinks'
    )

    expect(result.isCyberRelevant).toBe(false)
    expect(result.score).toBe(0)
  })
})
