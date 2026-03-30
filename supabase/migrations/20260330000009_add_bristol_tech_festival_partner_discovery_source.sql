INSERT INTO sources (name, base_url, ingest_method, rate_limit_ms, status)
SELECT 'Bristol Technology Festival partner discovery', 'https://engine-shed.co.uk/bristol-technology-festival/', 'manual', 2000, 'paused'
WHERE NOT EXISTS (
  SELECT 1
  FROM sources
  WHERE name = 'Bristol Technology Festival partner discovery'
);
