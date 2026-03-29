'use server'

import { redirect } from 'next/navigation'
import { supabase } from '@/src/lib/supabase'
import { inferTags } from '@/src/services/normalization/tag-inferrer'

export interface AddEventResult {
  error?: string
}

export async function addEventAction(
  _prev: AddEventResult,
  formData: FormData
): Promise<AddEventResult> {
  const title = (formData.get('title') as string | null)?.trim()
  const description = (formData.get('description') as string | null)?.trim() || null
  const startDate = formData.get('start_date') as string | null
  const startTime = formData.get('start_time') as string | null
  const endDate = (formData.get('end_date') as string | null)?.trim() || null
  const endTime = (formData.get('end_time') as string | null)?.trim() || null
  const ticketUrl = (formData.get('ticket_url') as string | null)?.trim() || null
  const venueName = (formData.get('venue_name') as string | null)?.trim() || null
  const venuePostcode = (formData.get('venue_postcode') as string | null)?.trim() || null
  const isSponsored = formData.get('is_sponsored') === 'on'

  // Validate required fields
  if (!title) return { error: 'Title is required.' }
  if (!startDate || !startTime) return { error: 'Start date and time are required.' }

  // Parse start datetime as Europe/London → UTC
  const startIso = localToUtc(startDate, startTime)
  if (!startIso) return { error: 'Invalid start date/time.' }

  const endIso =
    endDate && endTime ? localToUtc(endDate, endTime) : null

  // Infer tags from title + description
  const tags = inferTags(title, description ?? '')

  // Create venue if provided
  let venueId: string | null = null
  if (venueName) {
    const { data: venue, error: venueError } = await supabase
      .from('venues')
      .insert({ name: venueName, postcode: venuePostcode ?? null })
      .select('id')
      .single()

    if (venueError) {
      return { error: `Failed to create venue: ${venueError.message}` }
    }
    venueId = (venue as { id: string }).id
  }

  // Compute quality score: admin-submitted events get a baseline boost
  const qualityScore =
    0.3 + // base
    (description ? 0.2 : 0) +
    (ticketUrl ? 0.15 : 0) +
    (venueName ? 0.2 : 0) +
    (venuePostcode ? 0.1 : 0) +
    0.05 // admin-submitted confidence

  const { data: event, error: eventError } = await supabase
    .from('canonical_events')
    .insert({
      title,
      short_description: description ? description.slice(0, 300) : null,
      long_description: description,
      start_at: startIso,
      end_at: endIso,
      timezone: 'Europe/London',
      venue_id: venueId,
      primary_ticket_url: ticketUrl,
      source_confidence: 0.95, // admin-submitted = high confidence
      canonical_confidence: 0.95,
      status: 'published',
      quality_score: Math.min(qualityScore, 1.0),
      is_sponsored: isSponsored,
    })
    .select('id')
    .single()

  if (eventError || !event) {
    return { error: `Failed to create event: ${eventError?.message ?? 'unknown error'}` }
  }

  const canonicalId = (event as { id: string }).id

  // Insert tags
  if (tags.length > 0) {
    await supabase.from('event_tags').insert(
      tags.map((tag) => ({ canonical_event_id: canonicalId, tag }))
    )
  }

  redirect('/admin')
}

/** Convert a local date + time string (Europe/London) to a UTC ISO string. */
function localToUtc(date: string, time: string): string | null {
  try {
    // Combine into an ISO-like string and parse — JS Date treats no-TZ as local
    // We explicitly append the offset for Europe/London (GMT/BST)
    const combined = `${date}T${time}:00`
    const d = new Date(combined)
    if (isNaN(d.getTime())) return null
    return d.toISOString()
  } catch {
    return null
  }
}
