import { Suspense } from 'react'
import { getUpcomingEvents, getEventsByTag } from '@/src/lib/events-data'
import { SiteLayout } from './components/SiteLayout'
import { EventList } from './components/EventList'
import { TagFilter } from './components/TagFilter'
import { NewsletterSignup } from './components/NewsletterSignup'

export const dynamic = 'force-dynamic'

interface HomePageProps {
  searchParams: Promise<{ tag?: string }>
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const { tag } = await searchParams
  const events = tag ? await getEventsByTag(tag, 50) : await getUpcomingEvents(50)

  return (
    <SiteLayout>
      {/* Hero */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight leading-tight mb-3">
            Bristol Tech Events
          </h1>
          <p className="text-gray-500 text-base sm:text-lg max-w-xl leading-relaxed">
            The cleanest feed of Bristol&apos;s tech scene —{' '}
            <span className="text-gray-700 font-medium">meetups, workshops, founder nights</span>
            {' '}and more. Updated daily.
          </p>

          {/* Quick links */}
          <div className="flex flex-wrap gap-2 mt-5">
            {[
              { href: '/this-week', label: '📅 This week' },
              { href: '/free-events', label: '🎟 Free events' },
              { href: '/ai-events', label: '🤖 AI' },
              { href: '/founder-events', label: '🚀 Founders' },
            ].map(({ href, label }) => (
              <a
                key={href}
                href={href}
                className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-stone-50 border border-gray-200 text-gray-600 hover:border-red-600 hover:text-red-600 transition-colors"
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Events */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {/* Tag filter */}
        <Suspense>
          <TagFilter />
        </Suspense>

        {events.length > 0 && (
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-4">
            {events.length} upcoming event{events.length !== 1 ? 's' : ''}
            {tag ? ` tagged "${tag}"` : ''}
          </p>
        )}

        <EventList
          events={events}
          emptyMessage={tag ? `No upcoming ${tag} events` : 'No upcoming events'}
          emptyLink={{ href: '/', label: 'Clear filter' }}
        />
      </section>

      {/* Newsletter */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-12">
        <NewsletterSignup />
      </section>
    </SiteLayout>
  )
}
