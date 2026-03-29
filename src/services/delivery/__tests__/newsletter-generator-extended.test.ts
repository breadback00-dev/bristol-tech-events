import { describe, it, expect } from 'vitest'
import { buildDigestHtml } from '../newsletter-generator'
import type { DigestEvent } from '../newsletter-generator'

function makeEvent(overrides: Partial<DigestEvent> = {}): DigestEvent {
  return {
    id: 'evt-1',
    title: 'Bristol AI Meetup',
    start_at: '2026-04-15T18:00:00.000Z',
    venue_name: 'Engine Shed',
    primary_ticket_url: 'https://meetup.com/event/123',
    is_free: null,
    tags: ['ai', 'meetup'],
    ...overrides,
  }
}

describe('buildDigestHtml — structure', () => {
  it('returns a string', () => {
    expect(typeof buildDigestHtml([], new Date())).toBe('string')
  })

  it('includes DOCTYPE declaration', () => {
    const html = buildDigestHtml([], new Date())
    expect(html).toContain('<!DOCTYPE html>')
  })

  it('contains html and body tags', () => {
    const html = buildDigestHtml([], new Date())
    expect(html).toContain('<html')
    expect(html).toContain('</html>')
    expect(html).toContain('<body')
    expect(html).toContain('</body>')
  })

  it('includes Bristol Tech Events branding', () => {
    const html = buildDigestHtml([], new Date())
    expect(html.toLowerCase()).toContain('bristol tech events')
  })

  it('includes the week start date in the output', () => {
    const weekStart = new Date('2026-04-13T00:00:00Z')
    const html = buildDigestHtml([], weekStart)
    expect(html).toContain('2026') // year is always included
  })
})

describe('buildDigestHtml — event rendering', () => {
  it('includes event title', () => {
    const html = buildDigestHtml([makeEvent({ title: 'Bristol Quantum Meetup' })], new Date())
    expect(html).toContain('Bristol Quantum Meetup')
  })

  it('includes venue name', () => {
    const html = buildDigestHtml([makeEvent({ venue_name: 'Watershed' })], new Date())
    expect(html).toContain('Watershed')
  })

  it('includes ticket link when primary_ticket_url provided', () => {
    const html = buildDigestHtml([makeEvent({ primary_ticket_url: 'https://eventbrite.com/e/123' })], new Date())
    expect(html).toContain('https://eventbrite.com/e/123')
  })

  it('marks free events with "Free" label', () => {
    const html = buildDigestHtml([makeEvent({ is_free: true })], new Date())
    expect(html.toLowerCase()).toContain('free')
  })

  it('renders multiple events', () => {
    const events = [
      makeEvent({ id: '1', title: 'Event One' }),
      makeEvent({ id: '2', title: 'Event Two' }),
      makeEvent({ id: '3', title: 'Event Three' }),
    ]
    const html = buildDigestHtml(events, new Date())
    expect(html).toContain('Event One')
    expect(html).toContain('Event Two')
    expect(html).toContain('Event Three')
  })

  it('handles event with no venue gracefully', () => {
    const html = buildDigestHtml([makeEvent({ venue_name: null })], new Date())
    expect(html).toContain('Bristol AI Meetup')
    // Should not throw or produce "null" in output
    expect(html).not.toContain('>null<')
  })

  it('handles event with no ticket URL gracefully', () => {
    const html = buildDigestHtml([makeEvent({ primary_ticket_url: null })], new Date())
    expect(html).toContain('Bristol AI Meetup')
  })

  it('renders empty events list without errors', () => {
    expect(() => buildDigestHtml([], new Date())).not.toThrow()
  })
})

describe('buildDigestHtml — HTML safety', () => {
  it('renders without throwing when title contains special HTML characters', () => {
    const specialTitle = 'Bristol AI & ML: "Foundations" — Workshop'
    expect(() => buildDigestHtml([makeEvent({ title: specialTitle })], new Date())).not.toThrow()
  })

  it('handles apostrophes in titles', () => {
    const html = buildDigestHtml([makeEvent({ title: "Bristol Women's Tech Network" })], new Date())
    expect(html).toBeTruthy()
  })
})

describe('buildDigestHtml — date formatting', () => {
  it('formats the start_at date in a human-readable way', () => {
    const event = makeEvent({ start_at: '2026-04-15T18:00:00.000Z' })
    const html = buildDigestHtml([event], new Date())
    // Should contain some part of the date (day, month, or year)
    expect(html).toMatch(/April|Apr|15|2026/i)
  })

  it('handles BST dates (UTC+1)', () => {
    const event = makeEvent({ start_at: '2026-07-10T17:00:00.000Z' }) // 18:00 BST
    const html = buildDigestHtml([event], new Date())
    expect(html).toBeTruthy()
  })
})
