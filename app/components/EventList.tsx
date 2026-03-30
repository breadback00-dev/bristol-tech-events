import Link from 'next/link'
import type { Route } from 'next'
import type { PublicEvent } from '@/src/lib/events-data'
import { buildEventSlug } from '@/src/lib/events-data'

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
  bristol: 'Bristol',
  networking: 'Networking',
  talks: 'Talks',
  cyber: 'Cyber',
  blockchain: 'Blockchain',
  hiring: 'Hiring',
  awards: 'Awards',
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
  bristol: 'bg-red-100 text-red-700 border-red-200',
  meetup: 'bg-gray-100 text-gray-600 border-gray-200',
  networking: 'bg-cyan-100 text-cyan-700 border-cyan-200',
  talks: 'bg-violet-100 text-violet-700 border-violet-200',
  cyber: 'bg-slate-100 text-slate-700 border-slate-200',
  blockchain: 'bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200',
  hiring: 'bg-lime-100 text-lime-700 border-lime-200',
  awards: 'bg-yellow-100 text-yellow-800 border-yellow-200',
}

const PLACE_LABELS: Record<PublicEvent['geo_place'], string> = {
  bristol: 'Bristol',
  bath: 'Bath',
  cheltenham: 'Cheltenham',
  cardiff: 'Cardiff',
  swindon: 'Swindon',
  newport: 'Newport',
}

function DateChip({ iso }: { iso: string }) {
  const d = new Date(iso)
  const day = d.toLocaleDateString('en-GB', { weekday: 'short' })
  const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return (
    <p className="text-xs font-medium text-gray-500 mb-2">
      <span className="text-gray-400">{day}</span>{' '}
      <span className="text-gray-700 font-semibold">{date}</span>
      <span className="mx-1.5 text-gray-300">·</span>
      {time}
    </p>
  )
}

interface Props {
  events: PublicEvent[]
  emptyMessage?: string
  emptyLink?: { href: Route; label: string }
}

export function EventList({ events, emptyMessage = 'No upcoming events', emptyLink }: Props) {
  if (events.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-400 font-medium">{emptyMessage}</p>
        {emptyLink && (
          <p className="text-sm mt-2">
            <Link href={emptyLink.href} className="text-blue-600 hover:text-blue-700 font-medium">
              {emptyLink.label}
            </Link>
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {events.map((event) => {
        const displayTags = event.tags.filter((t) => t !== 'meetup')
        const slug = buildEventSlug(event.title, event.id)

        return (
          <article
            key={event.id}
            className="bg-white rounded-xl border border-gray-200 p-5 hover:border-gray-300 hover:shadow-md transition-all group"
          >
            <DateChip iso={event.start_at} />

            <h2 className="text-base font-bold text-gray-900 leading-snug mb-2">
              <Link
                href={`/events/${slug}`}
                className="hover:text-red-600 transition-colors"
              >
                {event.title}
              </Link>
            </h2>

            {event.short_description && (
              <p className="text-sm text-gray-500 line-clamp-2 mb-3 leading-relaxed">
                {event.short_description}
              </p>
            )}

            {event.venue_name && (
              <p className="text-xs text-gray-400 mb-3 flex items-center gap-1">
                <svg className="w-3 h-3 shrink-0 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                </svg>
                <span>{event.venue_name}{event.venue_postcode ? ` · ${event.venue_postcode}` : ''}</span>
              </p>
            )}

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex flex-wrap gap-1.5">
                {event.geo_scope === 'near_bristol' && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border bg-sky-50 text-sky-700 border-sky-200">
                    Near Bristol · {PLACE_LABELS[event.geo_place]}
                  </span>
                )}
                {event.is_free && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border bg-emerald-100 text-emerald-700 border-emerald-200">
                    Free
                  </span>
                )}
                {displayTags.map((tag) => (
                  <span
                    key={tag}
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${TAG_COLOURS[tag] ?? 'bg-gray-100 text-gray-600 border-gray-200'}`}
                  >
                    {TAG_LABELS[tag] ?? tag}
                  </span>
                ))}
                {event.is_sponsored && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border bg-amber-50 text-amber-600 border-amber-200">
                    Sponsored
                  </span>
                )}
              </div>

              {event.primary_ticket_url && (
                <a
                  href={event.primary_ticket_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
                >
                  Get tickets →
                </a>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}
