import Link from 'next/link'
import {
  getRecentFetchRuns,
  getRecentRawEvents,
  getIngestionStats,
  getDataQualitySnapshot,
  getNormalizationBlockers,
} from '@/src/lib/admin-data'
import { isAdminAuthenticated } from '@/src/lib/admin-auth'
import { adminLogoutAction } from './actions'
import { AdminLoginForm } from './AdminLoginForm'

export const dynamic = 'force-dynamic'

function fmt(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function fmtDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    success: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    partial: 'bg-amber-100 text-amber-700 border-amber-200',
    failed: 'bg-red-100 text-red-700 border-red-200',
    running: 'bg-blue-100 text-blue-700 border-blue-200',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${styles[status] ?? 'bg-gray-100 text-gray-600 border-gray-200'}`}>
      {status}
    </span>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 px-5 py-4">
      <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-1">{label}</p>
      <p className="text-2xl font-extrabold text-gray-900">{value}</p>
    </div>
  )
}

export default async function AdminPage() {
  const isAuthed = await isAdminAuthenticated()

  if (!isAuthed) {
    return (
      <div className="min-h-screen bg-gray-950 font-sans">
        <header className="bg-gray-900 border-b border-gray-800">
          <div className="max-w-xl mx-auto px-6 h-14 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-1.5 h-6 rounded-full bg-red-600" />
              <span className="text-white font-bold text-sm">Bristol Tech Events</span>
            </div>
            <Link href="/" className="text-xs text-gray-500 hover:text-gray-400 transition-colors">
              ← Public site
            </Link>
          </div>
        </header>

        <main className="max-w-xl mx-auto px-6 py-10">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 sm:p-8">
            <h1 className="text-xl font-extrabold text-gray-900 mb-2">Admin sign in</h1>
            <p className="text-sm text-gray-500 mb-6">
              Enter the admin password to access ingestion and review tools.
            </p>
            <AdminLoginForm />
          </div>
        </main>
      </div>
    )
  }

  const [fetchRuns, rawEvents, stats, quality, blockers] = await Promise.all([
    getRecentFetchRuns(15),
    getRecentRawEvents(50),
    getIngestionStats(),
    getDataQualitySnapshot(250),
    getNormalizationBlockers(250),
  ])

  return (
    <div className="min-h-screen bg-gray-950 font-sans">
      {/* Admin header */}
      <header className="bg-gray-900 border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-6 rounded-full bg-red-600" />
            <div>
              <span className="text-white font-bold text-sm">Bristol Tech Events</span>
              <span className="ml-2 text-xs text-gray-500 font-medium uppercase tracking-wide">Admin</span>
            </div>
          </div>
          <div className="flex items-center gap-5">
            <Link
              href="/admin/add-event"
              className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              + Add Event
            </Link>
            <Link
              href="/admin/review-queue"
              className="text-sm font-semibold text-blue-600 hover:text-blue-300 transition-colors"
            >
              Review Queue →
            </Link>
            <Link href="/" className="text-xs text-gray-500 hover:text-gray-400 transition-colors">
              ← Public site
            </Link>
            <form action={adminLogoutAction}>
              <button
                type="submit"
                className="text-xs text-gray-500 hover:text-gray-300 transition-colors cursor-pointer"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">

        {/* Stats */}
        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
            Ingestion Stats
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="Total raw events" value={stats.totalRawEvents.toString()} />
            {stats.sourceCounts.map((s) => (
              <StatCard key={s.name} label={s.name} value={s.count.toString()} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
            Data Quality Snapshot
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <StatCard label="Rows scanned" value={quality.stats.recentRowsScanned.toString()} />
            <StatCard label="Missing date" value={quality.stats.missingStartAt.toString()} />
            <StatCard label="Missing venue" value={quality.stats.missingVenue.toString()} />
            <StatCard label="Missing city" value={quality.stats.missingCity.toString()} />
            <StatCard label="Missing ticket URL" value={quality.stats.missingTicketUrl.toString()} />
            <StatCard label="Missing desc" value={quality.stats.missingDescription.toString()} />
          </div>
        </section>

        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
            Normalization Blockers
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <StatCard label="Rows scanned" value={blockers.stats.scanned.toString()} />
            <StatCard label="Location blocked" value={blockers.stats.blockedByLocation.toString()} />
            <StatCard label="Date blocked" value={blockers.stats.blockedByDate.toString()} />
            <StatCard label="Past blocked" value={blockers.stats.blockedByPast.toString()} />
          </div>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Source', 'Title', 'City', 'Blocker', 'Link'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {blockers.blockedRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-400 text-sm">
                      No obvious normalization blockers in the latest scan.
                    </td>
                  </tr>
                ) : blockers.blockedRows.map((event) => (
                  <tr key={event.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-700 font-medium">{event.source_name}</td>
                    <td className="px-4 py-3 text-gray-800 max-w-xs">
                      <span className="line-clamp-2">{event.title ?? '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{event.venue_city ?? '—'}</td>
                    <td className="px-4 py-3 text-xs text-amber-700 font-medium">{event.blocker}</td>
                    <td className="px-4 py-3">
                      <a
                        href={event.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-700 text-xs font-medium"
                      >
                        View →
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Fetch runs */}
        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
            Recent Fetch Runs
          </h2>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Source', 'Started', 'Completed', 'Status', 'Fetched', 'New', 'Error'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {fetchRuns.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-gray-400 text-sm">
                      No fetch runs yet. Run{' '}
                      <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs font-mono">npm run ingest</code>
                      {' '}to start.
                    </td>
                  </tr>
                ) : fetchRuns.map((run) => (
                  <tr key={run.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-gray-800">{run.source_name}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{fmt(run.started_at)}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{fmt(run.completed_at)}</td>
                    <td className="px-4 py-3"><StatusBadge status={run.status} /></td>
                    <td className="px-4 py-3 text-gray-700 font-medium">{run.events_fetched}</td>
                    <td className="px-4 py-3 text-emerald-600 font-bold">{run.events_new}</td>
                    <td className="px-4 py-3 text-red-500 text-xs max-w-xs truncate">
                      {run.error_message ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
            Flagged Raw Events{' '}
            <span className="normal-case text-gray-600 font-normal">(recent quality gaps)</span>
          </h2>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Source', 'Title', 'City', 'Issues', 'Link'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {quality.flaggedRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-400 text-sm">
                      No obvious raw-event quality gaps in the latest scan.
                    </td>
                  </tr>
                ) : quality.flaggedRows.map((event) => (
                  <tr key={event.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-700 font-medium">{event.source_name}</td>
                    <td className="px-4 py-3 text-gray-800 max-w-xs">
                      <span className="line-clamp-2">{event.title ?? '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{event.venue_city ?? '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {event.issues.map((issue) => (
                          <span
                            key={issue}
                            className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700"
                          >
                            {issue}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={event.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-700 text-xs font-medium"
                      >
                        View →
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Raw events */}
        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
            Raw Events{' '}
            <span className="normal-case text-gray-600 font-normal">(most recent 50)</span>
          </h2>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Source', 'Title', 'Date', 'Venue', 'Price', 'Fetched', 'Link'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rawEvents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-gray-400 text-sm">
                      No raw events yet.
                    </td>
                  </tr>
                ) : rawEvents.map((event) => (
                  <tr key={event.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-600 border border-blue-200">
                        {event.source_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-800 max-w-xs">
                      <span className="line-clamp-2 font-medium">{event.title ?? '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap text-xs">{fmtDate(event.start_at)}</td>
                    <td className="px-4 py-3 text-gray-500 max-w-[160px] truncate text-xs">{event.venue_name ?? '—'}</td>
                    <td className="px-4 py-3">
                      {event.is_free === null ? (
                        <span className="text-gray-400 text-xs">—</span>
                      ) : event.is_free ? (
                        <span className="text-emerald-600 text-xs font-semibold">Free</span>
                      ) : (
                        <span className="text-gray-500 text-xs">Paid</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">{fmt(event.fetched_at)}</td>
                    <td className="px-4 py-3">
                      <a
                        href={event.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-700 text-xs font-medium"
                      >
                        View →
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

      </main>
    </div>
  )
}
