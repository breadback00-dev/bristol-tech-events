import type { Metadata } from 'next'
import { getEventsByTag } from '@/src/lib/events-data'
import { SiteLayout } from '../components/SiteLayout'
import { EventList } from '../components/EventList'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Bristol Talks, Panels & Speaker Events',
  description:
    'Talks, panels, keynotes, seminars, and speaker-led events in Bristol and near Bristol. Updated daily.',
  openGraph: {
    title: 'Bristol Talks, Panels & Speaker Events',
    description: 'Talks and speaker-led events for the Bristol tech community.',
    url: 'https://bristoltechevents.co.uk/talks-events',
  },
}

export default async function TalksEventsPage() {
  const events = await getEventsByTag('talks', 100)

  return (
    <SiteLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1 h-6 rounded-full bg-violet-600" />
            <h1 className="text-2xl font-extrabold text-gray-900">Bristol Talks & Panels</h1>
          </div>
          <p className="text-sm text-gray-500 pl-3">
            Talks, panels, keynotes, speaker sessions, and seminar-style events in Bristol
          </p>
          {events.length > 0 && (
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mt-3 pl-3">
              {events.length} talks event{events.length !== 1 ? 's' : ''} coming up
            </p>
          )}
        </div>

        <EventList
          events={events}
          emptyMessage="No talks events right now"
          emptyLink={{ href: '/', label: 'See all upcoming events →' }}
        />
      </div>
    </SiteLayout>
  )
}
