import { describe, expect, it } from 'vitest'
import { buildEventJsonLd, buildEventMetaDescription, buildEventCanonicalUrl } from '../event-detail'
import type { DetailEvent } from '../events-data'

function makeEvent(overrides: Partial<DetailEvent> = {}): DetailEvent {
  return {
    id: '11111111-1111-1111-1111-111111111111',
    title: 'Cardiff Cyber Breakfast',
    short_description: 'A practical cyber breakfast for founders.',
    long_description: null,
    start_at: '2026-05-07T08:00:00.000Z',
    end_at: '2026-05-07T09:30:00.000Z',
    timezone: 'Europe/London',
    venue_name: 'Sbarc',
    venue_postcode: 'CF24 4HQ',
    primary_ticket_url: 'https://example.com/tickets',
    is_sponsored: false,
    sponsor_expires_at: null,
    geo_scope: 'near_bristol',
    geo_place: 'cardiff',
    quality_score: 0.8,
    source_confidence: 0.85,
    tags: ['meetup', 'cyber', 'networking'],
    is_free: true,
    venue_address: 'Maindy Road',
    venue_area: null,
    organizer_name: 'Cyber Innovation Hub',
    organizer_website: 'https://example.com',
    ...overrides,
  }
}

describe('event-detail helpers', () => {
  it('builds a sensible fallback meta description', () => {
    const description = buildEventMetaDescription(makeEvent({ short_description: null }))
    expect(description).toContain('Cardiff Cyber Breakfast')
    expect(description).toContain('Near Bristol')
  })

  it('builds canonical URLs from the configured base URL', () => {
    expect(buildEventCanonicalUrl('cardiff-cyber-breakfast-uuid')).toContain('/events/cardiff-cyber-breakfast-uuid')
  })

  it('builds schema.org Event JSON-LD with location and offer details', () => {
    const event = makeEvent()
    const jsonLd = buildEventJsonLd(event, 'cardiff-cyber-breakfast-uuid')

    expect(jsonLd['@type']).toBe('Event')
    expect(jsonLd['name']).toBe(event.title)
    expect((jsonLd.location as { name: string }).name).toContain('Sbarc')
    expect((jsonLd.offers as { price: string }).price).toBe('0')
  })
})
