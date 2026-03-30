import { describe, it, expect } from 'vitest'
import { decideBristolLocation } from '../location-filter'

type Input = Parameters<typeof decideBristolLocation>[0]

function keep(input: Input) {
  return decideBristolLocation(input).keep
}

function confidence(input: Input) {
  return decideBristolLocation(input).confidence
}

describe('decideBristolLocation — explicit city field', () => {
  it('keeps events with city=Bristol (exact)', () => {
    expect(keep({ venue_city: 'Bristol', venue_postcode: null, venue_name: null, title: null, description: null, is_online: null })).toBe(true)
  })

  it('keeps events with city=bristol (lowercase)', () => {
    expect(keep({ venue_city: 'bristol', venue_postcode: null, venue_name: null, title: null, description: null, is_online: null })).toBe(true)
  })

  it('keeps events with city=BRISTOL (uppercase)', () => {
    expect(keep({ venue_city: 'BRISTOL', venue_postcode: null, venue_name: null, title: null, description: null, is_online: null })).toBe(true)
  })

  it('rejects events with city=London', () => {
    expect(keep({ venue_city: 'London', venue_postcode: null, venue_name: null, title: null, description: null, is_online: null })).toBe(false)
  })

  it('keeps events with city=Cardiff as near_bristol', () => {
    const r = decideBristolLocation({ venue_city: 'Cardiff', venue_postcode: null, venue_name: null, title: null, description: null, is_online: null })
    expect(r.keep).toBe(true)
    if (r.keep) expect(r.geo_place).toBe('cardiff')
  })

  it('keeps events with city=Bath as near_bristol', () => {
    const r = decideBristolLocation({ venue_city: 'Bath', venue_postcode: null, venue_name: null, title: null, description: null, is_online: null })
    expect(r.keep).toBe(true)
    if (r.keep) expect(r.geo_place).toBe('bath')
  })

  it('rejects events with city=Oxford', () => {
    expect(keep({ venue_city: 'Oxford', venue_postcode: null, venue_name: null, title: null, description: null, is_online: null })).toBe(false)
  })

  it('rejects online events', () => {
    expect(keep({ venue_city: 'Online', venue_postcode: null, venue_name: null, title: null, description: null, is_online: null })).toBe(false)
  })
})

describe('decideBristolLocation — postcode matching', () => {
  it('keeps BS1 postcode', () => {
    expect(keep({ venue_city: null, venue_postcode: 'BS1 6QH', venue_name: null, title: null, description: null, is_online: null })).toBe(true)
  })

  it('keeps BS2 postcode', () => {
    expect(keep({ venue_city: null, venue_postcode: 'BS2 0JB', venue_name: null, title: null, description: null, is_online: null })).toBe(true)
  })

  it('keeps BS16 postcode (North Bristol)', () => {
    expect(keep({ venue_city: null, venue_postcode: 'BS16 1TH', venue_name: null, title: null, description: null, is_online: null })).toBe(true)
  })

  it('keeps CF postcode (Cardiff)', () => {
    const r = decideBristolLocation({ venue_city: null, venue_postcode: 'CF10 3AT', venue_name: null, title: null, description: null, is_online: null })
    expect(r.keep).toBe(true)
    if (r.keep) expect(r.geo_place).toBe('cardiff')
  })

  it('keeps BA postcode (Bath)', () => {
    const r = decideBristolLocation({ venue_city: null, venue_postcode: 'BA1 1LZ', venue_name: null, title: null, description: null, is_online: null })
    expect(r.keep).toBe(true)
    if (r.keep) expect(r.geo_place).toBe('bath')
  })

  it('keeps GL postcode (Cheltenham area)', () => {
    const r = decideBristolLocation({ venue_city: null, venue_postcode: 'GL1 2AA', venue_name: null, title: null, description: null, is_online: null })
    expect(r.keep).toBe(true)
    if (r.keep) expect(r.geo_place).toBe('cheltenham')
  })

  it('keeps NP postcode (Newport) as near_bristol', () => {
    const r = decideBristolLocation({ venue_city: null, venue_postcode: 'NP20 1ST', venue_name: null, title: null, description: null, is_online: null })
    expect(r.keep).toBe(true)
    if (r.keep) expect(r.geo_place).toBe('newport')
  })

  it('returns high confidence for Bristol postcode', () => {
    expect(confidence({ venue_city: null, venue_postcode: 'BS1 6QH', venue_name: null, title: null, description: null, is_online: null })).toBe('high')
  })
})

describe('decideBristolLocation — known venue matching', () => {
  it('keeps Engine Shed venue', () => {
    expect(keep({ venue_city: null, venue_postcode: null, venue_name: 'Engine Shed', title: null, description: null, is_online: null })).toBe(true)
  })

  it('keeps SETsquared Bristol venue', () => {
    expect(keep({ venue_city: null, venue_postcode: null, venue_name: 'SETsquared Bristol', title: null, description: null, is_online: null })).toBe(true)
  })

  it('keeps Watershed venue', () => {
    expect(keep({ venue_city: null, venue_postcode: null, venue_name: 'Watershed', title: null, description: null, is_online: null })).toBe(true)
  })

  it('is case-insensitive for known venues', () => {
    expect(keep({ venue_city: null, venue_postcode: null, venue_name: 'engine shed', title: null, description: null, is_online: null })).toBe(true)
  })
})

describe('decideBristolLocation — title/description heuristic', () => {
  it('keeps events with "Bristol" in title', () => {
    expect(keep({ venue_city: null, venue_postcode: null, venue_name: null, title: 'Bristol AI Meetup', description: null, is_online: null })).toBe(true)
  })

  it('keeps events with "Bristol" in description', () => {
    expect(keep({ venue_city: null, venue_postcode: null, venue_name: null, title: 'Tech Night', description: 'Join us in Bristol for this event', is_online: null })).toBe(true)
  })

  it('returns medium confidence for title-only match', () => {
    expect(confidence({ venue_city: null, venue_postcode: null, venue_name: null, title: 'Bristol AI Meetup', description: null, is_online: null })).toBe('medium')
  })

  it('rejects events with no Bristol signal at all', () => {
    expect(keep({ venue_city: null, venue_postcode: null, venue_name: null, title: 'Generic Tech Meetup', description: 'Come and learn things', is_online: null })).toBe(false)
  })
})

describe('decideBristolLocation — is_online flag', () => {
  it('rejects online-only events even with Bristol in title', () => {
    expect(keep({ venue_city: null, venue_postcode: null, venue_name: null, title: 'Bristol Tech (Online)', description: null, is_online: true })).toBe(false)
  })

  it('keeps events where is_online is false and Bristol postcode present', () => {
    expect(keep({ venue_city: null, venue_postcode: 'BS1 4AA', venue_name: null, title: null, description: null, is_online: false })).toBe(true)
  })
})

describe('decideBristolLocation — all null fields', () => {
  it('rejects events with all null fields', () => {
    expect(keep({ venue_city: null, venue_postcode: null, venue_name: null, title: null, description: null, is_online: null })).toBe(false)
  })
})
