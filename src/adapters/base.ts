import type { SourceAdapter, RawEvent } from '@/src/types'

/**
 * Base class for all source adapters.
 * Concrete adapters extend this and implement fetchEvents().
 */
export abstract class BaseAdapter implements SourceAdapter {
  abstract readonly sourceId: string
  abstract readonly sourceName: string

  abstract fetchEvents(): Promise<RawEvent[]>

  protected buildRawEvent(
    sourceId: string,
    externalId: string | null,
    sourceUrl: string,
    rawPayload: Record<string, unknown>,
    parsedSnapshot: Record<string, unknown> | null = null
  ): Omit<RawEvent, 'id'> {
    return {
      source_id: sourceId,
      external_id: externalId,
      source_url: sourceUrl,
      fetched_at: new Date().toISOString(),
      raw_payload_json: rawPayload,
      raw_html_hash: null,
      parsed_snapshot_json: parsedSnapshot,
    }
  }
}
