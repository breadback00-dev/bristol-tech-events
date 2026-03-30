INSERT INTO sources (name, base_url, ingest_method, rate_limit_ms, status)
SELECT 'Runway East Bristol', 'https://runwayea.st/office-spaces-locations/bristol-bridge', 'manual', 2000, 'paused'
WHERE NOT EXISTS (
  SELECT 1
  FROM sources
  WHERE name = 'Runway East Bristol'
);

INSERT INTO sources (name, base_url, ingest_method, rate_limit_ms, status)
SELECT 'Square Works Bristol', 'https://squareworksbristol.com/', 'manual', 2000, 'paused'
WHERE NOT EXISTS (
  SELECT 1
  FROM sources
  WHERE name = 'Square Works Bristol'
);

INSERT INTO sources (name, base_url, ingest_method, rate_limit_ms, status)
SELECT 'DeskLodge Bristol', 'https://www.desklodge.com/locations/bristol/desklodge-house', 'manual', 2000, 'paused'
WHERE NOT EXISTS (
  SELECT 1
  FROM sources
  WHERE name = 'DeskLodge Bristol'
);
