'use client'

import { useState } from 'react'

type State = 'idle' | 'loading' | 'success' | 'error' | 'already-subscribed'
type NoticeTone = 'success' | 'info' | 'warning' | 'error'

interface NewsletterNotice {
  tone: NoticeTone
  message: string
}

interface Props {
  notice: string | undefined
}

const NOTICE_MAP: Record<string, NewsletterNotice> = {
  confirmed: {
    tone: 'success',
    message: 'Subscription confirmed. Your Monday digest is now active.',
  },
  unsubscribed: {
    tone: 'info',
    message: 'You have been unsubscribed. You can resubscribe anytime below.',
  },
  'already-confirmed': {
    tone: 'info',
    message: 'That subscription was already confirmed.',
  },
  'already-unsubscribed': {
    tone: 'info',
    message: 'That email address was already unsubscribed.',
  },
  expired: {
    tone: 'warning',
    message: 'That confirmation link expired. Enter your email again and we will send a fresh link.',
  },
  invalid: {
    tone: 'error',
    message: 'That newsletter link was invalid or no longer available.',
  },
  error: {
    tone: 'error',
    message: 'We could not complete that newsletter action. Please try again.',
  },
}

function NoticeBanner({ notice }: { notice: NewsletterNotice }) {
  const toneStyles: Record<NoticeTone, string> = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    info: 'bg-sky-50 border-sky-200 text-sky-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-900',
    error: 'bg-red-50 border-red-200 text-red-800',
  }

  return (
    <div className={`mb-4 rounded-xl border px-4 py-3 text-sm font-medium ${toneStyles[notice.tone]}`}>
      {notice.message}
    </div>
  )
}

export function NewsletterSignup({ notice }: Props) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<State>('idle')
  const [message, setMessage] = useState('')
  const pageNotice = notice ? NOTICE_MAP[notice] : null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return

    setState('loading')

    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })

      const data = (await res.json()) as { message?: string; error?: string }

      if (res.ok || res.status === 201) {
        setState('success')
        setMessage(data.message ?? 'Check your email to confirm.')
        setEmail('')
      } else if (res.status === 409) {
        setState('already-subscribed')
        setMessage("You're already subscribed!")
      } else {
        setState('error')
        setMessage(data.error ?? 'Something went wrong. Please try again.')
      }
    } catch {
      setState('error')
      setMessage('Something went wrong. Please try again.')
    }
  }

  if (state === 'success' || state === 'already-subscribed') {
    return (
      <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-6 py-5 text-center">
        <p className="text-sm font-semibold text-emerald-800">{message}</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl bg-gray-900 px-6 py-8">
      {pageNotice && <NoticeBanner notice={pageNotice} />}

      <div className="flex items-start gap-3 mb-4">
        <span className="w-1 h-10 rounded-full bg-red-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-white text-base leading-snug">
            Weekly digest — every Monday
          </p>
          <p className="text-sm text-gray-400 mt-0.5">
            The best Bristol tech events, curated and delivered to your inbox.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          required
          disabled={state === 'loading'}
          className="flex-1 min-w-0 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={state === 'loading' || !email.trim()}
          className="shrink-0 rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          {state === 'loading' ? 'Subscribing…' : 'Subscribe'}
        </button>
      </form>

      {state === 'error' && (
        <p className="mt-2 text-xs text-red-400">{message}</p>
      )}

      <p className="mt-3 text-xs text-gray-600">
        No spam. Unsubscribe anytime.
      </p>
    </div>
  )
}
