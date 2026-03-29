import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { getEventByIdPrefix, extractIdPrefixFromSlug, buildEventSlug } from '@/src/lib/events-data'
import { SiteLayout } from '@/app/components/SiteLayout'

export const dynamic = 'force-dynamic'

const TAG_LABELS: Record<string, string> = {
  ai: 'AI',
  'deep-tech': 'Deep Tech',
  'green-tech': 'Green Tech',
  'creative-tech': 'Creative',
  fintech: 'FinTech',
  founder: 'Founder',
  meetup: 'Meetup',
  workshop: 'Workshop',
  conference: 'Conference',
  free: 'Free',
}

const TAG_COLOURS: Record<string, string> = {
  ai: 'bg-purple-100 text-purple-700 border-purple-200',
  'deep-tech': 'bg-blue-100 text-blue-700 border-blue-200',
  'green-tech': 'bg-green-100 text-green-700 border-green-200',
  'creative-tech': 'bg-pink-100 text-pink-700 border-pink-200',
  fintech: 'bg-amber-100 text-amber-700 border-amber-200',
  founder: 'bg-orange-100 text-orange-700 border-orange-200',
  workshop: 'bg-teal-100 text-teal-700 border-teal-200',
  conference: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  free: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  meetup: 'bg-gray-100 text-gray-600 border-gray-200',
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const idPrefix = extractIdPrefixFromSlug(slug)
  const event = await getEventByIdPrefix(idPrefix)

  if (!event) {
    return { title: 'Event not found — Bristol Tech Events' }
  }

  const description =
    event.short_description ??
    `${event.title} — a Bristol tech event on ${formatDate(event.start_at)}.`

  return {
    title: `${event.title} — Bristol Tech Events`,
    description,
    openGraph: {
      title: event.title,
      description,
      url: `https://bristoltechevents.co.uk/events/${buildEventSlug(event.title, event.id)}`,
      type: 'article',
    },
  }
}

export default async function EventDetailPage({ params }: Props) {
  const { slug } = await params
  const idPrefix = extractIdPrefixFromSlug(slug)
  const event = await getEventByIdPrefix(idPrefix)

  if (!event) notFound()

  const displayTags = event.tags.filter((t) => t !== 'meetup')
  const hasEndTime = !!event.end_at

  return (
    <SiteLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {/* Back */}
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-gray-400 hover:text-red-600 transition-colors mb-6"
        >
          ← All events
        </Link>

        <article className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          {/* Coloured top strip */}
          <div className="h-1.5 bg-linear-to-r from-red-600 to-blue-600" />

          <div className="p-6 sm:p-8">
            {/* Tags */}
            {displayTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-5">
                {event.is_free && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-emerald-100 text-emerald-700 border-emerald-200">
                    Free
                  </span>
                )}
                {displayTags.map((tag) => (
                  <span
                    key={tag}
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${TAG_COLOURS[tag] ?? 'bg-gray-100 text-gray-600 border-gray-200'}`}
                  >
                    {TAG_LABELS[tag] ?? tag}
                  </span>
                ))}
                {event.is_sponsored && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-amber-50 text-amber-600 border-amber-200">
                    Sponsored
                  </span>
                )}
              </div>
            )}

            {/* Title */}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 leading-tight mb-5">
              {event.title}
            </h1>

            {/* Date + time */}
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <div className="text-sm text-gray-700">
                <span className="font-semibold">{formatDate(event.start_at)}</span>
                <span className="text-gray-400 mx-1.5">·</span>
                <span>{formatTime(event.start_at)}</span>
                {hasEndTime && (
                  <span className="text-gray-400"> – {formatTime(event.end_at!)}</span>
                )}
              </div>
            </div>

            {/* Venue */}
            {event.venue_name && (
              <div className="flex items-start gap-2.5 mb-6">
                <div className="w-8 h-8 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="text-sm text-gray-700 pt-1.5">
                  <span className="font-semibold">{event.venue_name}</span>
                  {event.venue_address && <span className="text-gray-500">, {event.venue_address}</span>}
                  {event.venue_postcode && <span className="text-gray-500"> · {event.venue_postcode}</span>}
                  {event.venue_area && (
                    <span className="text-gray-400 text-xs block mt-0.5">{event.venue_area}</span>
                  )}
                </div>
              </div>
            )}

            {/* Description */}
            {(event.long_description ?? event.short_description) && (
              <div className="border-t border-gray-100 pt-6 mb-6">
                <p className="text-gray-700 leading-relaxed whitespace-pre-line text-sm">
                  {event.long_description ?? event.short_description}
                </p>
              </div>
            )}

            {/* Organizer */}
            {event.organizer_name && (
              <p className="text-sm text-gray-500 mb-6">
                Organised by{' '}
                {event.organizer_website ? (
                  <a
                    href={event.organizer_website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-700 font-semibold"
                  >
                    {event.organizer_name}
                  </a>
                ) : (
                  <span className="font-semibold text-gray-700">{event.organizer_name}</span>
                )}
              </p>
            )}

            {/* CTA */}
            {event.primary_ticket_url && (
              <div className="border-t border-gray-100 pt-6 flex items-center gap-4">
                <a
                  href={event.primary_ticket_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-bold px-6 py-3 rounded-xl transition-colors"
                >
                  Get tickets →
                </a>
                <span className="text-xs text-gray-400">Opens original event page</span>
              </div>
            )}
          </div>
        </article>
      </div>
    </SiteLayout>
  )
}
