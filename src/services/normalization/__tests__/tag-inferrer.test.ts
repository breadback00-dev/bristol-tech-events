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
    expect(inferTags('Computer Vision in Production', '')).toContain('ai')
    expect(inferTags('Prompt Engineering Lab', '')).toContain('ai')
  })

  it('infers deep-tech from quantum and aerospace', () => {
    expect(inferTags('Quantum Computing Symposium', '')).toContain('deep-tech')
    expect(inferTags('Aerospace Bristol Meetup', '')).toContain('deep-tech')
  })

  it('infers green-tech from sustainability signals', () => {
    expect(inferTags('Green Tech South West', '')).toContain('green-tech')
    expect(inferTags('Net Zero Innovation', '')).toContain('green-tech')
    expect(inferTags('Climate Tech Meetup', '')).toContain('green-tech')
    expect(inferTags('Waste to Worth', 'Repair, reuse and circular economy for Bristol')).toContain('green-tech')
    expect(inferTags('Carbon Capture Builders', '')).toContain('green-tech')
  })

  it('infers creative-tech from design and immersive signals', () => {
    expect(inferTags('UX Design Systems Meetup', '')).toContain('creative-tech')
    expect(inferTags('VR & Immersive Media Night', '')).toContain('creative-tech')
    expect(inferTags('Assistive Music Technology Workshop', '')).toContain('creative-tech')
  })

  it('infers blockchain from technical Web3 signals and excludes hype', () => {
    expect(inferTags('Ethereum Smart Contracts Workshop', '')).toContain('blockchain')
    expect(inferTags('Zero-Knowledge Rollup Deep Dive', '')).toContain('blockchain')
    expect(inferTags('Crypto Bull Run Night', 'Price prediction and passive income')).not.toContain('blockchain')
  })

  it('infers fintech from finance signals', () => {
    expect(inferTags('FinTech Bristol', '')).toContain('fintech')
    expect(inferTags('Payments Innovation Forum', '')).toContain('fintech')
  })

  it('infers founder from startup signals', () => {
    expect(inferTags('Startup Pitch Night', '')).toContain('founder')
    expect(inferTags('Founder Stories Bristol', '')).toContain('founder')
    expect(inferTags('Pitch to Investors', '')).toContain('founder')
    expect(inferTags('Investor Readiness Workshop', '')).toContain('founder')
    expect(inferTags('Pre-seed Founder Dinner', '')).toContain('founder')
  })

  it('infers workshop from hands-on signals', () => {
    expect(inferTags('Hands-on AI Workshop', '')).toContain('workshop')
    expect(inferTags('Python Bootcamp', '')).toContain('workshop')
    expect(inferTags('Bring Your Laptop React Lab', '')).toContain('workshop')
    expect(inferTags('Cloud Security Training', '')).toContain('workshop')
  })

  it('does not infer workshop from vague learning language alone', () => {
    expect(inferTags('Monthly Meetup', 'Come and learn what is happening in the Bristol scene')).not.toContain('workshop')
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

  it('infers networking from mixer/connect signals', () => {
    const tags = inferTags('Tech Morning Mixer', 'A networking event to connect the community')
    expect(tags).toContain('networking')
    expect(inferTags('End of Month Drinks', '')).toContain('networking')
    expect(inferTags('Community Co-working Breakfast', '')).toContain('networking')
  })

  it('infers cyber from cybersecurity signals', () => {
    const tags = inferTags('Cisco Certified Cybersecurity Support Technician', '')
    expect(tags).toContain('cyber')
    expect(inferTags('Zero Trust Roundtable', '')).toContain('cyber')
    expect(inferTags('Cloud Security Workshop', '')).toContain('cyber')
  })

  it('infers talks from panel and lecture signals', () => {
    const tags = inferTags('Digital Futures Panel', 'Join the lecture and Q&A')
    expect(tags).toContain('talks')
    expect(inferTags('Founder Stories Bristol', '')).toContain('talks')
    expect(inferTags('Technical Seminar Series', '')).toContain('talks')
  })

  it('infers hiring from employer and careers signals', () => {
    const tags = inferTags('Engineering Fast Track Event - STUDENT REGISTRATION', 'Meet employers hiring now')
    expect(tags).toContain('hiring')
  })

  it('infers awards from Sparkies and awards signals', () => {
    const tags = inferTags('The SPARKies 2026', '')
    expect(tags).toContain('awards')
  })
})

describe('bristol geo tagging', () => {
  it('does not infer bristol from text alone', () => {
    const tags = inferTags('Bristol Tech Meetup', '')
    expect(tags).not.toContain('bristol')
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
