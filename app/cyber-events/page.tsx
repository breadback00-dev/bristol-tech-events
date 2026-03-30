import type { Metadata } from 'next'
import { getEventsByTag } from '@/src/lib/events-data'
import { SiteLayout } from '../components/SiteLayout'
import { EventList } from '../components/EventList'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Bristol Cyber Events & Security Meetups',
  description:
    'Cybersecurity, infosec, OT security, and cloud security events in Bristol and near Bristol. Updated daily.',
  openGraph: {
    title: 'Bristol Cyber Events & Security Meetups',
    description: 'Cybersecurity and information security events for the Bristol community.',
    url: 'https://bristoltechevents.co.uk/cyber-events',
  },
}

export default async function CyberEventsPage() {
  const events = await getEventsByTag('cyber', 100)

  return (
    <SiteLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1 h-6 rounded-full bg-slate-700" />
            <h1 className="text-2xl font-extrabold text-gray-900">Bristol Cyber Events</h1>
          </div>
          <p className="text-sm text-gray-500 pl-3">
            Cybersecurity, infosec, OT security, cloud security, and security meetups in Bristol
          </p>
          {events.length > 0 && (
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mt-3 pl-3">
              {events.length} cyber event{events.length !== 1 ? 's' : ''} coming up
            </p>
          )}
        </div>

        <EventList
          events={events}
          emptyMessage="No cyber events right now"
          emptyLink={{ href: '/', label: 'See all upcoming events →' }}
        />
      </div>
    </SiteLayout>
  )
}
