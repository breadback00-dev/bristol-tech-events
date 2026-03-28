-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "vector";

-- Sources: the platforms/sites we ingest from
CREATE TABLE sources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  base_url TEXT NOT NULL,
  ingest_method TEXT NOT NULL CHECK (ingest_method IN ('api', 'scrape', 'manual')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'error')),
  robots_txt_allows_scraping BOOLEAN NOT NULL DEFAULT true,
  rate_limit_ms INTEGER NOT NULL DEFAULT 1000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Fetch run audit trail
CREATE TABLE source_fetch_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_id UUID NOT NULL REFERENCES sources(id),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'success', 'partial', 'failed')),
  events_fetched INTEGER DEFAULT 0,
  events_new INTEGER DEFAULT 0,
  events_changed INTEGER DEFAULT 0,
  error_message TEXT
);

-- Raw events: immutable after insert
CREATE TABLE raw_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_id UUID NOT NULL REFERENCES sources(id),
  external_id TEXT,
  source_url TEXT NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  raw_payload_json JSONB NOT NULL,
  raw_html_hash TEXT,
  parsed_snapshot_json JSONB,
  UNIQUE(source_id, external_id)
);

-- Venues
CREATE TABLE venues (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  address TEXT,
  postcode TEXT,
  area TEXT, -- e.g. 'Temple Meads', 'Aztec West', 'City Centre', 'Clifton'
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location GEOGRAPHY(POINT, 4326) GENERATED ALWAYS AS (
    CASE WHEN latitude IS NOT NULL AND longitude IS NOT NULL
    THEN ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
    ELSE NULL END
  ) STORED
);

-- Organizers
CREATE TABLE organizers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  website TEXT,
  reputation_score REAL NOT NULL DEFAULT 0.5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Canonical events: the clean deduplicated records shown to users
CREATE TABLE canonical_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  short_description TEXT,
  long_description TEXT,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ,
  timezone TEXT NOT NULL DEFAULT 'Europe/London',
  venue_id UUID REFERENCES venues(id),
  organizer_id UUID REFERENCES organizers(id),
  primary_ticket_url TEXT,
  source_confidence REAL NOT NULL DEFAULT 0.5,
  canonical_confidence REAL NOT NULL DEFAULT 0.5,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'cancelled', 'uncertain')),
  quality_score REAL NOT NULL DEFAULT 0.0,
  is_sponsored BOOLEAN NOT NULL DEFAULT false,
  sponsor_expires_at TIMESTAMPTZ,
  embedding VECTOR(1536), -- for semantic deduplication
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Event occurrences (one canonical event may repeat)
CREATE TABLE event_occurrences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  canonical_event_id UUID NOT NULL REFERENCES canonical_events(id) ON DELETE CASCADE,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'cancelled'))
);

-- Tags
CREATE TABLE event_tags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  canonical_event_id UUID NOT NULL REFERENCES canonical_events(id) ON DELETE CASCADE,
  tag TEXT NOT NULL CHECK (tag IN ('deep-tech', 'green-tech', 'creative-tech', 'fintech', 'founder', 'meetup', 'workshop', 'conference', 'ai', 'free')),
  UNIQUE(canonical_event_id, tag)
);

-- Links (ticket URLs, video links, source attribution)
CREATE TABLE event_links (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  canonical_event_id UUID NOT NULL REFERENCES canonical_events(id) ON DELETE CASCADE,
  raw_event_id UUID REFERENCES raw_events(id),
  link_type TEXT NOT NULL CHECK (link_type IN ('ticket', 'video', 'source', 'website')),
  url TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT false
);

-- Deduplication candidates
CREATE TABLE dedupe_candidates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_a_id UUID NOT NULL REFERENCES canonical_events(id),
  event_b_id UUID NOT NULL REFERENCES canonical_events(id),
  tier TEXT NOT NULL CHECK (tier IN ('tier1', 'tier2', 'tier3', 'tier4')),
  similarity_score REAL NOT NULL,
  resolved BOOLEAN NOT NULL DEFAULT false,
  resolution TEXT CHECK (resolution IN ('merged', 'distinct', 'pending')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Admin review queue
CREATE TABLE review_queue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  canonical_event_id UUID REFERENCES canonical_events(id),
  raw_event_id UUID REFERENCES raw_events(id),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'edited')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX idx_canonical_events_start_at ON canonical_events(start_at);
CREATE INDEX idx_canonical_events_status ON canonical_events(status);
CREATE INDEX idx_canonical_events_quality ON canonical_events(quality_score DESC);
CREATE INDEX idx_raw_events_source ON raw_events(source_id);
CREATE INDEX idx_raw_events_fetched_at ON raw_events(fetched_at);
CREATE INDEX idx_event_tags_tag ON event_tags(tag);
CREATE INDEX idx_dedupe_candidates_unresolved ON dedupe_candidates(resolved) WHERE resolved = false;

-- Seed initial sources
INSERT INTO sources (name, base_url, ingest_method, rate_limit_ms) VALUES
  ('Meetup', 'https://api.meetup.com', 'api', 500),
  ('Eventbrite', 'https://www.eventbriteapi.com/v3', 'api', 500),
  ('techSPARK', 'https://techspark.co', 'scrape', 2000),
  ('Engine Shed', 'https://engine-shed.co.uk', 'scrape', 2000),
  ('SETsquared Bristol', 'https://www.setsquared.co.uk', 'scrape', 2000);
