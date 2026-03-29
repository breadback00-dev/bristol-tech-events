import { ingestSource, getActiveSourceId, type IngestResult } from './index'
import { MeetupRssAdapter } from '@/src/adapters/meetup-rss'
import { EventbriteScraperAdapter } from '@/src/adapters/eventbrite-scraper'
import { TechSparkScraperAdapter } from '@/src/adapters/techspark-scraper'
import { EngineShedScraperAdapter } from '@/src/adapters/engine-shed-scraper'
import { SETsquaredScraperAdapter } from '@/src/adapters/setsquared-scraper'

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

  // --- techSPARK scraper ---
  const techSparkSourceId = await getActiveSourceId('techSPARK')
  if (techSparkSourceId) {
    console.log('[run-all] Starting techSPARK scraper ingestion...')
    const adapter = new TechSparkScraperAdapter(techSparkSourceId)
    const result = await ingestSource(adapter)
    results.push(result)
    console.log(
      `[run-all] techSPARK: ${result.eventsNew} new, ${result.eventsSkipped} skipped, status: ${result.status}`
    )
  } else {
    console.warn('[run-all] techSPARK source not found or inactive — skipping')
  }

  // --- Engine Shed scraper ---
  const engineShedSourceId = await getActiveSourceId('Engine Shed')
  if (engineShedSourceId) {
    console.log('[run-all] Starting Engine Shed scraper ingestion...')
    const adapter = new EngineShedScraperAdapter(engineShedSourceId)
    const result = await ingestSource(adapter)
    results.push(result)
    console.log(
      `[run-all] Engine Shed: ${result.eventsNew} new, ${result.eventsSkipped} skipped, status: ${result.status}`
    )
  } else {
    console.warn('[run-all] Engine Shed source not found or inactive — skipping')
  }

  // --- SETsquared scraper ---
  const setsquaredSourceId = await getActiveSourceId('SETsquared Bristol')
  if (setsquaredSourceId) {
    console.log('[run-all] Starting SETsquared scraper ingestion...')
    const adapter = new SETsquaredScraperAdapter(setsquaredSourceId)
    const result = await ingestSource(adapter)
    results.push(result)
    console.log(
      `[run-all] SETsquared: ${result.eventsNew} new, ${result.eventsSkipped} skipped, status: ${result.status}`
    )
  } else {
    console.warn('[run-all] SETsquared source not found or inactive — skipping')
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
