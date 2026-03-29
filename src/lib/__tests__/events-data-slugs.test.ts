import { describe, it, expect } from 'vitest'
import { buildEventSlug, extractIdPrefixFromSlug } from '../events-data'

describe('buildEventSlug', () => {
  it('builds a kebab-case slug with id prefix', () => {
    const slug = buildEventSlug('Bristol AI Meetup', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890')
    expect(slug).toBe('bristol-ai-meetup-a1b2c3d4')
  })

  it('strips non-alphanumeric characters', () => {
    const slug = buildEventSlug('AI & ML: Workshop!', 'abcd1234-0000-0000-0000-000000000000')
    expect(slug).toMatch(/^[a-z0-9-]+-abcd1234$/)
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
    const titlePart = slug.replace(/-abcd1234$/, '')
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

  it('always ends with the 8-char id prefix', () => {
    const slug = buildEventSlug('Some Event', 'xyz98765-0000-0000-0000-000000000000')
    expect(slug.endsWith('-xyz98765')).toBe(true)
  })
})

describe('extractIdPrefixFromSlug', () => {
  it('extracts the 8-char id prefix from the end of a slug', () => {
    expect(extractIdPrefixFromSlug('bristol-ai-meetup-a1b2c3d4')).toBe('a1b2c3d4')
  })

  it('handles slugs with no hyphens', () => {
    expect(extractIdPrefixFromSlug('a1b2c3d4')).toBe('a1b2c3d4')
  })

  it('handles slugs with many segments', () => {
    expect(extractIdPrefixFromSlug('a-b-c-d-e-f-idprefix')).toBe('idprefix')
  })

  it('returns empty string for empty input', () => {
    expect(extractIdPrefixFromSlug('')).toBe('')
  })
})
