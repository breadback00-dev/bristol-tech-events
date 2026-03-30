import { describe, it, expect } from 'vitest'
import { decideBristolLocation } from '../location-filter'

describe('decideBristolLocation', () => {
  describe('explicit Bristol city', () => {
    it('keeps event with city = Bristol', () => {
      const r = decideBristolLocation({ venue_city: 'Bristol' })
      expect(r.keep).toBe(true)
      if (r.keep) expect(r.confidence).toBe('high')
    })

    it('keeps event with city = bristol (lowercase)', () => {
      const r = decideBristolLocation({ venue_city: 'bristol' })
      expect(r.keep).toBe(true)
    })
  })

  describe('Bristol postcodes', () => {
    it('keeps BS1 postcode', () => {
      const r = decideBristolLocation({ venue_postcode: 'BS1 6QH' })
      expect(r.keep).toBe(true)
      if (r.keep) expect(r.confidence).toBe('high')
    })

    it('keeps BS8 postcode', () => {
      const r = decideBristolLocation({ venue_postcode: 'BS8 1TH' })
      expect(r.keep).toBe(true)
    })

    it('keeps BS32 postcode (Aztec West)', () => {
      const r = decideBristolLocation({ venue_postcode: 'BS32 4AQ' })
      expect(r.keep).toBe(true)
    })

    it('keeps lowercase bs postcode', () => {
      const r = decideBristolLocation({ venue_postcode: 'bs1 4nj' })
      expect(r.keep).toBe(true)
    })
  })

  describe('near Bristol cities', () => {
    it('keeps Cardiff as near_bristol', () => {
      const r = decideBristolLocation({ venue_city: 'Cardiff' })
      expect(r.keep).toBe(true)
      if (r.keep) expect(r.geo_place).toBe('cardiff')
    })

    it('keeps Bath as near_bristol', () => {
      const r = decideBristolLocation({ venue_city: 'Bath' })
      expect(r.keep).toBe(true)
      if (r.keep) expect(r.geo_place).toBe('bath')
    })

    it('keeps Cheltenham as near_bristol', () => {
      const r = decideBristolLocation({ venue_city: 'Cheltenham' })
      expect(r.keep).toBe(true)
      if (r.keep) expect(r.geo_place).toBe('cheltenham')
    })

    it('keeps Swindon as near_bristol', () => {
      const r = decideBristolLocation({ venue_city: 'Swindon' })
      expect(r.keep).toBe(true)
      if (r.keep) expect(r.geo_place).toBe('swindon')
    })

    it('discards Online events', () => {
      const r = decideBristolLocation({ is_online: true })
      expect(r.keep).toBe(false)
    })
  })

  describe('near Bristol postcodes', () => {
    it('keeps CF postcode (Cardiff)', () => {
      const r = decideBristolLocation({ venue_postcode: 'CF10 3AQ' })
      expect(r.keep).toBe(true)
      if (r.keep) expect(r.geo_place).toBe('cardiff')
    })

    it('keeps BA postcode (Bath)', () => {
      const r = decideBristolLocation({ venue_postcode: 'BA1 1LZ' })
      expect(r.keep).toBe(true)
      if (r.keep) expect(r.geo_place).toBe('bath')
    })

    it('keeps GL postcode (Cheltenham area)', () => {
      const r = decideBristolLocation({ venue_postcode: 'GL50 1PB' })
      expect(r.keep).toBe(true)
      if (r.keep) expect(r.geo_place).toBe('cheltenham')
    })

    it('keeps SN postcode (Swindon)', () => {
      const r = decideBristolLocation({ venue_postcode: 'SN1 5DG' })
      expect(r.keep).toBe(true)
      if (r.keep) expect(r.geo_place).toBe('swindon')
    })
  })

  describe('known Bristol venues', () => {
    it('keeps Engine Shed', () => {
      const r = decideBristolLocation({ venue_name: 'Engine Shed' })
      expect(r.keep).toBe(true)
      if (r.keep) expect(r.confidence).toBe('high')
    })

    it('keeps SETsquared Bristol', () => {
      const r = decideBristolLocation({ venue_name: 'SETsquared Bristol' })
      expect(r.keep).toBe(true)
    })

    it('keeps Watershed', () => {
      const r = decideBristolLocation({ venue_name: 'Watershed' })
      expect(r.keep).toBe(true)
    })

    it('keeps University of Bristol', () => {
      const r = decideBristolLocation({ venue_name: 'University of Bristol' })
      expect(r.keep).toBe(true)
    })

    it('keeps Future Space Bristol', () => {
      const r = decideBristolLocation({ venue_name: 'Future Space Bristol' })
      expect(r.keep).toBe(true)
    })

    it('does not treat Swansea Tramshed Tech as a Bristol venue', () => {
      const r = decideBristolLocation({
        venue_city: 'Swansea',
        venue_postcode: 'SA1 1NE',
        venue_name: 'Tramshed Tech',
        title: 'Free Coworking Day',
        description: 'Experience coworking at Tramshed Tech Palace Swansea.',
      })
      expect(r.keep).toBe(false)
    })
  })

  describe('text signals', () => {
    it('keeps event with Bristol in title', () => {
      const r = decideBristolLocation({ title: 'AI Startups @ Bristol' })
      expect(r.keep).toBe(true)
      if (r.keep) expect(r.confidence).toBe('medium')
    })

    it('keeps event with Temple Meads in title', () => {
      const r = decideBristolLocation({ title: 'AI Start Ups @ Temple Meads' })
      expect(r.keep).toBe(true)
    })

    it('keeps event with Bristol in description', () => {
      const r = decideBristolLocation({
        description: 'Join us for a tech event in Bristol city centre.',
      })
      expect(r.keep).toBe(true)
    })

    it('does not keep event with no Bristol signals', () => {
      const r = decideBristolLocation({
        title: 'Tech Conference',
        description: 'A great tech event.',
        venue_city: 'Manchester',
      })
      expect(r.keep).toBe(false)
    })
  })

  describe('edge cases', () => {
    it('discards event with no location data at all', () => {
      const r = decideBristolLocation({})
      expect(r.keep).toBe(false)
    })

    it('discards event with empty strings', () => {
      const r = decideBristolLocation({
        venue_city: '',
        venue_postcode: '',
        venue_name: '',
        title: '',
        description: '',
      })
      expect(r.keep).toBe(false)
    })

    it('postcode classifier takes priority over text signal', () => {
      const r = decideBristolLocation({
        venue_postcode: 'CF10 3AQ',
        title: 'Bristol Tech Event in Cardiff',
      })
      expect(r.keep).toBe(true)
      if (r.keep) expect(r.geo_place).toBe('cardiff')
    })
  })
})
