INSERT INTO sources (name, base_url, ingest_method, rate_limit_ms, status)
SELECT 'Watershed / Pervasive Media Studio', 'https://www.watershed.co.uk/whatson', 'scrape', 2000, 'active'
WHERE NOT EXISTS (
  SELECT 1
  FROM sources
  WHERE name = 'Watershed / Pervasive Media Studio'
);

INSERT INTO sources (name, base_url, ingest_method, rate_limit_ms, status)
SELECT 'South West Founders', 'https://www.eventbrite.co.uk/d/united-kingdom--bristol/south-west-founders--events/', 'scrape', 2000, 'active'
WHERE NOT EXISTS (
  SELECT 1
  FROM sources
  WHERE name = 'South West Founders'
);
