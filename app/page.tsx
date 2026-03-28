import Link from 'next/link'
import { getUpcomingEvents } from '@/src/lib/events-data'

export const dynamic = 'force-dynamic'

const TAG_LABELS: Record<string, string> = {
  'ai': 'AI',
  'deep-tech': 'Deep Tech',
  'green-tech': 'Green Tech',
  'creative-tech': 'Creative',
  'fintech': 'FinTech',
  'founder': 'Founder',
  'meetup': 'Meetup',
  'workshop': 'Workshop',
  'conference': 'Conference',
  'free': 'Free',
}

const TAG_COLOURS: Record<string, string> = {
  'ai': 'bg-purple-100 text-purple-700',
  'deep-tech': 'bg-blue-100 text-blue-700',
  'green-tech': 'bg-green-100 text-green-700',
  'creative-tech': 'bg-pink-100 text-pink-700',
  'fintech': 'bg-yellow-100 text-yellow-700',
  'founder': 'bg-orange-100 text-orange-700',
  'workshop': 'bg-teal-100 text-teal-700',
  'conference': 'bg-indigo-100 text-indigo-700',
  'free': 'bg-emerald-100 text-emerald-700',
  'meetup': 'bg-gray-100 text-gray-600',
}

function formatEventDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  })
}

function formatEventTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit', minute: '2-digit',
  })
}

function EventCard({ event }: { event: Awaited<ReturnType<typeof getUpcomingEvents>>[number] }) {
  const displayTags = event.tags.filter((t) => t !== 'meetup')

  return (
    <article className="bg-white border border-gray-200 rounded-xl p-5 hover:border-gray-300 hover:shadow-sm transition-all">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Date + time */}
          <p className="text-xs font-medium text-gray-500 mb-1.5">
            {formatEventDate(event.start_at)} · {formatEventTime(event.start_at)}
          </p>

          {/* Title */}
          <h2 className="text-base font-semibold text-gray-900 leading-snug mb-2">
            {event.title}
          </h2>

          {/* Description */}
          {event.short_description && (
            <p className="text-sm text-gray-600 line-clamp-2 mb-3">
              {event.short_description}
            </p>
          )}

          {/* Venue */}
          {event.venue_name && (
            <p className="text-xs text-gray-500 mb-3">
              📍 {event.venue_name}{event.venue_postcode ? ` · ${event.venue_postcode}` : ''}
            </p>
          )}

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5">
            {event.is_free && (
              <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                Free
              </span>
            )}
            {displayTags.map((tag) => (
              <span
                key={tag}
                className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${TAG_COLOURS[tag] ?? 'bg-gray-100 text-gray-600'}`}
              >
                {TAG_LABELS[tag] ?? tag}
              </span>
            ))}
          </div>
        </div>

        {/* Sponsored badge */}
        {event.is_sponsored && (
          <span className="shrink-0 text-xs text-gray-400 border border-gray-200 rounded px-1.5 py-0.5">
            Sponsored
          </span>
        )}
      </div>

      {/* CTA */}
      {event.primary_ticket_url && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <a
            href={event.primary_ticket_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            Get tickets →
          </a>
        </div>
      )}
    </article>
  )
}

export default async function HomePage() {
  const events = await getUpcomingEvents(50)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Bristol Tech Events</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                The cleanest feed of Bristol tech meetups and founder events
              </p>
            </div>
            <Link
              href="/admin"
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              Admin
            </Link>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-3xl mx-auto px-4 py-8">
        {events.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-lg font-medium">No upcoming events</p>
            <p className="text-sm mt-1">Check back soon — we ingest daily.</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-500 mb-6">
              {events.length} upcoming events
            </p>
            <div className="space-y-4">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-16 py-8">
        <div className="max-w-3xl mx-auto px-4 text-center text-xs text-gray-400">
          <p>Bristol Tech Events · Updated daily · All events link to original sources</p>
        </div>
      </footer>
    </div>
  )
}
