import { describe, expect, it } from 'vitest'
import { detectAiSignals } from '../ai-layer'

describe('detectAiSignals', () => {
  it('marks core AI events as relevant', () => {
    const result = detectAiSignals(
      'Bristol AI Builders',
      'A meetup about LLM apps and generative AI workflows'
    )

    expect(result.isAiRelevant).toBe(true)
    expect(result.score).toBeGreaterThanOrEqual(3)
    expect(result.matchedSignals).toContain('core-ai')
  })

  it('marks applied AI topics as relevant even without the letters AI in the title', () => {
    const result = detectAiSignals(
      'Computer Vision in Production',
      'A practical evening on MLOps, NLP and prompt engineering'
    )

    expect(result.isAiRelevant).toBe(true)
    expect(result.matchedSignals).toContain('applied-ai')
  })

  it('does not mark generic data or startup events as AI by default', () => {
    const result = detectAiSignals(
      'Founder Breakfast',
      'A community networking session for startup operators and investors'
    )

    expect(result.isAiRelevant).toBe(false)
    expect(result.score).toBe(0)
  })

  it('can use source tags as supporting AI evidence', () => {
    const result = detectAiSignals(
      'Builders Meetup',
      'A product night for the Bristol tech community',
      ['generative-ai']
    )

    expect(result.isAiRelevant).toBe(true)
    expect(result.matchedSignals).toContain('core-ai')
  })
})
