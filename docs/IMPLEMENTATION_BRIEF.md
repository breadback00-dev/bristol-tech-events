# Implementation Brief

Workspace:

`c:\Users\OYE\Projects\17_bristol_tech`

## Product Direction

- This is a Bristol-first tech event platform.
- The default experience must remain focused on Bristol.
- We also want a simple secondary concept: `Near Bristol`.
- Nearby events should be represented by recognizable towns/cities, not raw radius bands.
- Initial nearby examples:
  - Bath
  - Cheltenham
  - Cardiff
  - Swindon
- Do not turn this into a generic South West events directory.

## Main Goals

1. Fix all important issues identified in audit.
2. Fix broken event detail pages properly.
3. Implement the cleanest setup for Bristol + Near Bristol filtering.
4. Create the best foundation for adding more Bristol and near-Bristol community event sources.

## Implementation Priorities

### P0

- Protect all admin pages and server actions with proper auth/authorization.
- Remove or hide public admin entry points unless the user is authorized.
- Fix broken event detail routing so clicking an event title no longer 404s.
- Keep event detail pages as first-class internal pages.
- Fix the review queue rejection bug:
  - current code writes `canonical_events.status = 'rejected'`
  - schema only allows `draft | published | cancelled | uncertain`
- Fix manual event datetime parsing so Europe/London handling is correct.
- Implement real newsletter unsubscribe flow.
- Enforce newsletter confirmation token expiry.
- Ensure sponsor ranking respects `sponsor_expires_at`.

### P1

- Reduce or prevent duplicate venue creation in manual event entry.
- Add `schema.org/Event` JSON-LD to event detail pages.
- Add or improve tests around:
  - event detail routing
  - newsletter confirm/unsubscribe/expiry
  - review queue actions
  - datetime conversion
  - filtering logic touched by changes

### P2

- Implement a clean Bristol + Near Bristol geography model.
- Keep homepage/feed Bristol-only by default.
- Add a lightweight way to include or browse `Near Bristol`.
- Add support for named nearby places, not distance bands.
- Nearby events must always be clearly labeled by place.

### P3

- Build a scalable source-expansion framework.
- Preserve the adapter-per-source pattern.
- Prefer deterministic extraction in this order:
  1. official API
  2. structured data / embedded JSON / feed
  3. stable HTML scraping
  4. human review fallback
- Do not use LLM extraction as the primary parser.

## Geography Model

Recommended event-level model:

- top-level scope:
  - `bristol`
  - `near_bristol`
- specific place:
  - `bristol`
  - `bath`
  - `cheltenham`
  - `cardiff`
  - `swindon`

Product rules:

- Bristol remains the default feed.
- `Near Bristol` is secondary and opt-in.
- Nearby events should never overwhelm the main Bristol feed.
- Internal distance/travel logic may be used for classification, but raw radius should not be the primary UI.

## Event Detail Fix

Recommended direction:

- Keep route shape as `/events/[slug]`.
- Stop relying on partial UUID lookups for event resolution.
- Use a full stable identifier or dedicated slug strategy.
- Keep `Get tickets` as the external source CTA.
- Add tests covering:
  - list page -> detail page
  - metadata generation
  - invalid slug -> 404
  - ticket CTA remains external

## Minimum Fields Per Source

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
- tags where obvious

## Ranked Source Targets

1. techSPARK
2. Engine Shed / Bristol Innovations
3. South West Founders
4. The AI Meetup (Bristol)
5. Byte Size Cyber
6. techSPARK Bath / Third Thursday
7. Tramshed Tech (Cardiff)
8. CyNam / Hub8 (Cheltenham)
9. Tech Connect (Swindon)
10. Swindon Technology Symposium

## Suggested Delivery Order

1. Inspect current implementation and identify exact files to change.
2. Implement P0 fixes.
3. Implement the proper event detail page fix.
4. Implement geography data model and Bristol/Near Bristol/place handling.
5. Implement or scaffold source-expansion improvements.
6. Run verification/tests where possible.
7. Summarize:
   - what changed
   - what remains
   - assumptions made
   - blockers/risks
