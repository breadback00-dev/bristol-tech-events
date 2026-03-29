# Bristol Tech Events — Session Summary

_This file persists across /clear. Keep it current. Update after each milestone or significant session._

---

## Project State (last updated: 2026-03-28)

**Current milestone:** M4 ✅ Complete — next is deployment prep or M5 (if defined)

### What exists and works
- **Meetup RSS adapter** (`src/adapters/meetup-rss.ts`) — 16 Bristol groups, cursor pagination
- **Eventbrite Playwright scraper** (`src/adapters/eventbrite-scraper.ts`) — uses `window.__SERVER_DATA__` JSON (see ADR-007)
- **techSPARK Playwright scraper** (`src/adapters/techspark-scraper.ts`) — JSON-LD first, DOM fallback
- **Engine Shed Playwright scraper** (`src/adapters/engine-shed-scraper.ts`) — JSON-LD first, DOM fallback
- **SETsquared Playwright scraper** (`src/adapters/setsquared-scraper.ts`) — JSON-LD first, DOM fallback
- **Ingestion service** (`src/services/ingestion/`) — raw event storage, fetch run logging, `source_fetch_runs` audit trail
- **Change detector** (`src/services/ingestion/change-detector.ts`) — detectChanges() compares snapshots, normalises date equality
- **Normalization service** (`src/services/normalization/`) — location filter, date normalizer (UTC), tag inferrer
- **runNormalization()** — processes raw → canonical; integrates full dedupe pipeline on every new event
- **Tier 1 exact dedupe** (`src/services/deduplication/tier1-exact.ts`) — normalised title match
- **Tier 2 fuzzy dedupe** (`src/services/deduplication/tier2-fuzzy.ts`) — Jaro-Winkler + same calendar day
- **Tier 3 semantic dedupe** (`src/services/deduplication/tier3-semantic.ts`) — OpenAI embeddings + pgvector
- **Dedupe pipeline** (`src/services/deduplication/pipeline.ts`) — runs all tiers, gracefully skips tier 3 if no OPENAI_API_KEY
- **Ranking algorithm** (`src/lib/ranking.ts`) — proximity (0.5) + quality (0.35) + source confidence (0.15), sponsored boost
- **Admin dashboard** (`app/admin/`) — fetch runs, raw events, stats; links to Review Queue + Add Event
- **Admin review queue** (`app/admin/review-queue/`) — shows pending items, approve/reject server actions
- **Admin add event** (`app/admin/add-event/`) — manual event entry form with validation, venue creation, tag inference
- **Public homepage** (`app/page.tsx`) — ranked events, tag filter UI, newsletter signup
- **Tag filter** (`app/components/TagFilter.tsx`) — URL-based (?tag=ai), client component
- **Event detail pages** (`app/events/[slug]/page.tsx`) — SEO slug = kebab-title-{id-prefix}, full OG metadata
- **SEO landing pages** — `/this-week`, `/free-events`, `/founder-events`, `/ai-events`
- **robots.txt** (`app/robots.txt/route.ts`) — static, allows all bots
- **sitemap.xml** (`app/sitemap.xml/route.ts`) — dynamic, all published events + static pages
- **Newsletter generator** (`src/services/delivery/newsletter-generator.ts`) — buildDigestHtml + generateWeeklyDigest
- **Resend client** (`src/services/delivery/resend-client.ts`) — sendWeeklyDigest + sendConfirmationEmail
- **Newsletter subscribe/confirm APIs** — GDPR double opt-in
- **Inngest weekly-digest job** — runs every Monday 08:00 UTC
- **500 tests passing**

### M4 ✅ Complete

### Key numbers
- Test count: 500
- Routes: 15 (including 4 SEO landing pages, event detail, sitemap, robots.txt)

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

---

## How to resume after /clear
1. Read this file first
2. Read CLAUDE.md for code standards and context rules
3. Check `docs/bugs.md` if debugging
4. M4 complete — next steps: deployment (Vercel), Inngest prod setup, or new milestone
