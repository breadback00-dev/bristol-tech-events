// Core domain types — kept in sync with Supabase schema

export type SourceStatus = 'active' | 'paused' | 'error'
export type IngestMethod = 'api' | 'scrape' | 'manual'
export type EventStatus = 'draft' | 'published' | 'cancelled' | 'uncertain'
export type FetchRunStatus = 'running' | 'success' | 'partial' | 'failed'

export interface Source {
  id: string
  name: string
  base_url: string
  ingest_method: IngestMethod
  status: SourceStatus
  robots_txt_allows_scraping: boolean
  rate_limit_ms: number
  created_at: string
  updated_at: string
}

export interface RawEvent {
  id: string
  source_id: string
  external_id: string | null
  source_url: string
  fetched_at: string
  raw_payload_json: Record<string, unknown>
  raw_html_hash: string | null
  parsed_snapshot_json: Record<string, unknown> | null
}

export interface CanonicalEvent {
  id: string
  title: string
  short_description: string | null
  long_description: string | null
  start_at: string
  end_at: string | null
  timezone: string
  venue_id: string | null
  organizer_id: string | null
  primary_ticket_url: string | null
  source_confidence: number
  canonical_confidence: number
  status: EventStatus
  quality_score: number
  is_sponsored: boolean
  sponsor_expires_at: string | null
  geo_scope: 'bristol' | 'near_bristol'
  geo_place: 'bristol' | 'bath' | 'cheltenham' | 'cardiff' | 'swindon' | 'newport'
  created_at: string
  updated_at: string
}

export type EventTag =
  | 'deep-tech'
  | 'green-tech'
  | 'creative-tech'
  | 'fintech'
  | 'founder'
  | 'meetup'
  | 'workshop'
  | 'conference'
  | 'ai'
  | 'free'
  | 'bristol'
  | 'networking'
  | 'talks'
  | 'cyber'
  | 'hiring'
  | 'awards'
  | 'blockchain'

export interface Venue {
  id: string
  name: string
  address: string | null
  postcode: string | null
  area: string | null // e.g. "Temple Meads", "Aztec West", "City Centre"
  latitude: number | null
  longitude: number | null
}

export interface Organizer {
  id: string
  name: string
  website: string | null
  reputation_score: number
}

// Adapter interface — every source connector must implement this
export interface SourceAdapter {
  readonly sourceId: string
  readonly sourceName: string
  fetchEvents(): Promise<RawEvent[]>
}
