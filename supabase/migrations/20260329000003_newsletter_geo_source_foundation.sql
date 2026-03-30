-- Newsletter confirmation expiry + unsubscribe token support
DO $$
BEGIN
  IF to_regclass('public.newsletter_subscribers') IS NOT NULL THEN
    ALTER TABLE newsletter_subscribers
      ADD COLUMN IF NOT EXISTS confirmation_expires_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS unsubscribe_token TEXT UNIQUE;

    UPDATE newsletter_subscribers
    SET
      confirmation_expires_at = COALESCE(confirmation_expires_at, subscribed_at + INTERVAL '48 hours'),
      unsubscribe_token = COALESCE(unsubscribe_token, uuid_generate_v4()::TEXT)
    WHERE confirmation_expires_at IS NULL OR unsubscribe_token IS NULL;

    CREATE INDEX IF NOT EXISTS idx_newsletter_unsubscribe_token
      ON newsletter_subscribers(unsubscribe_token);
  END IF;
END $$;

-- Bristol + Near Bristol geography model
ALTER TABLE canonical_events
  ADD COLUMN IF NOT EXISTS geo_scope TEXT,
  ADD COLUMN IF NOT EXISTS geo_place TEXT;

UPDATE canonical_events
SET
  geo_scope = COALESCE(geo_scope, 'bristol'),
  geo_place = COALESCE(geo_place, 'bristol')
WHERE geo_scope IS NULL OR geo_place IS NULL;

ALTER TABLE canonical_events
  ALTER COLUMN geo_scope SET DEFAULT 'bristol',
  ALTER COLUMN geo_place SET DEFAULT 'bristol';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'canonical_events_geo_scope_check'
  ) THEN
    ALTER TABLE canonical_events
      ADD CONSTRAINT canonical_events_geo_scope_check
      CHECK (geo_scope IN ('bristol', 'near_bristol'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'canonical_events_geo_place_check'
  ) THEN
    ALTER TABLE canonical_events
      ADD CONSTRAINT canonical_events_geo_place_check
      CHECK (geo_place IN ('bristol', 'bath', 'cheltenham', 'cardiff', 'swindon'));
  END IF;
END $$;

ALTER TABLE canonical_events
  ALTER COLUMN geo_scope SET NOT NULL,
  ALTER COLUMN geo_place SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_canonical_events_geo_scope_start
  ON canonical_events(geo_scope, start_at);

CREATE INDEX IF NOT EXISTS idx_canonical_events_geo_place_start
  ON canonical_events(geo_place, start_at);
