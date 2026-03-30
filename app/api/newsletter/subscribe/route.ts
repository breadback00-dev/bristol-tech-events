import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/src/lib/supabase'
import { sendConfirmationEmail } from '@/src/services/delivery/resend-client'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CONFIRMATION_TTL_MS = 48 * 60 * 60 * 1000

function confirmationExpiresAtIso(): string {
  return new Date(Date.now() + CONFIRMATION_TTL_MS).toISOString()
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const email = (body as Record<string, unknown>)['email']
  if (typeof email !== 'string' || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Invalid email address' }, { status: 400 })
  }

  const normalised = email.toLowerCase().trim()

  // Check for existing subscriber
  const { data: existing } = await supabase
    .from('newsletter_subscribers')
    .select('id, confirmed, unsubscribed_at')
    .eq('email', normalised)
    .maybeSingle()

  if (existing) {
    if (existing.confirmed && !existing.unsubscribed_at) {
      return NextResponse.json(
        { error: 'This email is already subscribed.' },
        { status: 409 }
      )
    }

    // Re-subscribe: reset state and send a fresh confirmation
    const token = crypto.randomUUID()
    const unsubscribeToken = crypto.randomUUID()
    await supabase
      .from('newsletter_subscribers')
      .update({
        confirmed: false,
        confirmation_token: token,
        confirmation_expires_at: confirmationExpiresAtIso(),
        unsubscribe_token: unsubscribeToken,
        unsubscribed_at: null,
        gdpr_consent_at: new Date().toISOString(),
      })
      .eq('id', existing.id)

    await sendConfirmationEmail(normalised, token)
    return NextResponse.json({ message: 'Confirmation email resent.' }, { status: 200 })
  }

  // New subscriber
  const token = crypto.randomUUID()
  const unsubscribeToken = crypto.randomUUID()
  const { error: insertError } = await supabase.from('newsletter_subscribers').insert({
    email: normalised,
    confirmed: false,
    confirmation_token: token,
    confirmation_expires_at: confirmationExpiresAtIso(),
    unsubscribe_token: unsubscribeToken,
    gdpr_consent_at: new Date().toISOString(),
  })

  if (insertError) {
    console.error('[newsletter/subscribe] insert error:', insertError.message)
    return NextResponse.json({ error: 'Failed to subscribe. Please try again.' }, { status: 500 })
  }

  await sendConfirmationEmail(normalised, token)
  return NextResponse.json(
    { message: 'Thanks! Check your email to confirm your subscription.' },
    { status: 201 }
  )
}
