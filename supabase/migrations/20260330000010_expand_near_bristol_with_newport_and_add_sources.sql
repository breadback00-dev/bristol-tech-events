ALTER TABLE canonical_events DROP CONSTRAINT IF EXISTS canonical_events_geo_place_check;

ALTER TABLE canonical_events
  ADD CONSTRAINT canonical_events_geo_place_check
  CHECK (geo_place IN ('bristol', 'bath', 'cheltenham', 'cardiff', 'swindon', 'newport'));

INSERT INTO sources (name, base_url, ingest_method, rate_limit_ms, status)
SELECT 'Tramshed Tech (Cardiff)', 'https://www.tramshedtech.co.uk/events/', 'scrape', 2000, 'active'
WHERE NOT EXISTS (
  SELECT 1 FROM sources WHERE name = 'Tramshed Tech (Cardiff)'
);

INSERT INTO sources (name, base_url, ingest_method, rate_limit_ms, status)
SELECT 'CyNam (Cheltenham)', 'https://cynam.org/events/', 'scrape', 2000, 'active'
WHERE NOT EXISTS (
  SELECT 1 FROM sources WHERE name = 'CyNam (Cheltenham)'
);

INSERT INTO sources (name, base_url, ingest_method, rate_limit_ms, status)
SELECT 'Hub8 (Cheltenham)', 'https://hub8and.co/events/', 'scrape', 2000, 'active'
WHERE NOT EXISTS (
  SELECT 1 FROM sources WHERE name = 'Hub8 (Cheltenham)'
);

INSERT INTO sources (name, base_url, ingest_method, rate_limit_ms, status)
SELECT 'Cyber Innovation Hub (Newport)', 'https://cyberinnovationhub.wales/events/', 'scrape', 2000, 'active'
WHERE NOT EXISTS (
  SELECT 1 FROM sources WHERE name = 'Cyber Innovation Hub (Newport)'
);
