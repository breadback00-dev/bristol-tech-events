import { describe, it, expect } from 'vitest'
import { buildEventSlug, extractEventIdFromSlug } from '../events-data'

describe('buildEventSlug', () => {
  it('builds a kebab-case slug with full UUID suffix', () => {
    const slug = buildEventSlug('Bristol AI Meetup', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890')
    expect(slug).toBe('bristol-ai-meetup-a1b2c3d4-e5f6-7890-abcd-ef1234567890')
  })

  it('strips non-alphanumeric characters', () => {
    const slug = buildEventSlug('AI & ML: Workshop!', 'abcd1234-0000-0000-0000-000000000000')
    expect(slug).toMatch(/^[a-z0-9-]+-abcd1234-0000-0000-0000-000000000000$/)
    expect(slug).not.toContain('&')
    expect(slug).not.toContain(':')
    expect(slug).not.toContain('!')
  })

  it('collapses multiple hyphens', () => {
    const slug = buildEventSlug('Bristol -- Tech', 'abcd1234-0000-0000-0000-000000000000')
    expect(slug).not.toContain('--')
  })

  it('truncates long titles to 60 chars before the id suffix', () => {
    const longTitle = 'a'.repeat(80)
    const slug = buildEventSlug(longTitle, 'abcd1234-0000-0000-0000-000000000000')
    const titlePart = slug.replace(/-abcd1234-0000-0000-0000-000000000000$/, '')
    expect(titlePart.length).toBeLessThanOrEqual(60)
  })

  it('strips leading/trailing hyphens from title part', () => {
    const slug = buildEventSlug('-Event Title-', 'abcd1234-0000-0000-0000-000000000000')
    expect(slug).not.toMatch(/^-/)
    expect(slug).not.toMatch(/-{2,}/)
  })

  it('lowercases the title', () => {
    const slug = buildEventSlug('BRISTOL TECH', 'abcd1234-0000-0000-0000-000000000000')
    expect(slug).toMatch(/^bristol-tech-/)
  })

  it('always ends with the full UUID', () => {
    const slug = buildEventSlug('Some Event', 'xyz98765-0000-0000-0000-000000000000')
    expect(slug.endsWith('-xyz98765-0000-0000-0000-000000000000')).toBe(true)
  })
})

describe('extractEventIdFromSlug', () => {
  it('extracts the UUID from the end of a slug', () => {
    expect(extractEventIdFromSlug('bristol-ai-meetup-a1b2c3d4-e5f6-7890-abcd-ef1234567890')).toBe(
      'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
    )
  })

  it('returns null for non-UUID suffix', () => {
    expect(extractEventIdFromSlug('bristol-ai-meetup-a1b2c3d4')).toBeNull()
  })

  it('extracts UUID from slugs with many segments', () => {
    expect(
      extractEventIdFromSlug('a-b-c-d-e-f-01234567-89ab-cdef-0123-456789abcdef')
    ).toBe('01234567-89ab-cdef-0123-456789abcdef')
  })

  it('returns empty string for empty input', () => {
    expect(extractEventIdFromSlug('')).toBeNull()
  })
})
