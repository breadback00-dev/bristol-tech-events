import { describe, it, expect } from 'vitest'
import { inferTags, inferIsFree } from '../tag-inferrer'

describe('inferTags', () => {
  it('always includes meetup as base tag', () => {
    expect(inferTags('Some Event', '')).toContain('meetup')
  })

  it('infers ai tag from title', () => {
    expect(inferTags('AI Workshop Bristol', '')).toContain('ai')
    expect(inferTags('Machine Learning Meetup', '')).toContain('ai')
    expect(inferTags('LLM Applications', '')).toContain('ai')
  })

  it('infers deep-tech from quantum and aerospace', () => {
    expect(inferTags('Quantum Computing Symposium', '')).toContain('deep-tech')
    expect(inferTags('Aerospace Bristol Meetup', '')).toContain('deep-tech')
  })

  it('infers green-tech from sustainability signals', () => {
    expect(inferTags('Green Tech South West', '')).toContain('green-tech')
    expect(inferTags('Net Zero Innovation', '')).toContain('green-tech')
    expect(inferTags('Climate Tech Meetup', '')).toContain('green-tech')
  })

  it('infers fintech from finance signals', () => {
    expect(inferTags('FinTech Bristol', '')).toContain('fintech')
    expect(inferTags('Payments Innovation Forum', '')).toContain('fintech')
  })

  it('infers founder from startup signals', () => {
    expect(inferTags('Startup Pitch Night', '')).toContain('founder')
    expect(inferTags('Founder Stories Bristol', '')).toContain('founder')
    expect(inferTags('Pitch to Investors', '')).toContain('founder')
  })

  it('infers workshop from hands-on signals', () => {
    expect(inferTags('Hands-on AI Workshop', '')).toContain('workshop')
    expect(inferTags('Python Bootcamp', '')).toContain('workshop')
  })

  it('infers conference from summit/festival signals', () => {
    expect(inferTags('Bristol Tech Summit', '')).toContain('conference')
    expect(inferTags('Digital Festival', '')).toContain('conference')
  })

  it('infers multiple tags when applicable', () => {
    const tags = inferTags('AI Startup Workshop Bristol', '')
    expect(tags).toContain('ai')
    expect(tags).toContain('founder')
    expect(tags).toContain('workshop')
  })

  it('infers from description when title has no signals', () => {
    const tags = inferTags('Monthly Meetup', 'Talks on machine learning and neural networks')
    expect(tags).toContain('ai')
  })

  it('returns only meetup for generic event with no signals', () => {
    const tags = inferTags('Monthly Social', 'Come join us for drinks')
    expect(tags).toEqual(['meetup'])
  })
})

describe('inferIsFree', () => {
  it('returns true from is_free boolean field', () => {
    expect(inferIsFree({ is_free: true })).toBe(true)
  })

  it('returns false from is_free boolean field', () => {
    expect(inferIsFree({ is_free: false })).toBe(false)
  })

  it('returns true when title contains "free"', () => {
    expect(inferIsFree({ title: 'Free AI Workshop Bristol' })).toBe(true)
  })

  it('returns true when description mentions free', () => {
    expect(inferIsFree({ description: 'This event is free to attend.' })).toBe(true)
  })

  it('returns null when no price signal exists', () => {
    expect(inferIsFree({ title: 'Tech Meetup', description: 'Join us.' })).toBeNull()
  })

  it('returns null when snapshot is empty', () => {
    expect(inferIsFree({})).toBeNull()
  })
})
