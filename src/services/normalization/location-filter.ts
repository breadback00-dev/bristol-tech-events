// BS postcodes cover Greater Bristol area.
const BRISTOL_POSTCODE_PREFIX = /^BS\d/i

const PLACE_FROM_CITY: Record<string, 'bristol' | 'bath' | 'cheltenham' | 'cardiff' | 'swindon' | 'newport'> = {
  bristol: 'bristol',
  bath: 'bath',
  cheltenham: 'cheltenham',
  cardiff: 'cardiff',
  swindon: 'swindon',
  newport: 'newport',
}

const PLACE_FROM_POSTCODE_PREFIX: Record<string, 'bristol' | 'bath' | 'cheltenham' | 'cardiff' | 'swindon' | 'newport'> = {
  BS: 'bristol',
  BA: 'bath',
  GL: 'cheltenham',
  CF: 'cardiff',
  SN: 'swindon',
  NP: 'newport',
}

const EXCLUDED_CITIES = new Set([
  'gloucester', 'exeter', 'taunton', 'salisbury', 'reading',
  'oxford', 'birmingham', 'london', 'online', 'virtual',
])

// Known Bristol venues — add to this list as new venues are discovered
const KNOWN_BRISTOL_VENUES = new Set([
  'engine shed',
  'setsquared bristol',
  'watershed',
  'arnolfini',
  'tobacco factory',
  'we the curious',
  'mshed',
  'ashton gate',
  'future space',
  'future space bristol',
  'pervasive media studio',
  'spike island',
  'bristol aquarium',
  'st george\'s bristol',
  'colston hall',
  'bristol beacon',
  'the station',
  'passenger shed',
  'origin workspace',
  'brave bold',
  'hereford house',
  'rengen house',
  'carpenter house',
  'science creates',
  'uwe bristol',
  'university of the west of england',
  'university of bristol',
  'bristol digital futures institute',
  'centre for innovation and entrepreneurship',
  'natwest entrepreneur accelerator bristol',
  'lloyds bank', // Bristol HQ
])

const BRISTOL_TEXT_SIGNALS = [
  /\bbristol\b/i,
  /\bbs[0-9]\b/i,
  /temple meads/i,
  /aztec west/i,
  /clifton/i,
  /redland/i,
  /bedminster/i,
  /southville/i,
  /stokes croft/i,
]

const NEAR_BRISTOL_TEXT_SIGNALS: Array<{
  place: 'bath' | 'cheltenham' | 'cardiff' | 'swindon' | 'newport'
  pattern: RegExp
}> = [
  { place: 'bath', pattern: /\bbath\b/i },
  { place: 'cheltenham', pattern: /\bcheltenham\b/i },
  { place: 'cardiff', pattern: /\bcardiff\b/i },
  { place: 'swindon', pattern: /\bswindon\b/i },
  { place: 'newport', pattern: /\bnewport\b/i },
]

export type GeoScope = 'bristol' | 'near_bristol'
export type GeoPlace = 'bristol' | 'bath' | 'cheltenham' | 'cardiff' | 'swindon' | 'newport'

export type LocationDecision =
  | { keep: true; confidence: 'high' | 'medium'; reason: string; geo_scope: GeoScope; geo_place: GeoPlace }
  | { keep: false; reason: string }

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function decideBristolLocation(event: {
  venue_city?: string | null
  venue_postcode?: string | null
  venue_name?: string | null
  title?: string | null
  description?: string | null
  is_online?: boolean | null
}): LocationDecision {
  const city = (event.venue_city ?? '').toLowerCase().trim()
  const postcode = (event.venue_postcode ?? '').toUpperCase().trim()
  const venueName = (event.venue_name ?? '').toLowerCase().trim()
  const title = event.title ?? ''
  const description = event.description ?? ''
  const searchText = `${title} ${description}`.toLowerCase()

  // Online events — exclude for now (no local relevance signal)
  if (event.is_online) {
    return { keep: false, reason: 'Online event — no Bristol location' }
  }

  const postcodePrefix = postcode.slice(0, 2)
  if (postcodePrefix in PLACE_FROM_POSTCODE_PREFIX) {
    const place = PLACE_FROM_POSTCODE_PREFIX[postcodePrefix]
    if (!place) {
      return { keep: false, reason: `Location "${postcode}" not in Bristol/Near Bristol target set` }
    }
    return {
      keep: true,
      confidence: 'high',
      geo_scope: place === 'bristol' ? 'bristol' : 'near_bristol',
      geo_place: place,
      reason: `${place} postcode: ${postcode}`,
    }
  }

  // Explicitly excluded cities.
  if (city && EXCLUDED_CITIES.has(city)) {
    return { keep: false, reason: `City "${city}" is not Bristol` }
  }

  if (city in PLACE_FROM_CITY) {
    const place = PLACE_FROM_CITY[city]
    if (!place) {
      return { keep: false, reason: `Location "${city}" not in Bristol/Near Bristol target set` }
    }
    return {
      keep: true,
      confidence: 'high',
      geo_scope: place === 'bristol' ? 'bristol' : 'near_bristol',
      geo_place: place,
      reason: `City field = ${city}`,
    }
  }

  if (postcode && BRISTOL_POSTCODE_PREFIX.test(postcode)) {
    return { keep: true, confidence: 'high', geo_scope: 'bristol', geo_place: 'bristol', reason: `Bristol postcode: ${postcode}` }
  }

  if (venueName) {
    for (const known of KNOWN_BRISTOL_VENUES) {
      const knownPattern = new RegExp(`(?:^|\\b)${escapeRegex(known)}(?:\\b|$)`, 'i')
      if (knownPattern.test(venueName)) {
        return {
          keep: true,
          confidence: 'high',
          geo_scope: 'bristol',
          geo_place: 'bristol',
          reason: `Known Bristol venue: ${event.venue_name}`,
        }
      }
    }
  }

  for (const signal of BRISTOL_TEXT_SIGNALS) {
    if (signal.test(title) || signal.test(searchText)) {
      return {
        keep: true,
        confidence: 'medium',
        geo_scope: 'bristol',
        geo_place: 'bristol',
        reason: `Bristol signal in text: "${signal.source}"`,
      }
    }
  }

  for (const signal of NEAR_BRISTOL_TEXT_SIGNALS) {
    if (signal.pattern.test(title) || signal.pattern.test(searchText)) {
      return {
        keep: true,
        confidence: 'medium',
        geo_scope: 'near_bristol',
        geo_place: signal.place,
        reason: `${signal.place} signal in text`,
      }
    }
  }

  if (!city && !postcode) {
    return { keep: false, reason: 'No location data and no Bristol/Near Bristol text signals' }
  }

  return { keep: false, reason: `Location "${city || postcode}" not in Bristol/Near Bristol target set` }
}
