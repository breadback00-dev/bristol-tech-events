import Link from 'next/link'
import { AddEventForm } from './AddEventForm'
import { requireAdminPage } from '@/src/lib/admin-auth'

export default async function AddEventPage() {
  await requireAdminPage()

  return (
    <div className="min-h-screen bg-gray-950 font-sans">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-800">
        <div className="max-w-2xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-6 rounded-full bg-red-600" />
            <div>
              <span className="text-white font-bold text-sm">Bristol Tech Events</span>
              <span className="ml-2 text-xs text-gray-500 font-medium uppercase tracking-wide">Add Event</span>
            </div>
          </div>
          <Link href="/admin" className="text-xs text-gray-500 hover:text-gray-400 transition-colors">
            ← Admin
          </Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8">
        <p className="text-sm text-gray-500 mb-6">
          Manually add an event that wasn&apos;t picked up by the scrapers.
        </p>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 sm:p-8">
          <AddEventForm />
        </div>
      </main>
    </div>
  )
}
