import { ingestSource, getActiveSourceId, type IngestResult } from './index'
import { MeetupRssAdapter } from '@/src/adapters/meetup-rss'
import { EventbriteScraperAdapter } from '@/src/adapters/eventbrite-scraper'

/**
 * Runs all active adapters sequentially.
 * Sequential (not parallel) to avoid hammering sources simultaneously.
 */
export async function runAllAdapters(): Promise<IngestResult[]> {
  const results: IngestResult[] = []

  // --- Meetup RSS ---
  const meetupSourceId = await getActiveSourceId('Meetup')
  if (meetupSourceId) {
    console.log('[run-all] Starting Meetup RSS ingestion...')
    const adapter = new MeetupRssAdapter(meetupSourceId)
    const result = await ingestSource(adapter)
    results.push(result)
    console.log(
      `[run-all] Meetup: ${result.eventsNew} new, ${result.eventsSkipped} skipped, status: ${result.status}`
    )
  } else {
    console.warn('[run-all] Meetup source not found or inactive — skipping')
  }

  // --- Eventbrite scraper ---
  const eventbriteSourceId = await getActiveSourceId('Eventbrite')
  if (eventbriteSourceId) {
    console.log('[run-all] Starting Eventbrite scraper ingestion...')
    const adapter = new EventbriteScraperAdapter(eventbriteSourceId)
    const result = await ingestSource(adapter)
    results.push(result)
    console.log(
      `[run-all] Eventbrite: ${result.eventsNew} new, ${result.eventsSkipped} skipped, status: ${result.status}`
    )
  } else {
    console.warn('[run-all] Eventbrite source not found or inactive — skipping')
  }

  return results
}

export function summariseResults(results: IngestResult[]): void {
  const totalFetched = results.reduce((sum, r) => sum + r.eventsFetched, 0)
  const totalNew = results.reduce((sum, r) => sum + r.eventsNew, 0)
  const totalSkipped = results.reduce((sum, r) => sum + r.eventsSkipped, 0)
  const failed = results.filter((r) => r.status === 'failed')

  console.log('\n=== Ingestion Summary ===')
  console.log(`Sources run:    ${results.length}`)
  console.log(`Events fetched: ${totalFetched}`)
  console.log(`Events new:     ${totalNew}`)
  console.log(`Events skipped: ${totalSkipped}`)
  if (failed.length > 0) {
    console.log(`Failed sources: ${failed.map((r) => r.sourceName).join(', ')}`)
  }
  console.log('========================\n')
}
