'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'

const TAGS = [
  { value: 'ai', label: 'AI' },
  { value: 'founder', label: 'Founder' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'deep-tech', label: 'Deep Tech' },
  { value: 'green-tech', label: 'Green Tech' },
  { value: 'fintech', label: 'FinTech' },
  { value: 'conference', label: 'Conference' },
  { value: 'bristol', label: 'Bristol' },
  { value: 'networking', label: 'Networking' },
  { value: 'talks', label: 'Talks' },
  { value: 'cyber', label: 'Cyber' },
  { value: 'blockchain', label: 'Blockchain' },
  { value: 'free', label: 'Free' },
  { value: 'creative-tech', label: 'Creative' },
]

const TAG_COLOURS: Record<string, { active: string; inactive: string }> = {
  ai: { active: 'bg-purple-600 text-white border-purple-600', inactive: 'bg-white text-purple-700 border-purple-200 hover:bg-purple-50' },
  founder: { active: 'bg-orange-500 text-white border-orange-500', inactive: 'bg-white text-orange-700 border-orange-200 hover:bg-orange-50' },
  workshop: { active: 'bg-teal-600 text-white border-teal-600', inactive: 'bg-white text-teal-700 border-teal-200 hover:bg-teal-50' },
  'deep-tech': { active: 'bg-blue-600 text-white border-blue-600', inactive: 'bg-white text-blue-700 border-blue-200 hover:bg-blue-50' },
  'green-tech': { active: 'bg-green-600 text-white border-green-600', inactive: 'bg-white text-green-700 border-green-200 hover:bg-green-50' },
  fintech: { active: 'bg-amber-500 text-white border-amber-500', inactive: 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50' },
  conference: { active: 'bg-indigo-600 text-white border-indigo-600', inactive: 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50' },
  bristol: { active: 'bg-red-600 text-white border-red-600', inactive: 'bg-white text-red-700 border-red-200 hover:bg-red-50' },
  networking: { active: 'bg-cyan-600 text-white border-cyan-600', inactive: 'bg-white text-cyan-700 border-cyan-200 hover:bg-cyan-50' },
  talks: { active: 'bg-violet-600 text-white border-violet-600', inactive: 'bg-white text-violet-700 border-violet-200 hover:bg-violet-50' },
  cyber: { active: 'bg-slate-700 text-white border-slate-700', inactive: 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50' },
  blockchain: { active: 'bg-fuchsia-700 text-white border-fuchsia-700', inactive: 'bg-white text-fuchsia-700 border-fuchsia-200 hover:bg-fuchsia-50' },
  free: { active: 'bg-emerald-600 text-white border-emerald-600', inactive: 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50' },
  'creative-tech': { active: 'bg-pink-600 text-white border-pink-600', inactive: 'bg-white text-pink-700 border-pink-200 hover:bg-pink-50' },
}

export function TagFilter() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const activeTag = searchParams.get('tag') ?? null

  const toggle = useCallback(
    (tag: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (activeTag === tag) {
        params.delete('tag')
      } else {
        params.set('tag', tag)
      }
      router.push(`/?${params.toString()}`, { scroll: false })
    },
    [router, searchParams, activeTag]
  )

  return (
    <div className="flex flex-wrap items-center gap-2 mb-6">
      {TAGS.map(({ value, label }) => {
        const isActive = activeTag === value
        const colours = TAG_COLOURS[value] ?? {
          active: 'bg-gray-800 text-white border-gray-800',
          inactive: 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50',
        }
        return (
          <button
            key={value}
            onClick={() => toggle(value)}
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${isActive ? colours.active : colours.inactive}`}
          >
            {label}
          </button>
        )
      })}
      {activeTag && (
        <button
          onClick={() => {
            const params = new URLSearchParams(searchParams.toString())
            params.delete('tag')
            router.push(`/?${params.toString()}`, { scroll: false })
          }}
          className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium text-gray-400 hover:text-gray-600 border border-dashed border-gray-300 hover:border-gray-400 transition-colors cursor-pointer"
        >
          Clear ×
        </button>
      )}
    </div>
  )
}
