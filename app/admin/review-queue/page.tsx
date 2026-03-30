import Link from 'next/link'
import { getPendingReviewItems, getReviewQueueStats } from '@/src/lib/review-queue-data'
import { approveReviewItem, rejectReviewItem } from './actions'
import { requireAdminPage } from '@/src/lib/admin-auth'

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/London',
  }).format(new Date(iso))
}

export default async function ReviewQueuePage() {
  await requireAdminPage()

  const [items, stats] = await Promise.all([
    getPendingReviewItems(50),
    getReviewQueueStats(),
  ])

  return (
    <div className="min-h-screen bg-gray-950 font-sans">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-800">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-6 rounded-full bg-red-600" />
            <div>
              <span className="text-white font-bold text-sm">Bristol Tech Events</span>
              <span className="ml-2 text-xs text-gray-500 font-medium uppercase tracking-wide">Review Queue</span>
            </div>
          </div>
          <Link href="/admin" className="text-xs text-gray-500 hover:text-gray-400 transition-colors">
            ← Admin
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {[
            { label: 'Pending', value: stats.pending, colour: 'text-amber-400' },
            { label: 'Approved', value: stats.approved, colour: 'text-emerald-400' },
            { label: 'Rejected', value: stats.rejected, colour: 'text-red-400' },
          ].map(({ label, value, colour }) => (
            <div key={label} className="bg-gray-900 rounded-xl border border-gray-800 p-4 text-center">
              <p className={`text-3xl font-extrabold ${colour}`}>{value}</p>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mt-1">{label}</p>
            </div>
          ))}
        </div>

        {items.length === 0 ? (
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-12 text-center">
            <p className="text-gray-500 font-medium">Queue is empty — nothing to review.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-gray-200 p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {item.event_title && (
                      <p className="font-bold text-gray-900 truncate">{item.event_title}</p>
                    )}
                    {item.event_start_at && (
                      <p className="text-sm text-gray-500 mt-0.5">{formatDate(item.event_start_at)}</p>
                    )}
                    <span className="inline-flex items-center mt-2 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-0.5">
                      {item.reason}
                    </span>
                    <p className="text-xs text-gray-400 mt-2">
                      Flagged {formatDate(item.created_at)}
                    </p>
                  </div>

                  <div className="flex gap-2 shrink-0">
                    <form action={approveReviewItem.bind(null, item.id, item.canonical_event_id)}>
                      <button
                        type="submit"
                        className="px-3 py-1.5 text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                      >
                        Approve
                      </button>
                    </form>
                    <form action={rejectReviewItem.bind(null, item.id, item.canonical_event_id)}>
                      <button
                        type="submit"
                        className="px-3 py-1.5 text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors cursor-pointer"
                      >
                        Reject
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
