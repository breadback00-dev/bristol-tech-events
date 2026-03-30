import { ingestSource, getActiveSourceId } from './index'
import { SOURCE_TARGETS } from './source-registry'

/**
 * Runs all active source targets sequentially.
 * Sequential execution avoids hammering multiple sites simultaneously.
 */
export async function runAllIngestion() {
  const results: Array<{
    sourceId: string
    sourceName: string
    status: 'success' | 'partial' | 'failed'
    eventsFetched: number
    eventsNew: number
    eventsSkipped: number
    errorMessage: string | null
  }> = []

  const activeTargets = SOURCE_TARGETS
    .filter((t) => t.active)
    .sort((a, b) => a.rank - b.rank)

  for (const target of activeTargets) {
    if (!target.adapterFactory) {
      console.warn(`[run-all] ${target.name} has no adapterFactory configured — skipping`)
      continue
    }

    const sourceId = await getActiveSourceId(target.sourceNameLookup)
    if (!sourceId) {
      console.warn(`[run-all] ${target.name} source not found or inactive — skipping`)
      continue
    }

    const adapter = target.adapterFactory(sourceId)
    const result = await ingestSource(adapter)
    results.push(result)
  }

  const ok = results.filter((r) => r.status === 'success')
  const failed = results.filter((r) => r.status === 'failed')
  const partial = results.filter((r) => r.status === 'partial')
  const totalFetched = results.reduce((sum, r) => sum + r.eventsFetched, 0)
  const totalInserted = results.reduce((sum, r) => sum + r.eventsNew, 0)

  return {
    results,
    totalSources: results.length,
    successfulSources: ok.length,
    partialSources: partial.length,
    failedSources: failed.length,
    totalFetched,
    totalInserted,
  }
}

export async function runAllAdapters() {
  return runAllIngestion()
}

export function summariseResults(summary: Awaited<ReturnType<typeof runAllIngestion>>): void {
  console.log('='.repeat(60))
  console.log('INGESTION SUMMARY')
  console.log('='.repeat(60))
  console.log(`Sources run: ${summary.totalSources}`)
  console.log(`Success: ${summary.successfulSources}`)
  console.log(`Partial: ${summary.partialSources}`)
  console.log(`Failed: ${summary.failedSources}`)
  console.log(`Fetched: ${summary.totalFetched}`)
  console.log(`Inserted: ${summary.totalInserted}`)

  if (summary.failedSources > 0) {
    const failedNames = summary.results
      .filter((r) => r.status === 'failed')
      .map((r) => r.sourceName)
    console.log(`Failed sources: ${failedNames.join(', ')}`)
  }
}
