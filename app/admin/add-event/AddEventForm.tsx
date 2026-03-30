'use client'

import { useActionState } from 'react'
import { addEventAction, type AddEventResult } from './actions'

const initialState: AddEventResult = {}

const inputClass =
  'w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-colors'

const labelClass = 'block text-sm font-semibold text-gray-700 mb-1.5'

export function AddEventForm() {
  const [state, formAction, isPending] = useActionState(addEventAction, initialState)

  return (
    <form action={formAction} className="space-y-5">
      {state.error && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700 font-medium">
          {state.error}
        </div>
      )}

      {/* Title */}
      <div>
        <label className={labelClass}>
          Title <span className="text-red-600">*</span>
        </label>
        <input
          name="title"
          type="text"
          required
          placeholder="e.g. Bristol AI Meetup #42"
          className={inputClass}
        />
      </div>

      {/* Description */}
      <div>
        <label className={labelClass}>
          Description
          <span className="text-gray-400 font-normal ml-1 text-xs">(improves quality score)</span>
        </label>
        <textarea
          name="description"
          rows={4}
          placeholder="Event description..."
          className={`${inputClass} resize-y`}
        />
      </div>

      {/* Start date + time */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>
            Start date <span className="text-red-600">*</span>
          </label>
          <input name="start_date" type="date" required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>
            Start time <span className="text-red-600">*</span>
          </label>
          <input name="start_time" type="time" required defaultValue="18:00" className={inputClass} />
        </div>
      </div>

      {/* End date + time */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>
            End date <span className="text-gray-400 font-normal text-xs">(optional)</span>
          </label>
          <input name="end_date" type="date" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>
            End time <span className="text-gray-400 font-normal text-xs">(optional)</span>
          </label>
          <input name="end_time" type="time" className={inputClass} />
        </div>
      </div>

      {/* Ticket URL */}
      <div>
        <label className={labelClass}>Ticket / event URL</label>
        <input
          name="ticket_url"
          type="url"
          placeholder="https://..."
          className={inputClass}
        />
      </div>

      {/* Venue */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Venue name</label>
          <input
            name="venue_name"
            type="text"
            placeholder="e.g. Engine Shed"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Venue postcode</label>
          <input
            name="venue_postcode"
            type="text"
            placeholder="e.g. BS1 6QH"
            className={inputClass}
          />
        </div>
      </div>

      {/* Geography */}
      <div>
        <label className={labelClass}>
          Geography scope <span className="text-red-600">*</span>
        </label>
        <select name="geo_place" defaultValue="bristol" className={inputClass}>
          <option value="bristol">Bristol</option>
          <option value="bath">Near Bristol · Bath</option>
          <option value="cheltenham">Near Bristol · Cheltenham</option>
          <option value="cardiff">Near Bristol · Cardiff</option>
          <option value="swindon">Near Bristol · Swindon</option>
          <option value="newport">Near Bristol · Newport</option>
        </select>
      </div>

      {/* Sponsored */}
      <div className="flex items-center gap-2.5">
        <input
          name="is_sponsored"
          id="is_sponsored"
          type="checkbox"
          className="h-4 w-4 rounded border-gray-300 text-red-600 focus:ring-red-500 cursor-pointer"
        />
        <label htmlFor="is_sponsored" className="text-sm font-medium text-gray-700 cursor-pointer">
          Mark as sponsored
        </label>
      </div>

      {/* Submit */}
      <div className="flex items-center gap-4 pt-2 border-t border-gray-100">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white text-sm font-bold px-6 py-2.5 rounded-xl transition-colors cursor-pointer"
        >
          {isPending ? 'Adding…' : 'Add event'}
        </button>
        <a href="/admin" className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
          Cancel
        </a>
      </div>
    </form>
  )
}
