import type { Metadata } from 'next'
import { getUpcomingEvents } from '@/src/lib/events-data'
import { SiteLayout } from '../components/SiteLayout'
import { EventList } from '../components/EventList'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Bristol Tech Events This Week',
  description:
    'Bristol tech meetups, workshops, and founder events happening this week. Updated daily.',
  openGraph: {
    title: 'Bristol Tech Events This Week',
    description: 'Bristol tech meetups, workshops, and founder events happening this week.',
    url: 'https://bristoltechevents.co.uk/this-week',
  },
}

function getWeekEnd(): Date {
  const end = new Date()
  end.setDate(end.getDate() + 7)
  end.setHours(23, 59, 59, 999)
  return end
}

export default async function ThisWeekPage() {
  const allEvents = await getUpcomingEvents(200)
  const end = getWeekEnd()
  const events = allEvents.filter((e) => new Date(e.start_at) <= end)

  return (
    <SiteLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1 h-6 rounded-full bg-red-600" />
            <h1 className="text-2xl font-extrabold text-gray-900">This Week in Bristol Tech</h1>
          </div>
          <p className="text-sm text-gray-500 pl-3">
            Tech meetups and founder events happening in the next 7 days
          </p>
          {events.length > 0 && (
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mt-3 pl-3">
              {events.length} event{events.length !== 1 ? 's' : ''} this week
            </p>
          )}
        </div>

        <EventList
          events={events}
          emptyMessage="No events this week"
          emptyLink={{ href: '/', label: 'See all upcoming events →' }}
        />
      </div>
    </SiteLayout>
  )
}
