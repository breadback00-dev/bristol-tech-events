import Link from 'next/link'
import type { Route } from 'next'
import type { PublicEvent } from '@/src/lib/events-data'
import type { FeedScope } from '@/src/lib/events-data'
import { buildEventSlug } from '@/src/lib/events-data'
import { getCalendarMonth, shiftCalendarMonth } from '@/src/lib/calendar-utils'

interface Props {
  events: PublicEvent[]
  tag: string | undefined
  scope: FeedScope
  monthParam: string | undefined
}

const PLACE_LABELS: Record<PublicEvent['geo_place'], string> = {
  bristol: 'Bristol',
  bath: 'Bath',
  cheltenham: 'Cheltenham',
  cardiff: 'Cardiff',
  swindon: 'Swindon',
  newport: 'Newport',
}

function buildMonthHref(month: string, scope: FeedScope, tag?: string): Route {
  const params = new URLSearchParams()
  params.set('view', 'calendar')
  params.set('month', month)
  if (scope !== 'bristol') params.set('scope', scope)
  if (tag) params.set('tag', tag)
  return `/?${params.toString()}` as Route
}

export function CalendarView({ events, tag, scope, monthParam }: Props) {
  const month = getCalendarMonth(monthParam)
  const daysInMonth = new Date(month.year, month.monthIndex + 1, 0).getDate()
  const startWeekday = new Date(month.year, month.monthIndex, 1).getDay()
  const eventMap = new Map<number, PublicEvent[]>()
  const todayLondon = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())

  for (const event of events) {
    const d = new Date(event.start_at)
    const day = new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      timeZone: 'Europe/London',
    }).format(d)
    const dayNum = Number(day)
    if (!eventMap.has(dayNum)) eventMap.set(dayNum, [])
    eventMap.get(dayNum)?.push(event)
  }

  for (const [, dayEvents] of eventMap) {
    dayEvents.sort((a, b) => a.start_at.localeCompare(b.start_at))
  }

  const cells: Array<number | null> = []
  for (let i = 0; i < startWeekday; i++) cells.push(null)
  for (let day = 1; day <= daysInMonth; day++) cells.push(day)

  if (events.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 bg-stone-50 px-6 py-12 text-center">
        <h2 className="text-xl font-extrabold text-gray-900 mb-2">{month.label}</h2>
        <p className="text-sm text-gray-500 max-w-md mx-auto">
          No events match this month yet{tag ? ` for "${tag}"` : ''}. Try another month, switch back to list view, or broaden the feed scope.
        </p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-4">
        <Link
          href={buildMonthHref(shiftCalendarMonth(month, -1), scope, tag)}
          className="text-sm font-semibold text-gray-500 hover:text-gray-800 transition-colors"
        >
          ← Prev
        </Link>
        <div className="text-center">
          <h2 className="text-xl font-extrabold text-gray-900">{month.label}</h2>
          <p className="text-xs text-gray-500 uppercase tracking-wide">Calendar view</p>
        </div>
        <Link
          href={buildMonthHref(shiftCalendarMonth(month, 1), scope, tag)}
          className="text-sm font-semibold text-gray-500 hover:text-gray-800 transition-colors"
        >
          Next →
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mb-4">
        <span className="inline-flex items-center gap-1 rounded-full border border-red-100 bg-red-50 px-2 py-1 font-medium text-red-700">
          <span className="h-2 w-2 rounded-full bg-red-500" />
          Busy day count
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-sky-100 bg-sky-50 px-2 py-1 font-medium text-sky-700">
          Near Bristol events show their place
        </span>
        {tag && (
          <span className="inline-flex items-center rounded-full border border-gray-200 bg-white px-2 py-1 font-medium text-gray-600">
            Filtered by {tag}
          </span>
        )}
      </div>

      <div className="grid grid-cols-7 gap-2 mb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} className="text-xs font-semibold text-gray-400 uppercase tracking-wide px-2 py-1">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
        {cells.map((day, index) => {
          if (day === null) {
            return <div key={`empty-${index}`} className="hidden sm:block min-h-36 rounded-xl bg-transparent" />
          }

          const dayEvents = eventMap.get(day) ?? []
          const paddedDay = String(day).padStart(2, '0')
          const currentCellDate = `${paddedDay}/${String(month.monthIndex + 1).padStart(2, '0')}/${month.year}`
          const isToday = currentCellDate === todayLondon

          return (
            <div
              key={day}
              className={`min-h-36 rounded-xl border bg-white p-3 shadow-sm ${
                isToday ? 'border-red-300 ring-1 ring-red-200' : 'border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-sm font-extrabold ${isToday ? 'text-red-700' : 'text-gray-900'}`}>
                  {day}
                </span>
                {dayEvents.length > 0 && (
                  <span className="text-[10px] font-semibold text-red-600 bg-red-50 border border-red-100 rounded-full px-1.5 py-0.5">
                    {dayEvents.length}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {dayEvents.length === 0 ? (
                  <p className="text-xs text-gray-300">No events</p>
                ) : (
                  <>
                    {dayEvents.slice(0, 3).map((event) => (
                      <Link
                        key={event.id}
                        href={`/events/${buildEventSlug(event.title, event.id)}`}
                        className="block rounded-lg border border-gray-100 bg-stone-50 px-2.5 py-2 hover:border-red-200 hover:bg-red-50 transition-colors"
                      >
                        <p className="text-[11px] font-semibold text-gray-500 mb-1">
                          {new Date(event.start_at).toLocaleTimeString('en-GB', {
                            hour: '2-digit',
                            minute: '2-digit',
                            timeZone: 'Europe/London',
                          })}
                        </p>
                        <p className="text-xs font-bold text-gray-900 line-clamp-2">{event.title}</p>
                        {event.geo_scope === 'near_bristol' && (
                          <p className="text-[11px] text-sky-700 mt-1">Near Bristol · {PLACE_LABELS[event.geo_place]}</p>
                        )}
                      </Link>
                    ))}
                    {dayEvents.length > 3 && (
                      <details className="rounded-lg border border-gray-100 bg-white px-2.5 py-2">
                        <summary className="cursor-pointer text-[11px] font-semibold text-gray-500">
                          +{dayEvents.length - 3} more event{dayEvents.length - 3 !== 1 ? 's' : ''}
                        </summary>
                        <div className="mt-2 space-y-2">
                          {dayEvents.slice(3).map((event) => (
                            <Link
                              key={event.id}
                              href={`/events/${buildEventSlug(event.title, event.id)}`}
                              className="block rounded-lg border border-gray-100 bg-stone-50 px-2 py-2 hover:border-red-200 hover:bg-red-50 transition-colors"
                            >
                              <p className="text-[11px] font-semibold text-gray-500 mb-1">
                                {new Date(event.start_at).toLocaleTimeString('en-GB', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  timeZone: 'Europe/London',
                                })}
                              </p>
                              <p className="text-xs font-bold text-gray-900 line-clamp-2">{event.title}</p>
                            </Link>
                          ))}
                        </div>
                      </details>
                    )}
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
