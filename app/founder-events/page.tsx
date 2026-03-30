import type { Metadata } from 'next'
import { getEventsByTag } from '@/src/lib/events-data'
import { SiteLayout } from '../components/SiteLayout'
import { EventList } from '../components/EventList'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Bristol Founder Events & Startup Meetups',
  description:
    'Startup and founder events in Bristol — networking, pitch nights, accelerator demos, and entrepreneur meetups. Updated daily.',
  openGraph: {
    title: 'Bristol Founder Events & Startup Meetups',
    description: 'Startup networking and founder events in Bristol.',
    url: 'https://bristoltechevents.co.uk/founder-events',
  },
}

export default async function FounderEventsPage() {
  const events = await getEventsByTag('founder', 100)

  return (
    <SiteLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1 h-6 rounded-full bg-orange-500" />
            <h1 className="text-2xl font-extrabold text-gray-900">Bristol Founder Events</h1>
          </div>
          <p className="text-sm text-gray-500 pl-3">
            Startup networking, founder breakfasts, investor events, accelerators, and entrepreneur meetups in Bristol
          </p>
          {events.length > 0 && (
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mt-3 pl-3">
              {events.length} founder event{events.length !== 1 ? 's' : ''} coming up
            </p>
          )}
        </div>

        <EventList
          events={events}
          emptyMessage="No founder events right now"
          emptyLink={{ href: '/', label: 'See all upcoming events →' }}
        />
      </div>
    </SiteLayout>
  )
}
