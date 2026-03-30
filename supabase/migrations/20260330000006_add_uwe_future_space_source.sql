INSERT INTO sources (name, base_url, ingest_method, rate_limit_ms, status)
SELECT 'UWE Future Space / Enterprise', 'https://www.uwe.ac.uk/events/bristol-distinguished-address-series', 'scrape', 2000, 'active'
WHERE NOT EXISTS (
  SELECT 1
  FROM sources
  WHERE name = 'UWE Future Space / Enterprise'
);
