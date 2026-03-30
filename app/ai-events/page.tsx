import type { Metadata } from 'next'
import { getEventsByTag } from '@/src/lib/events-data'
import { SiteLayout } from '../components/SiteLayout'
import { EventList } from '../components/EventList'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Bristol AI Events & Machine Learning Meetups',
  description:
    'AI, machine learning, and data science events in Bristol — talks, workshops, and meetups for the AI community. Updated daily.',
  openGraph: {
    title: 'Bristol AI Events & Machine Learning Meetups',
    description: 'AI and machine learning events in Bristol for practitioners and enthusiasts.',
    url: 'https://bristoltechevents.co.uk/ai-events',
  },
}

export default async function AiEventsPage() {
  const events = await getEventsByTag('ai', 100)

  return (
    <SiteLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1 h-6 rounded-full bg-purple-600" />
            <h1 className="text-2xl font-extrabold text-gray-900">Bristol AI Events</h1>
          </div>
          <p className="text-sm text-gray-500 pl-3">
            AI, machine learning, LLM, MLOps, NLP, and data science events in Bristol
          </p>
          {events.length > 0 && (
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mt-3 pl-3">
              {events.length} AI event{events.length !== 1 ? 's' : ''} coming up
            </p>
          )}
        </div>

        <EventList
          events={events}
          emptyMessage="No AI events right now"
          emptyLink={{ href: '/', label: 'See all upcoming events →' }}
        />
      </div>
    </SiteLayout>
  )
}
