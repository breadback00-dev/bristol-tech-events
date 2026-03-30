import { supabase } from '@/src/lib/supabase'
import { decideBristolLocation } from './location-filter'
import { normalizeDates, isUpcoming } from './date-normalizer'
import { inferIsFree, inferTags, normaliseSourceTags } from './tag-inferrer'
import { runDeduplicationPipeline } from '../deduplication/pipeline'

export interface NormalizationResult {
  processed: number
  created: number
  skippedLocation: number
  skippedPast: number
  skippedDuplicate: number
  errors: number
}

interface RawEventRecord {
  id: string
  source_id: string
  source_url: string
  parsed_snapshot_json: Record<string, unknown>
}

function candidateUrls(raw: RawEventRecord): string[] {
  const snapshotUrls = [
    raw.source_url,
    raw.parsed_snapshot_json['ticket_url'],
    raw.parsed_snapshot_json['source_url'],
  ]

  return Array.from(
    new Set(
      snapshotUrls
        .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
        .map((value) => value.trim())
    )
  )
}

async function hasExistingLink(urls: string[]): Promise<boolean> {
  if (urls.length === 0) return false

  const { data } = await supabase
    .from('event_links')
    .select('id')
    .in('url', urls)
    .limit(1)

  return !!data && data.length > 0
}

async function hasExactCanonicalMatch(title: string | null | undefined, startAt: string): Promise<boolean> {
  if (!title?.trim()) return false

  const { data } = await supabase
    .from('canonical_events')
    .select('id')
    .eq('status', 'published')
    .eq('title', title.trim())
    .eq('start_at', startAt)
    .limit(1)

  return !!data && data.length > 0
}

/**
 * Fetches raw events that have not yet been normalized.
 * "Not normalized" = no entry in event_links pointing to this raw_event_id.
 */
async function getUnprocessedRawEvents(limit = 200): Promise<RawEventRecord[]> {
  // Get raw event IDs that already have a canonical event linked
  const { data: linkedIds } = await supabase
    .from('event_links')
    .select('raw_event_id')
    .not('raw_event_id', 'is', null)

  const processedIds = (linkedIds ?? [])
    .map((r) => r.raw_event_id as string)
    .filter(Boolean)

  let query = supabase
    .from('raw_events')
    .select('id, source_id, source_url, parsed_snapshot_json')
    .not('parsed_snapshot_json', 'is', null)
    .limit(limit)

  if (processedIds.length > 0) {
    query = query.not('id', 'in', `(${processedIds.join(',')})`)
  }

  const { data, error } = await query

  if (error) {
    console.error('[normalization] getUnprocessedRawEvents:', error.message)
    return []
  }

  return (data ?? []) as RawEventRecord[]
}

function computeQualityScore(snapshot: Record<string, unknown>, isHighConfidenceLocation: boolean): number {
  let score = 0
  if (snapshot['title']) score += 0.25
  if (snapshot['start_at']) score += 0.25
  if (snapshot['venue_name']) score += 0.2
  if (snapshot['description']) score += 0.15
  if (snapshot['venue_postcode']) score += 0.1
  if (isHighConfidenceLocation) score += 0.05
  return Math.min(score, 1.0)
}

/**
 * Normalizes all unprocessed raw events and creates canonical_events.
 * Safe to run multiple times — already-processed events are skipped.
 */
export async function runNormalization(): Promise<NormalizationResult> {
  const result: NormalizationResult = {
    processed: 0,
    created: 0,
    skippedLocation: 0,
    skippedPast: 0,
    skippedDuplicate: 0,
    errors: 0,
  }

  const rawEvents = await getUnprocessedRawEvents()
  console.log(`[normalization] Processing ${rawEvents.length} unprocessed raw events...`)

  for (const raw of rawEvents) {
    result.processed++
    const snap = raw.parsed_snapshot_json

    // 1. Location filter
    const locationDecision = decideBristolLocation({
      venue_city: snap['venue_city'] as string | null,
      venue_postcode: snap['venue_postcode'] as string | null,
      venue_name: snap['venue_name'] as string | null,
      title: snap['title'] as string | null,
      description: snap['description'] as string | null,
      is_online: snap['is_online'] as boolean | null,
    })

    if (!locationDecision.keep) {
      result.skippedLocation++
      continue
    }

    // 2. Date normalization
    const dates = normalizeDates(snap)
    if (!dates) {
      result.errors++
      console.warn(`[normalization] Could not parse date for raw event ${raw.id}`)
      continue
    }

    // 3. Skip past events
    if (!isUpcoming(dates.start_at)) {
      result.skippedPast++
      continue
    }

    // 4. Deduplicate by canonical URLs or exact title/start match
    const urls = candidateUrls(raw)
    const duplicateByLink = await hasExistingLink(urls)
    const duplicateByExactMatch = await hasExactCanonicalMatch(
      snap['title'] as string | null | undefined,
      dates.start_at
    )

    if (duplicateByLink || duplicateByExactMatch) {
      result.skippedDuplicate++
      continue
    }

    const primaryTicketUrl =
      (snap['ticket_url'] as string | null | undefined)?.trim()
      || (snap['source_url'] as string | null | undefined)?.trim()
      || raw.source_url

    // 5. Infer tags
    const tags = new Set([
      ...normaliseSourceTags(snap['tags']),
      ...inferTags(
      snap['title'] as string ?? '',
      snap['description'] as string ?? ''
      ),
    ])

    if (inferIsFree(snap) === true) {
      tags.add('free')
    }

    if (locationDecision.geo_place === 'bristol') {
      tags.add('bristol')
    }

    // 6. Compute quality score
    const qualityScore = computeQualityScore(snap, locationDecision.confidence === 'high')

    // 7. Create canonical event
    const { data: canonical, error: canonicalError } = await supabase
      .from('canonical_events')
      .insert({
        title: snap['title'] as string,
        short_description: snap['description']
          ? String(snap['description']).slice(0, 300)
          : null,
        long_description: snap['description'] as string | null,
        start_at: dates.start_at,
        end_at: dates.end_at,
        timezone: dates.timezone,
        primary_ticket_url: primaryTicketUrl,
        source_confidence: locationDecision.confidence === 'high' ? 0.85 : 0.65,
        canonical_confidence: 0.7,
        status: 'published',
        quality_score: qualityScore,
        is_sponsored: false,
        geo_scope: locationDecision.geo_scope,
        geo_place: locationDecision.geo_place,
      })
      .select('id')
      .single()

    if (canonicalError || !canonical) {
      result.errors++
      console.error(`[normalization] Failed to create canonical event:`, canonicalError?.message)
      continue
    }

    const canonicalId = (canonical as { id: string }).id

    // 8. Create event link (source attribution + marks raw event as processed)
    await supabase.from('event_links').insert([
      {
        canonical_event_id: canonicalId,
        raw_event_id: raw.id,
        link_type: 'ticket',
        url: primaryTicketUrl,
        is_primary: true,
      },
      ...(primaryTicketUrl !== raw.source_url
        ? [{
            canonical_event_id: canonicalId,
            raw_event_id: raw.id,
            link_type: 'source' as const,
            url: raw.source_url,
            is_primary: false,
          }]
        : []),
    ])

    // 9. Insert tags
    const tagRows = Array.from(tags)
    if (tagRows.length > 0) {
      await supabase.from('event_tags').insert(
        tagRows.map((tag) => ({ canonical_event_id: canonicalId, tag }))
      )
    }

    // 10. Run deduplication pipeline (tiers 1–3)
    await runDeduplicationPipeline(canonicalId)

    result.created++
  }

  return result
}
