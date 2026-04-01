-- =============================================================================
-- Enable Row-Level Security on all public tables
-- 
-- Security model:
--   - Public (anon) can only READ published canonical_events, venues, organizers,
--     event_tags, and event_links. Nothing else.
--   - The service_role key (used server-side only) bypasses RLS entirely — this is
--     Supabase default behaviour and is intentional.
--   - Admin-only tables (sources, raw_events, source_fetch_runs, dedupe_candidates,
--     review_queue) are locked to service_role only (no anon policies).
--   - newsletter_subscribers: anon can INSERT (subscribe) but never SELECT/UPDATE/DELETE.
-- =============================================================================

-- -------------------------
-- 1. Enable RLS on every table
-- -------------------------
ALTER TABLE sources                ENABLE ROW LEVEL SECURITY;
ALTER TABLE source_fetch_runs      ENABLE ROW LEVEL SECURITY;
ALTER TABLE raw_events             ENABLE ROW LEVEL SECURITY;
ALTER TABLE venues                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizers             ENABLE ROW LEVEL SECURITY;
ALTER TABLE canonical_events       ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_occurrences      ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_tags             ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_links            ENABLE ROW LEVEL SECURITY;
ALTER TABLE dedupe_candidates      ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_queue           ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- -------------------------
-- 2. Public READ policies (anon + authenticated)
--    Only safe, non-sensitive data is exposed
-- -------------------------

DROP POLICY IF EXISTS "Public can read venues" ON venues;
DROP POLICY IF EXISTS "Public can read organizers" ON organizers;
DROP POLICY IF EXISTS "Public can read published events" ON canonical_events;
DROP POLICY IF EXISTS "Public can read published event occurrences" ON event_occurrences;
DROP POLICY IF EXISTS "Public can read tags for published events" ON event_tags;
DROP POLICY IF EXISTS "Public can read links for published events" ON event_links;
DO $$
BEGIN
  IF to_regclass('public.newsletter_subscribers') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Anyone can subscribe to newsletter" ON newsletter_subscribers;
  END IF;
END $$;

-- venues: anyone can read
CREATE POLICY "Public can read venues"
  ON venues FOR SELECT
  USING (true);

-- organizers: anyone can read
CREATE POLICY "Public can read organizers"
  ON organizers FOR SELECT
  USING (true);

-- canonical_events: only published events are publicly visible
CREATE POLICY "Public can read published events"
  ON canonical_events FOR SELECT
  USING (status = 'published');

-- event_occurrences: visible if the parent event is published
CREATE POLICY "Public can read published event occurrences"
  ON event_occurrences FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM canonical_events ce
      WHERE ce.id = canonical_event_id
        AND ce.status = 'published'
    )
  );

-- event_tags: visible if the parent event is published
CREATE POLICY "Public can read tags for published events"
  ON event_tags FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM canonical_events ce
      WHERE ce.id = canonical_event_id
        AND ce.status = 'published'
    )
  );

-- event_links: visible if the parent event is published
CREATE POLICY "Public can read links for published events"
  ON event_links FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM canonical_events ce
      WHERE ce.id = canonical_event_id
        AND ce.status = 'published'
    )
  );

-- -------------------------
-- 3. Newsletter: anon can subscribe (INSERT only), never read
-- -------------------------
DO $$
BEGIN
  IF to_regclass('public.newsletter_subscribers') IS NOT NULL THEN
    CREATE POLICY "Anyone can subscribe to newsletter"
      ON newsletter_subscribers FOR INSERT
      WITH CHECK (true);
  END IF;
END $$;

-- -------------------------
-- 4. Admin-only tables: NO public policies
--    (sources, source_fetch_runs, raw_events, dedupe_candidates, review_queue)
--    service_role bypasses RLS automatically — these are safe.
-- -------------------------
-- No policies created for these tables intentionally.
-- Any direct anon/authenticated access will be denied by default.
