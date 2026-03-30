# Sources And Geo Notes

## Geo UX Decision

User-facing geography should be:

- `Bristol`
- `Near Bristol`

Nearby events should be shown using recognizable places, for example:

- Bath
- Cheltenham
- Cardiff
- Newport
- Swindon

This should not become a distance-first product like:

- 10 miles
- 20 miles
- 30 miles

Reason:

- users think in towns/cities, not radius bands
- the platform stays Bristol-first
- nearby events remain useful without overwhelming the core identity

## Source Ranking Notes

### 1. techSPARK

Why:

- Strong ecosystem hub across Bristol and the wider region
- Surfaces multiple sub-communities and event streams

Useful entry points:

- https://techspark.co/calendar/
- https://techspark.co/get-involved/
- https://techspark.co/company/techspark/

Likely extraction approach:

- scrape structured calendar/listing pages
- treat named community/event streams as separate source definitions when needed

### 2. Engine Shed / Bristol Innovations

Why:

- High-signal Bristol startup/innovation venue
- Strong founder relevance

Useful entry points:

- https://engine-shed.co.uk/
- https://engine-shed.co.uk/about/

Likely extraction approach:

- event-list page scrape
- follow detail pages for richer metadata

### 3. South West Founders

Why:

- Founder-specific and high relevance

Useful entry points:

- surfaced via techSPARK community ecosystem

Likely extraction approach:

- use dedicated Eventbrite search/series surface when live
- fall back to techSPARK discovery pages for source-of-truth checks

### 4. The AI Meetup (Bristol)

Why:

- High relevance to existing AI category pages

Likely extraction approach:

- Meetup/Eventbrite/community page depending on publication channel

### 5. Byte Size Cyber

Why:

- Good niche vertical for Bristol and nearby cluster overlap

Likely extraction approach:

- inspect source of truth for listings
- use organizer page or event platform source

### 6. techSPARK Bath / Third Thursday

Why:

- Best first nearby-city expansion for Bath

Useful entry points:

- https://www.meetup.com/bathspark/
- https://www.visitwest.co.uk/information/listings/third-thursday-with-techspark-p3794413
- https://techspark.co/get-involved/

Likely extraction approach:

- use Meetup where possible
- otherwise scrape stable listing pages

### 7. Tramshed Tech (Cardiff)

Why:

- Strong Cardiff startup/tech operator

Useful entry points:

- https://www.tramshedtech.co.uk/events/
- https://www.tramshedtech.co.uk/

Likely extraction approach:

- scrape event listing and detail pages

### 7b. Cyber Innovation Hub (Newport)

Why:

- Strongest realistic Newport cyber and resilience signal
- Some events spill across Newport and Cardiff, which still fits Near Bristol well

Useful entry points:

- https://cyberinnovationhub.wales/events/

Likely extraction approach:

- scrape structured event cards
- classify by actual city/postcode from each listing

### 8. CyNam / Hub8 (Cheltenham)

Why:

- High-quality cyber/deep-tech signal for Cheltenham

Useful entry points:

- https://cynam.org/
- https://cynam.org/what-we-do/
- https://hub8and.co/events/

Likely extraction approach:

- scrape event listing pages first
- follow event pages for normalized details

### 9. Tech Connect (Swindon)

Why:

- Relevant near-Bristol community

Likely extraction approach:

- inspect source of truth and choose structured publication source if available

### 10. Swindon Technology Symposium

Why:

- Useful fallback Swindon event stream

Useful entry point:

- https://www.meetup.com/swindon-technology-symposium-sts/

Likely extraction approach:

- Meetup-based extraction

## Bristol Hidden-Source Discovery Watchlist

These are worth actively mining because they often surface Bristol tech events that do not appear in the obvious citywide searches.

### Live now

- Engine Shed / Bristol Innovations
- techSPARK
- Layer discovery Eventbrite searches
  - AI
  - Founder
  - Cyber
  - Networking
  - Talks
  - Workshop
  - Green Tech
  - Creative Tech
  - Blockchain
- Watershed / Pervasive Media Studio
- Future Leap
- UWE Future Space / Enterprise
- South West Founders
- Bristol Meetup Network
  - includes less-obvious Bristol groups such as:
    - Techie Brekkie
    - The Bristol Tech Symposium
    - Tech Ethics Bristol
    - Bristol Technology Group
  - includes topic-depth groups for thin layers such as:
    - Green Tech South West
    - CodeHub Bristol
    - Software Crafters Bristol
    - IBM Code Bristol
    - OffChain Bristol
    - Bristol Crypto & Web3 Meetup Group

### Coworking watchlist added

- Runway East Bristol
- Square Works Bristol
- DeskLodge Bristol

Current status:

- `Runway East Bristol`: public Bristol location page found, but no stable public events listing yet
- `Square Works Bristol`: public site/blog found, but no stable dated event listing yet
- `DeskLodge Bristol`: community/event posts found, but not yet as a reliable structured event feed

Execution rule:

- keep these in the source foundation now
- treat them as `human_review` / watchlist until a stable public event surface is confirmed
- do not create low-quality pseudo-events from venue marketing pages

### Next watchlist candidates

- Runway East Bristol
- Bristol Technology Festival partner/event surfaces

Discovery rule:

- prefer structured event feeds and organizer pages first
- use these surfaces both as direct sources and as discovery leads for additional organizers/platforms
- keep Bristol Technology Festival partner discovery paused until partner-hosted event links can be extracted reliably enough to avoid noise

## Extraction Rules

Priority order:

1. official API
2. structured feed / embedded JSON / JSON-LD
3. stable HTML selectors
4. human review fallback

Minimum extracted fields:

- title
- source URL
- external ID if available
- start/end datetime
- venue name
- town/city
- postcode if available
- description
- organizer name
- ticket URL
- free/paid signal
- obvious tags
