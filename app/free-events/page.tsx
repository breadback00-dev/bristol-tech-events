import type { Metadata } from 'next'
import { getEventsByTag } from '@/src/lib/events-data'
import { SiteLayout } from '../components/SiteLayout'
import { EventList } from '../components/EventList'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Free Bristol Tech Events',
  description:
    'Free tech events in Bristol — meetups, workshops, and founder gatherings with no entry fee. Updated daily.',
  openGraph: {
    title: 'Free Bristol Tech Events',
    description: 'Free tech meetups and workshops in Bristol. No ticket cost.',
    url: 'https://bristoltechevents.co.uk/free-events',
  },
}

export default async function FreeEventsPage() {
  const events = await getEventsByTag('free', 100)

  return (
    <SiteLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1 h-6 rounded-full bg-emerald-500" />
            <h1 className="text-2xl font-extrabold text-gray-900">Free Bristol Tech Events</h1>
          </div>
          <p className="text-sm text-gray-500 pl-3">
            Tech meetups and workshops in Bristol with no entry fee
          </p>
          {events.length > 0 && (
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mt-3 pl-3">
              {events.length} free event{events.length !== 1 ? 's' : ''} coming up
            </p>
          )}
        </div>

        <EventList
          events={events}
          emptyMessage="No free events right now"
          emptyLink={{ href: '/', label: 'See all upcoming events →' }}
        />
      </div>
    </SiteLayout>
  )
}
