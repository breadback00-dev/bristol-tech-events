/**
 * Bristol location filter.
 * Determines whether a raw event belongs in Bristol Tech Events.
 *
 * Strategy (in order):
 * 1. Explicit city field = "Bristol" → keep
 * 2. Postcode starts with BS → keep
 * 3. Venue name matches known Bristol venues → keep
 * 4. Title/description contains Bristol → keep (with lower confidence)
 * 5. Anything else → discard
 */

// BS postcodes cover Greater Bristol area
const BRISTOL_POSTCODE_PREFIX = /^BS\d/i

// Non-Bristol cities that Eventbrite lumps into "Bristol" search
const EXCLUDED_CITIES = new Set([
  'cardiff', 'bath', 'cheltenham', 'gloucester', 'swindon',
  'newport', 'exeter', 'taunton', 'salisbury', 'reading',
  'oxford', 'birmingham', 'london', 'online', 'virtual',
])

// Postcodes that are definitely NOT Bristol
const EXCLUDED_POSTCODE_PREFIXES = ['CF', 'BA', 'GL', 'SN', 'NP', 'EX', 'TA', 'SP']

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

// Bristol-specific text signals in title/description
const BRISTOL_TEXT_SIGNALS = [
  /\bbristol\b/i,
  /\bbs[0-9]\b/i,       // BS1, BS8 etc in text
  /temple meads/i,
  /aztec west/i,
  /clifton/i,
  /redland/i,
  /bedminster/i,
  /southville/i,
  /stokes croft/i,
]

export type LocationDecision =
  | { keep: true; confidence: 'high' | 'medium'; reason: string }
  | { keep: false; reason: string }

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

  // Explicitly excluded postcode prefixes
  for (const prefix of EXCLUDED_POSTCODE_PREFIXES) {
    if (postcode.startsWith(prefix)) {
      return { keep: false, reason: `Postcode ${postcode} is not Bristol (${prefix} area)` }
    }
  }

  // Explicitly excluded cities
  if (city && EXCLUDED_CITIES.has(city)) {
    return { keep: false, reason: `City "${city}" is not Bristol` }
  }

  // City is explicitly Bristol
  if (city === 'bristol') {
    return { keep: true, confidence: 'high', reason: 'City field = Bristol' }
  }

  // Bristol postcode
  if (postcode && BRISTOL_POSTCODE_PREFIX.test(postcode)) {
    return { keep: true, confidence: 'high', reason: `Bristol postcode: ${postcode}` }
  }

  // Known Bristol venue
  if (venueName) {
    for (const known of KNOWN_BRISTOL_VENUES) {
      if (venueName.includes(known)) {
        return { keep: true, confidence: 'high', reason: `Known Bristol venue: ${event.venue_name}` }
      }
    }
  }

  // Bristol signal in title or description
  for (const signal of BRISTOL_TEXT_SIGNALS) {
    if (signal.test(title) || signal.test(searchText)) {
      return { keep: true, confidence: 'medium', reason: `Bristol signal in text: "${signal.source}"` }
    }
  }

  // No positive Bristol signal and no city/postcode to confirm
  if (!city && !postcode) {
    return { keep: false, reason: 'No location data and no Bristol text signals' }
  }

  return { keep: false, reason: `Location "${city || postcode}" not confirmed as Bristol` }
}
