'use client'

import { useActionState } from 'react'
import type { AdminLoginState } from './actions'
import { adminLoginAction } from './actions'

const initialState: AdminLoginState = {}

export function AdminLoginForm() {
  const [state, formAction, isPending] = useActionState(adminLoginAction, initialState)

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 text-sm text-red-700">
          {state.error}
        </div>
      )}

      <div>
        <label htmlFor="admin-password" className="block text-sm font-semibold text-gray-700 mb-1.5">
          Admin password
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-colors"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex items-center bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white text-sm font-bold px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
      >
        {isPending ? 'Signing in...' : 'Sign in'}
      </button>
    </form>
  )
}
