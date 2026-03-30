'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'

type FeedScope = 'bristol' | 'all' | 'near_bristol'

const OPTIONS: Array<{ value: FeedScope; label: string }> = [
  { value: 'bristol', label: 'Bristol' },
  { value: 'all', label: 'Include Near Bristol' },
  { value: 'near_bristol', label: 'Near Bristol only' },
]

export function GeoFilter() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const activeScope = (searchParams.get('scope') as FeedScope | null) ?? 'bristol'

  const setScope = useCallback(
    (scope: FeedScope) => {
      const params = new URLSearchParams(searchParams.toString())
      if (scope === 'bristol') {
        params.delete('scope')
      } else {
        params.set('scope', scope)
      }
      router.push(`/?${params.toString()}`, { scroll: false })
    },
    [router, searchParams]
  )

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      {OPTIONS.map((option) => {
        const isActive = activeScope === option.value
        return (
          <button
            key={option.value}
            onClick={() => setScope(option.value)}
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              isActive
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
