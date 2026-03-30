'use client'

import { useRouter, useSearchParams } from 'next/navigation'

export function ViewToggle() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const activeView = searchParams.get('view') === 'calendar' ? 'calendar' : 'list'

  function setView(view: 'list' | 'calendar') {
    const params = new URLSearchParams(searchParams.toString())
    if (view === 'list') {
      params.delete('view')
      params.delete('month')
    } else {
      params.set('view', 'calendar')
    }
    router.push(`/?${params.toString()}`, { scroll: false })
  }

  return (
    <div className="flex items-center gap-2 mb-4">
      <button
        onClick={() => setView('list')}
        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
          activeView === 'list'
            ? 'bg-gray-900 text-white border-gray-900'
            : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
        }`}
      >
        List
      </button>
      <button
        onClick={() => setView('calendar')}
        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
          activeView === 'calendar'
            ? 'bg-red-600 text-white border-red-600'
            : 'bg-white text-red-700 border-red-200 hover:bg-red-50'
        }`}
      >
        Calendar
      </button>
    </div>
  )
}
