# Bristol Tech Events — Session Summary

_This file persists across /clear. Keep it current. Update after each milestone or significant session._

---

## Project State (last updated: 2026-03-30)

**Current milestone:** Post-M4 expansion and hardening in progress

### What exists and works
- **Meetup RSS adapter** (`src/adapters/meetup-rss.ts`) — 16 Bristol groups, cursor pagination
- **Eventbrite Playwright scraper** (`src/adapters/eventbrite-scraper.ts`) — uses `window.__SERVER_DATA__` JSON (see ADR-007)
- **techSPARK Playwright scraper** (`src/adapters/techspark-scraper.ts`) — JSON-LD first, DOM fallback
- **Engine Shed Playwright scraper** (`src/adapters/engine-shed-scraper.ts`) — JSON-LD first, DOM fallback
- **SETsquared Playwright scraper** (`src/adapters/setsquared-scraper.ts`) — JSON-LD first, DOM fallback
- **Future Leap scraper** (`src/adapters/future-leap-scraper.ts`) — Bristol sustainability/founder-adjacent source
- **UWE Future Space / Enterprise scraper** (`src/adapters/uwe-events-scraper.ts`) — structured university event extraction
- **Watershed scraper** (`src/adapters/watershed-scraper.ts`) — creative-tech filtering over Watershed/Pervasive Media Studio listings
- **South West Founders adapter** (`src/adapters/south-west-founders-eventbrite.ts`) — dedicated founder-specific Eventbrite source
- **Tramshed Tech scraper** (`src/adapters/tramshed-tech-scraper.ts`) — Cardiff near-Bristol startup/community source
- **CyNam scraper** (`src/adapters/cynam-scraper.ts`) — Cheltenham cyber/deep-tech source
- **Hub8 scraper** (`src/adapters/hub8-scraper.ts`) — Cheltenham founder/community source
- **Cyber Innovation Hub scraper** (`src/adapters/cyber-innovation-hub-scraper.ts`) — Newport cyber source
- **Layered Eventbrite discovery** (`src/adapters/layered-eventbrite.ts`) — AI, founder, cyber, networking, talks, workshop, green-tech, creative-tech, blockchain
- **Ingestion service** (`src/services/ingestion/`) — raw event storage, fetch run logging, `source_fetch_runs` audit trail
- **Source registry/foundation** (`src/services/ingestion/source-registry.ts`) — ranked source targets, discovery watchlist, extraction tiers, minimum fields
- **Change detector** (`src/services/ingestion/change-detector.ts`) — detectChanges() compares snapshots, normalises date equality
- **Normalization service** (`src/services/normalization/`) — location filter, date normalizer (UTC), expanded tag/layer inference
- **runNormalization()** — processes raw → canonical; integrates full dedupe pipeline on every new event
- **Tier 1 exact dedupe** (`src/services/deduplication/tier1-exact.ts`) — normalised title match
- **Tier 2 fuzzy dedupe** (`src/services/deduplication/tier2-fuzzy.ts`) — Jaro-Winkler + same calendar day
- **Tier 3 semantic dedupe** (`src/services/deduplication/tier3-semantic.ts`) — OpenAI embeddings + pgvector
- **Dedupe pipeline** (`src/services/deduplication/pipeline.ts`) — runs all tiers, gracefully skips tier 3 if no OPENAI_API_KEY
- **Ranking algorithm** (`src/lib/ranking.ts`) — proximity (0.5) + quality (0.35) + source confidence (0.15), sponsored boost with expiry handling
- **Admin auth** (`src/lib/admin-auth.ts`, `app/admin/actions.ts`) — login gating for admin flows
- **Admin dashboard** (`app/admin/`) — fetch runs, raw events, stats, data-quality snapshot; links to Review Queue + Add Event
- **Admin review queue** (`app/admin/review-queue/`) — shows pending items, approve/reject server actions
- **Admin add event** (`app/admin/add-event/`) — manual event entry form with validation, venue creation, tag inference
- **Public homepage** (`app/page.tsx`) — ranked events, tag filter UI, geo filter, view toggle, newsletter signup
- **Calendar/list utilities** (`src/lib/calendar-utils.ts`, `app/components/CalendarView.tsx`, `app/components/ViewToggle.tsx`)
- **Tag filter** (`app/components/TagFilter.tsx`) — URL-based (?tag=ai), client component
- **Geo filter** (`app/components/GeoFilter.tsx`) — Bristol-first with optional Near Bristol places
- **Event detail pages** (`app/events/[slug]/page.tsx`) — SEO slug handling plus schema.org/Event JSON-LD helpers in `src/lib/event-detail.ts`
- **SEO landing pages** — `/this-week`, `/free-events`, `/founder-events`, `/ai-events`, `/cyber-events`, `/green-tech-events`, `/creative-tech-events`, `/networking-events`, `/talks-events`, `/blockchain-events`
- **robots.txt** (`app/robots.txt/route.ts`) — static, allows all bots
- **sitemap.xml** (`app/sitemap.xml/route.ts`) — dynamic, all published events + static pages
- **Newsletter generator** (`src/services/delivery/newsletter-generator.ts`) — buildDigestHtml + generateWeeklyDigest
- **Resend client** (`src/services/delivery/resend-client.ts`) — sendWeeklyDigest + sendConfirmationEmail with updated coverage
- **Newsletter subscribe/confirm APIs** — GDPR double opt-in with token/confirmation hardening
- **Inngest weekly-digest job** — runs every Monday 08:00 UTC
- **Backfill script** (`src/scripts/backfill-tags.ts`) — reapply tag inference after taxonomy changes
- **Docs added** — `docs/IMPLEMENTATION_BRIEF.md`, `docs/OPERATIONS_RUNBOOK.md`, `docs/SOURCES_AND_GEO_NOTES.md`

