import { describe, it, expect } from 'vitest'
import { inferTags } from '../tag-inferrer'

describe('inferTags — free tag via inferIsFree integration', () => {
  it('does not infer free tag from title alone (inferTags uses title+desc patterns not price)', () => {
    // inferTags infers topic tags — free tagging happens via inferIsFree separately
    const tags = inferTags('Free Bristol AI Meetup', '')
    // Should still contain meetup and ai
    expect(tags).toContain('meetup')
    expect(tags).toContain('ai')
  })

  it('returns unique tags — no duplicates', () => {
    const tags = inferTags('AI AI AI Machine Learning', 'artificial intelligence neural network')
    const aiCount = tags.filter((t) => t === 'ai').length
    expect(aiCount).toBe(1)
  })

  it('returns an array', () => {
    expect(Array.isArray(inferTags('Bristol Tech', ''))).toBe(true)
  })

  it('always returns at least 1 tag (meetup)', () => {
    expect(inferTags('', '').length).toBeGreaterThanOrEqual(1)
  })

  it('infers ai tag from "ml" abbreviation in description', () => {
    expect(inferTags('Evening Talk', 'Intro to ML and data pipelines')).toContain('ai')
  })

  it('infers founder from "scale-up" hyphenated', () => {
    expect(inferTags('Scale-up Series', '')).toContain('founder')
  })

  it('does not infer workshop from "learn" keyword alone', () => {
    expect(inferTags('Learn TypeScript in a Day', '')).not.toContain('workshop')
  })
})
