import { getRecentFetchRuns, getRecentRawEvents, getIngestionStats } from '@/src/lib/admin-data'

export const dynamic = 'force-dynamic'

function StatusBadge({ status }: { status: string }) {
  const colours: Record<string, string> = {
    success: 'bg-green-100 text-green-800',
    partial: 'bg-yellow-100 text-yellow-800',
    failed: 'bg-red-100 text-red-800',
    running: 'bg-blue-100 text-blue-800',
  }
  return (
    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${colours[status] ?? 'bg-gray-100 text-gray-700'}`}>
      {status}
    </span>
  )
}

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

export default async function AdminPage() {
  const [fetchRuns, rawEvents, stats] = await Promise.all([
    getRecentFetchRuns(15),
    getRecentRawEvents(50),
    getIngestionStats(),
  ])

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Bristol Tech Events — Admin</h1>
            <p className="text-sm text-gray-500 mt-0.5">Ingestion dashboard · read-only</p>
          </div>
          <span className="text-xs text-gray-400">Last loaded: {fmt(new Date().toISOString())}</span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-10">

        {/* Stats row */}
        <section>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard label="Total raw events" value={stats.totalRawEvents.toString()} />
            {stats.sourceCounts.map((s) => (
              <StatCard key={s.name} label={s.name} value={s.count.toString()} />
            ))}
          </div>
        </section>

        {/* Fetch runs */}
        <section>
          <h2 className="text-base font-semibold text-gray-800 mb-3">Recent Fetch Runs</h2>
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Source', 'Started', 'Completed', 'Status', 'Fetched', 'New', 'Error'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {fetchRuns.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-400 text-sm">
                      No fetch runs yet. Run <code className="bg-gray-100 px-1 rounded">npm run ingest</code> to start.
                    </td>
                  </tr>
                ) : fetchRuns.map((run) => (
                  <tr key={run.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800">{run.source_name}</td>
                    <td className="px-4 py-3 text-gray-600">{fmt(run.started_at)}</td>
                    <td className="px-4 py-3 text-gray-600">{fmt(run.completed_at)}</td>
                    <td className="px-4 py-3"><StatusBadge status={run.status} /></td>
                    <td className="px-4 py-3 text-gray-700">{run.events_fetched}</td>
                    <td className="px-4 py-3 text-green-700 font-medium">{run.events_new}</td>
                    <td className="px-4 py-3 text-red-600 text-xs max-w-xs truncate">
                      {run.error_message ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Raw events */}
        <section>
          <h2 className="text-base font-semibold text-gray-800 mb-3">
            Raw Events <span className="text-gray-400 font-normal text-sm">(most recent 50)</span>
          </h2>
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Source', 'Title', 'Date', 'Venue', 'Price', 'Fetched', 'Link'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rawEvents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-400 text-sm">
                      No raw events yet.
                    </td>
                  </tr>
                ) : rawEvents.map((event) => (
                  <tr key={event.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700">
                        {event.source_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-800 max-w-xs">
                      <span className="line-clamp-2">{event.title ?? '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{fmtDate(event.start_at)}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-[160px] truncate">{event.venue_name ?? '—'}</td>
                    <td className="px-4 py-3">
                      {event.is_free === null ? (
                        <span className="text-gray-400 text-xs">—</span>
                      ) : event.is_free ? (
                        <span className="text-green-700 text-xs font-medium">Free</span>
                      ) : (
                        <span className="text-gray-600 text-xs">Paid</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">{fmt(event.fetched_at)}</td>
                    <td className="px-4 py-3">
                      <a
                        href={event.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline text-xs"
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

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 px-5 py-4">
      <p className="text-xs text-gray-500 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-semibold text-gray-900 mt-1">{value}</p>
    </div>
  )
}
