# Bristol Tech Events

A curated aggregator of Bristol tech events. Ingests from Meetup, Eventbrite, and Bristol-specific sources. Deduplicates and publishes a clean weekly feed.

## Tech Stack
- Framework: Next.js 15 (App Router)
- Language: TypeScript (strict mode)
- Database: Supabase (PostgreSQL + pgvector + PostGIS)
- Styling: Tailwind CSS v4
- Testing: Vitest
- Jobs: Inngest
- Email: Resend
- Scraping: Playwright
- Deployment: Vercel

## Project Structure
```
app/                 → Next.js pages and API routes
src/
  adapters/          → One file per source (meetup.ts, eventbrite.ts, techspark.ts...)
  services/
    ingestion/       → Pull from sources, store raw_events
    normalization/   → Standardise dates, venues, tags
    deduplication/   → 4-tier dedupe pipeline
    delivery/        → Public API, newsletter generation
  lib/               → Supabase client, shared utilities
  types/             → Domain types (kept in sync with DB schema)
  scripts/           → One-off and manual run scripts
supabase/
  migrations/        → SQL migrations (never edit applied migrations)
docs/
  decisions.md       → ADRs
  bugs.md            → Root causes and regression test locations
  key_facts.md       → Ports, env vars, service dashboards
```

## Commands
- Install: `npm install`
- Dev server: `npm run dev`
- Build: `npm run build`
- Test: `npm run test`
- Lint: `npm run lint`
- Format: `npm run format`
- DB migrate: `npm run db:migrate`
- DB types: `npm run db:types`
- Manual ingest: `npm run ingest`
- Inngest local: `npx inngest-cli@latest dev`

## Code Standards
- TypeScript strict mode — no `any`, no `@ts-ignore`
- All dates stored as UTC in the database; display conversion at the UI layer only
- Every adapter must implement the `SourceAdapter` interface from `src/types/index.ts`
- `raw_events` rows are IMMUTABLE after insertion — never write UPDATE against this table
- LLM calls are fallback only — always try deterministic extraction first
- Every new adapter requires fixture tests using real scraped/API response samples

## Current Milestone
**Active: M4 — Quality + SEO**

### M1 — Foundation ✅ Complete
- Meetup RSS adapter (16 Bristol groups, 22 tests)
- Eventbrite Playwright scraper (23 tests)
- Ingestion service — raw event storage + fetch run logging
- Admin dashboard at /admin (read-only)
- 59 tests passing

### M2 — Normalization + Dedupe ✅ Complete (core)
- [x] Normalization service (date/time/UTC, venue/location filter, tag inferrer)
- [x] runNormalization() pipeline → 26 published events from 109 raw
- [x] Public homepage at / (upcoming events, tags, venue, ticket link)
- [ ] Tier 1 + Tier 2 deduplication (src/services/deduplication/ — deferred to M4)
- [ ] Event detail pages at /events/[slug] — deferred to M4
- [ ] Tag filter UI on homepage — deferred to M4
- 119 tests at M2 end

### M3 — Bristol Sources + Newsletter 🔄 In Progress
- [x] techSPARK Playwright scraper (JSON-LD + DOM fallback, 20 tests)
- [x] Engine Shed Playwright scraper (JSON-LD + DOM fallback, 17 tests)
- [x] SETsquared Playwright scraper (JSON-LD + DOM fallback, 16 tests)
- [x] pgvector HNSW index + find_similar_events() SQL function
- [x] Tier 3 semantic dedupe (embedCanonicalEvent + runTier3Deduplication, 10 tests)
- [x] Change detector (detectChanges + formatChangeReason, 17 tests)
- [x] Admin review queue — /admin/review-queue (server actions: approve/reject)
- [x] Newsletter generator — buildDigestHtml + generateWeeklyDigest (13 tests)
- [x] Resend client — sendWeeklyDigest + sendConfirmationEmail
- [x] Newsletter subscribe/confirm API routes — GDPR double opt-in
- [x] newsletter_subscribers DB table (migration 2)
- [x] Inngest weekly-digest job (`src/inngest/functions/weekly-digest.ts`) + serve handler
- [x] Newsletter signup form on homepage (client component, double opt-in UX)
- Source seeds for techSPARK/Engine Shed/SETsquared already in migration 1
- 218 tests passing total

### M3 ✅ Complete

### M4 — Quality + SEO ✅ Complete
- [x] Tier 1 exact deduplication + Tier 2 fuzzy deduplication (Jaro-Winkler + same-day)
- [x] Dedup pipeline wired into runNormalization()
- [x] Event detail pages at /events/[slug] (SEO-friendly slug, OG metadata)
- [x] Tag filter UI on homepage (URL-based)
- [x] SEO landing pages: /this-week, /free-events, /founder-events, /ai-events
- [x] robots.txt + dynamic sitemap.xml
- [x] Ranking algorithm (proximity + quality + source confidence + sponsored boost)
- [x] Admin "Add Event" form at /admin/add-event
- [x] 500 tests passing

## Gotchas
_Rules added here after real mistakes. Do not remove entries._

## Context Rules

### For Bug Fixes
- Read the failing test first, understand the root cause before touching code
- Write a regression test, then fix
- Add entry to docs/bugs.md with root cause + test location

### For New Adapters
- Scaffold the interface implementation first (no logic), then add parsing, then add fixture tests
- Fixtures must be real payloads from the actual source — no made-up test data
- Schema change first → update types → update tests → then implementation

### For New Features
- Plan before coding for anything touching 3+ files
- Write tests alongside implementation, not after
- Commit after each completed unit

### For Refactoring
- Do not change functionality
- Tests must stay green throughout
- Proceed step by step, commit at each stable point

## Read When Needed
- **At the start of every session (especially after /clear): read bristol_SUMMARY.md**
- Before deployment: read docs/decisions.md
- Before debugging: check docs/bugs.md for known root causes
- Before setting up environment: read docs/key_facts.md
- Full session history: bristol_LOG.md
