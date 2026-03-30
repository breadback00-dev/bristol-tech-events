import type { DetailEvent } from './events-data'

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://bristoltechevents.co.uk'

export const PLACE_LABELS: Record<DetailEvent['geo_place'], string> = {
  bristol: 'Bristol',
  bath: 'Bath',
  cheltenham: 'Cheltenham',
  cardiff: 'Cardiff',
  swindon: 'Swindon',
  newport: 'Newport',
}

export function formatEventDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/London',
  })
}

export function formatEventTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/London',
  })
}

export function buildEventCanonicalUrl(slug: string): string {
  return `${BASE_URL}/events/${slug}`
}

export function buildEventMetaDescription(event: DetailEvent): string {
  if (event.short_description) return event.short_description

  const placeLabel =
    event.geo_scope === 'near_bristol'
      ? `Near Bristol · ${PLACE_LABELS[event.geo_place]}`
      : 'Bristol'

  return `${event.title} — ${placeLabel} on ${formatEventDate(event.start_at)} at ${formatEventTime(event.start_at)}.`
}

export function buildEventJsonLd(event: DetailEvent, slug: string): Record<string, unknown> {
  const locationName = event.venue_name
    ? event.venue_address
      ? `${event.venue_name}, ${event.venue_address}`
      : event.venue_name
    : PLACE_LABELS[event.geo_place]

  const structured: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description: event.long_description ?? event.short_description ?? buildEventMetaDescription(event),
    startDate: event.start_at,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    url: buildEventCanonicalUrl(slug),
    location: {
      '@type': 'Place',
      name: locationName,
      address: {
        '@type': 'PostalAddress',
        addressLocality: PLACE_LABELS[event.geo_place],
        postalCode: event.venue_postcode ?? undefined,
        streetAddress: event.venue_address ?? undefined,
      },
    },
    organizer: event.organizer_name
      ? {
          '@type': 'Organization',
          name: event.organizer_name,
          url: event.organizer_website ?? undefined,
        }
      : undefined,
    offers: event.primary_ticket_url
      ? {
          '@type': 'Offer',
          url: event.primary_ticket_url,
          availability: 'https://schema.org/InStock',
          price: event.is_free ? '0' : undefined,
          priceCurrency: event.is_free ? 'GBP' : undefined,
        }
      : undefined,
    keywords: event.tags.join(', '),
  }

  if (event.end_at) {
    structured.endDate = event.end_at
  }

  return structured
}