### Current verification snapshot
- Latest full `npm test`: `594/598` tests passing across `51` test files
- Known failing tests:
  - `app/admin/add-event/__tests__/actions.test.ts`
  - `src/lib/__tests__/ranking-final.test.ts`
  - `src/services/normalization/__tests__/tag-inferrer-extended.test.ts` (2 assertions)

### Key numbers
- Test count: 598 total, 594 currently passing
- Category/landing routes: 10 (`this-week`, `free-events`, `founder-events`, `ai-events`, `cyber-events`, `green-tech-events`, `creative-tech-events`, `networking-events`, `talks-events`, `blockchain-events`)
- Geo places supported: Bristol, Bath, Cheltenham, Cardiff, Newport, Swindon

---

## Decisions Made
See `docs/decisions.md` for full ADRs. Summary:
- Inngest for job scheduling (ADR-001)
- raw_events immutable (ADR-002)
- LLM as fallback only (ADR-003)
- Admin-only for MVP, no organiser self-serve (ADR-004) — admin add-event form built instead of public submission
- Weekly digest newsletter, not real-time (ADR-005)
- Sponsored events schema fields ready from day one (ADR-006)
- Eventbrite Playwright scraper not API (ADR-007)
- New scrapers use JSON-LD first, DOM fallback (established pattern in M3)
- Event slugs derived from title + UUID prefix — no slug DB column needed (M4)
- Bristol stays default; Near Bristol is opt-in and place-based, not radius-based
- Discovery sources can be live ingestion targets or paused watchlist leads depending on feed quality

---

## How to resume after /clear
1. Read this file first
2. Read CLAUDE.md for code standards and context rules
3. Check `docs/bugs.md` if debugging
4. Read `docs/OPERATIONS_RUNBOOK.md` if touching migrations/ingestion/backfills
5. Read `docs/SOURCES_AND_GEO_NOTES.md` if touching source expansion or Near Bristol logic
6. Fix the 4 currently failing tests before shipping the March 29-30 expansion work
