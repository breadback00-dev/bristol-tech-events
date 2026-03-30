INSERT INTO sources (name, base_url, ingest_method, rate_limit_ms, status)
SELECT 'Future Leap', 'https://futureleap.co.uk', 'scrape', 2000, 'active'
WHERE NOT EXISTS (
  SELECT 1
  FROM sources
  WHERE name = 'Future Leap'
);
