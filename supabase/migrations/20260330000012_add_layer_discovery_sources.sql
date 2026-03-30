INSERT INTO sources (
  name,
  base_url,
  ingest_method,
  status,
  robots_txt_allows_scraping,
  rate_limit_ms
)
SELECT *
FROM (
  VALUES
    ('Bristol AI Discovery (Eventbrite)', 'https://www.eventbrite.co.uk/d/united-kingdom--bristol/ai--events/', 'scrape', 'active', true, 1500),
    ('Bristol Founder Discovery (Eventbrite)', 'https://www.eventbrite.co.uk/d/united-kingdom--bristol/startup--events/', 'scrape', 'active', true, 1500),
    ('Bristol Cyber Discovery (Eventbrite)', 'https://www.eventbrite.co.uk/d/united-kingdom--bristol/cyber-security--events/', 'scrape', 'active', true, 1500),
    ('Bristol Networking Discovery (Eventbrite)', 'https://www.eventbrite.co.uk/d/united-kingdom--bristol/networking--events/', 'scrape', 'active', true, 1500),
    ('Bristol Talks Discovery (Eventbrite)', 'https://www.eventbrite.co.uk/d/united-kingdom--bristol/talks--events/', 'scrape', 'active', true, 1500),
    ('Bristol Workshop Discovery (Eventbrite)', 'https://www.eventbrite.co.uk/d/united-kingdom--bristol/workshop--events/', 'scrape', 'active', true, 1500),
    ('Bristol Green Tech Discovery (Eventbrite)', 'https://www.eventbrite.co.uk/d/united-kingdom--bristol/sustainability--events/', 'scrape', 'active', true, 1500),
    ('Bristol Creative Tech Discovery (Eventbrite)', 'https://www.eventbrite.co.uk/d/united-kingdom--bristol/design--events/', 'scrape', 'active', true, 1500),
    ('Bristol Blockchain Discovery (Eventbrite)', 'https://www.eventbrite.co.uk/d/united-kingdom--bristol/web3--events/', 'scrape', 'active', true, 1500)
) AS new_sources(name, base_url, ingest_method, status, robots_txt_allows_scraping, rate_limit_ms)
WHERE NOT EXISTS (
  SELECT 1
  FROM sources s
  WHERE s.name = new_sources.name
);
