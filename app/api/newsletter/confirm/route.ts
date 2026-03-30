import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/src/lib/supabase'

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://bristoltechevents.co.uk'

export async function GET(request: NextRequest): Promise<NextResponse> {
  const token = request.nextUrl.searchParams.get('token')
  const unsubscribeToken = request.nextUrl.searchParams.get('unsubscribe_token')

  if (unsubscribeToken) {
    const { data: subscriber, error } = await supabase
      .from('newsletter_subscribers')
      .select('id, unsubscribed_at')
      .eq('unsubscribe_token', unsubscribeToken)
      .maybeSingle()

    if (error || !subscriber) {
      return NextResponse.redirect(`${BASE_URL}/?newsletter=invalid`)
    }

    if (subscriber.unsubscribed_at) {
      return NextResponse.redirect(`${BASE_URL}/?newsletter=already-unsubscribed`)
    }

    const { error: updateError } = await supabase
      .from('newsletter_subscribers')
      .update({ unsubscribed_at: new Date().toISOString() })
      .eq('id', subscriber.id)

    if (updateError) {
      console.error('[newsletter/unsubscribe] update error:', updateError.message)
      return NextResponse.redirect(`${BASE_URL}/?newsletter=error`)
    }

    return NextResponse.redirect(`${BASE_URL}/?newsletter=unsubscribed`)
  }

  if (!token) {
    return NextResponse.redirect(`${BASE_URL}/?newsletter=invalid`)
  }

  const { data: subscriber, error } = await supabase
    .from('newsletter_subscribers')
    .select('id, confirmed, confirmation_expires_at')
    .eq('confirmation_token', token)
    .maybeSingle()

  if (error || !subscriber) {
    return NextResponse.redirect(`${BASE_URL}/?newsletter=invalid`)
  }

  if (subscriber.confirmed) {
    return NextResponse.redirect(`${BASE_URL}/?newsletter=already-confirmed`)
  }

  const expiresAt = subscriber.confirmation_expires_at as string | null
  if (!expiresAt || new Date(expiresAt).getTime() < Date.now()) {
    return NextResponse.redirect(`${BASE_URL}/?newsletter=expired`)
  }

  const { error: updateError } = await supabase
    .from('newsletter_subscribers')
    .update({
      confirmed: true,
      confirmed_at: new Date().toISOString(),
      confirmation_token: null,
      confirmation_expires_at: null,
    })
    .eq('id', subscriber.id)

  if (updateError) {
    console.error('[newsletter/confirm] update error:', updateError.message)
    return NextResponse.redirect(`${BASE_URL}/?newsletter=error`)
  }

  return NextResponse.redirect(`${BASE_URL}/?newsletter=confirmed`)
}
