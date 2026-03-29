import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/src/lib/supabase'

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://bristoltechevents.co.uk'

export async function GET(request: NextRequest): Promise<NextResponse> {
  const token = request.nextUrl.searchParams.get('token')

  if (!token) {
    return NextResponse.redirect(`${BASE_URL}/?newsletter=invalid`)
  }

  const { data: subscriber, error } = await supabase
    .from('newsletter_subscribers')
    .select('id, confirmed')
    .eq('confirmation_token', token)
    .maybeSingle()

  if (error || !subscriber) {
    return NextResponse.redirect(`${BASE_URL}/?newsletter=invalid`)
  }

  if (subscriber.confirmed) {
    return NextResponse.redirect(`${BASE_URL}/?newsletter=already-confirmed`)
  }

  const { error: updateError } = await supabase
    .from('newsletter_subscribers')
    .update({
      confirmed: true,
      confirmed_at: new Date().toISOString(),
      confirmation_token: null,
    })
    .eq('id', subscriber.id)

  if (updateError) {
    console.error('[newsletter/confirm] update error:', updateError.message)
    return NextResponse.redirect(`${BASE_URL}/?newsletter=error`)
  }

  return NextResponse.redirect(`${BASE_URL}/?newsletter=confirmed`)
}
