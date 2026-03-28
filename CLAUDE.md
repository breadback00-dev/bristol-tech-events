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
- Before deployment: read docs/decisions.md
- Before debugging: check docs/bugs.md for known root causes
- Before setting up environment: read docs/key_facts.md
