# Bristol Tech Events Platform — Project Spec

**Date:** 2026-03-28
**Status:** Pre-build
**Vision:** The single most trusted, curated, and current feed of Bristol's tech events.

---

## 1. Problem Statement

Bristol's tech events are fragmented across Meetup, Eventbrite, LinkedIn, Slack groups, venue pages, and newsletters. No single source is complete, current, or trustworthy. The result: events get missed, organisers don't get the audience they deserve, and the community underperforms.

**The product exists to solve one thing:** *trust over coverage.*
A smaller, high-quality feed beats a large, stale one.

---

## 2. MVP Scope

**Launch with:**
> "The cleanest weekly feed of Bristol tech meetups, founder events, and startup community gatherings."

**Not in MVP:**
- Deep-tech / aerospace / university spin-outs (Phase 2)
- Map view (Phase 3)
- Hiring events / investor events (Phase 3)
- User profiles / social features (never, unless justified)

---

## 3. Technical Architecture

### Stack
| Layer | Technology | Why |
|---|---|---|
| Frontend | Next.js (App Router) | SEO-critical; static pages for events/categories |
| Database | Supabase (PostgreSQL) | Auth, realtime, PostGIS, pgvector built-in |
| Deployment | Vercel | Zero-config, Next.js native |
| Job Scheduling | Inngest or Trigger.dev | Reliable ingestion workflows, retries, observability |
| Caching / Rate Limiting | Upstash Redis | Per-source rate limiting and job state |
| Browser Automation | Playwright | Scraping sources without APIs |
| Email | Resend | Transactional + newsletter delivery |

### Services (4 discrete)

```
1. Ingestion Service    → Pull from sources on schedule
2. Normalization Service → Standardize dates, venues, tags
3. Deduplication Service → 4-tier dedupe + human review queue
4. Delivery Layer       → Public site, search API, newsletter, admin UI
```

Do NOT conflate these. Each service has its own logic, tests, and failure modes.

---

## 4. Data Model

### Core Tables

```sql
sources                  -- Meetup, Eventbrite, techSPARK, Engine Shed, etc.
source_fetch_runs        -- Audit trail of every ingestion run
raw_events               -- Immutable raw payload from each source
canonical_events         -- The single clean record shown to users
event_occurrences        -- One canonical event may have multiple dates
venues                   -- Normalised venue records
organizers               -- Groups / companies running events
event_tags               -- Sub-sectors: Deep Tech, Green Tech, Creative Tech, FinTech, Founder, Meetup
event_links              -- Ticket URLs, video links, source links
dedupe_candidates        -- Pairs under review
review_queue             -- Admin moderation items
```

### Key Fields on `canonical_events`

```
title, short_description, long_description
start_at, end_at, timezone
venue_id, organizer_id
primary_ticket_url
source_confidence (float)
canonical_confidence (float)
status: draft | published | cancelled | uncertain
quality_score (float)
```

### Key Fields on `raw_events`

```
source_id, external_id, source_url
fetched_at, raw_payload_json, raw_html_hash
parsed_snapshot_json
```

The `raw_html_hash` enables change detection on re-fetches without re-parsing.

---

## 5. Data Sources (Phase 1)

| Source | Method | Priority |
|---|---|---|
| Meetup.com | Official API | P0 |
| Eventbrite | Official API | P0 |
| techSPARK calendar | Playwright scrape | P0 |
| Engine Shed | Playwright scrape | P1 |
| SETsquared Bristol | Playwright scrape | P1 |
| Manual submissions | Admin form | P1 |
| Ticketmaster | API | P2 |
| University of Bristol | Playwright scrape | P2 |

### Ingestion Priority Order
1. Deterministic extraction (API JSON, schema.org/Event, known CSS selectors)
2. Structured HTML metadata
3. LLM fallback — ONLY for messy free-text, category inference, low-confidence dedupe

---

## 6. Deduplication Logic (4 Tiers)

**Tier 1 — Deterministic**
Same if: same external ID on same platform, or same normalised ticket URL.

**Tier 2 — Fuzzy**
Score based on: title similarity + start time within ±30min + venue similarity + organizer similarity.

**Tier 3 — Semantic**
pgvector embedding similarity on title + summary + venue + organizer context.

**Tier 4 — Human Review**
Gray zone scores → admin review queue. This is where quality is won or lost.

---

## 7. Development Milestones

### M1 — Foundation (Week 1)
- [ ] Repo setup, Supabase project, Vercel deployment
- [ ] Full schema + migrations
- [ ] Adapter interface (TypeScript abstract class/interface)
- [ ] Meetup adapter + Eventbrite adapter
- [ ] Raw event storage + fetch run logging
- [ ] Admin table view (read-only)
- [ ] 50+ tests on parsing + normalization

### M2 — Normalization + Dedupe (Week 2)
- [ ] Normalization service (date/time/timezone, venue names, postcode parsing)
- [ ] Tier 1 + Tier 2 deduplication
- [ ] Canonical event creation pipeline
- [ ] Public list page (sorted, filtered by tag)
- [ ] Event detail pages (static, SEO-optimised, schema.org/Event)
- [ ] Tag filter UI

### M3 — Bristol Sources + Newsletter (Week 3)
- [ ] Playwright scrapers: techSPARK, Engine Shed, SETsquared
- [ ] pgvector setup + Tier 3 semantic dedupe
- [ ] Admin review queue UI
- [ ] Change detection (date/venue/cancellation alerts)
- [ ] Newsletter generator (weekly digest)
- [ ] Resend integration + signup flow (GDPR-compliant)

### M4 — Quality + SEO (Week 4)
- [ ] Event submission form (organiser self-submit)
- [ ] Ranking algorithm (date proximity + source confidence + freshness)
- [ ] SEO landing pages: /this-week, /free-events, /founder-events, /ai-events
- [ ] robots.txt + sitemap
- [ ] Organiser profile pages
- [ ] Quality score tuning
- [ ] 500+ total automated tests

---

## 8. Claude Code Workflow (How We Build This)

This project follows the **5-Level Claude Code Framework** from the playbook.

### Level We're Targeting: 4 (Hooks) → 5 (Orchestration)

### 8a. Project Initialisation

Follow `01_STARTUP.md` exactly:
1. Git init + scaffold structure
2. Create `docs/` with `decisions.md`, `bugs.md`, `key_facts.md`
3. Generate `CLAUDE.md` (see Section 9)
4. Install skills (see Section 10)
5. Set up hooks (see Section 11)
6. First commit

### 8b. Agent Roles (Subagents)

Do NOT use one smart monolith. Split by role:

| Agent | Responsibility |
|---|---|
| `adapter-agent` | Build and maintain source connectors |
| `parser-agent` | Write extractors and normalization logic |
| `db-agent` | Schema design, indexes, migrations |
| `qa-agent` | Tests for dedupe, parsing edge cases, regressions |
| `ops-agent` | Cron jobs, retry logic, monitoring, alerting |
| `review-agent` | Skeptical reviewer (KISS, Style, Correctness, Milestone) |

### 8c. The Two-Claude Review Loop

Every milestone uses the **Writer → Skeptical Reviewer** pattern:
1. Writer agent implements milestone (e.g., reference `@PLAN-M2.md`)
2. Reviewer agent evaluates across 4 dimensions: KISS, CLAUDE.md style adherence, Correctness, Milestone Fulfillment
3. Reviewer uses "spine" instructions — no sycophancy, adversarial search for issues
4. Writer must address objections before milestone closes

### 8d. Context Management Rules

- **60% rule**: Quality degrades past 60% context. `/compact` at 70%, `/clear` at 90%
- **Dual-memory system**: Use `bristol_LOG.md` + `bristol_SUMMARY.md` for persistence across sessions
- **Milestone files**: `PLAN-M1.md`, `PLAN-M2.md` etc. — fresh agents load only the relevant milestone
- Use `/clear` at the start of each new session

### 8e. MCP Stack (~6 core)

| MCP Server | Use |
|---|---|
| Supabase MCP | Schema inspection, query real data, debug pipelines |
| GitHub MCP | PR management, issue tracking |
| Filesystem MCP | Local project files |
| Playwright MCP | Browser automation for scraper development |
| AgentMail | Async notifications (ingestion failures, review queue alerts) |
| Postgres MCP | Direct query access for migrations and debugging |

**Rule:** No more than 6 active MCP servers. Tool bloat degrades reasoning.

---

## 9. CLAUDE.md Structure (Seed)

```markdown
# Bristol Tech Events Platform

## Tech Stack
Next.js (App Router), TypeScript, Supabase, Vercel, Inngest, Playwright, Resend, pgvector

## Project Structure
src/app/          → Next.js pages and API routes
src/services/     → ingestion/, normalization/, deduplication/, delivery/
src/adapters/     → one file per source (meetup.ts, eventbrite.ts, etc.)
src/lib/          → shared utilities
supabase/         → migrations and seed data
docs/             → decisions.md, bugs.md, key_facts.md

## Commands
npm run dev        → local dev
npm run test       → run all tests
npm run db:migrate → apply migrations
npm run ingest     → trigger manual ingestion run

## Code Standards
- TypeScript strict mode, no `any`
- Each adapter must implement the `SourceAdapter` interface
- Raw events are IMMUTABLE after insertion
- All dates stored as UTC in the database
- LLM calls are fallback only — never primary parser
- Every new adapter requires fixture tests from real scraped pages

## Context Rules
- Bug fix: read the failing test first, fix root cause, never suppress the test
- New adapter: scaffold interface first, then implementation, then fixtures, then tests
- Schema change: migration first, update types, update tests, then implementation
- Do not add features beyond the current milestone scope

## Gotchas
- Meetup API paginates — always handle cursor
- Eventbrite free tier has rate limits — implement exponential backoff
- techSPARK uses JavaScript-rendered content — Playwright required, not fetch
- PostGIS and pgvector must both be enabled in Supabase dashboard before use
```

---

## 10. Skills to Install

| Skill | Purpose |
|---|---|
| Official Anthropic skills | Base toolkit |
| `simplify` | Review changed code for quality after each milestone |
| `schedule` | Set up automated ingestion cron triggers |
| Security audit skill (Trail of Bits) | Run before each production deploy |
| n8n skills (if using n8n for workflows) | Workflow validation, node config |

---

## 11. Hooks

```json
PreToolUse:
  - Block writes to raw_events (they are immutable post-insert)
  - Block scraping of domains where robots.txt disallows it
  - Lint all migration files before execution
  - Require tests to exist before any adapter PR merges

PostToolUse:
  - Auto-format TypeScript files after edits
  - Run affected test suite after parser changes
  - Flag any LLM call added as primary (not fallback) parser
```

---

## 12. Legal & Ethical Guardrails

- **Attribution**: Every canonical event links back to primary source — bold CTA button
- **robots.txt**: Per-domain crawl policy tracked in `sources` table; graceful degradation if disallowed
- **GDPR**: Newsletter opt-in with double confirmation. Data processor agreement with Resend. Right-to-erasure path for submitted events.
- **Content**: Store minimal copied text. Deep-link to originals. Fast takedown/edit path in admin.
- **Rate limiting**: Per-source delay configuration in `sources` table. Never hammer a source.

---

## 13. Ranking Strategy

Do not sort by date alone. Rank by blend of:
- Date proximity
- Source confidence score
- Ticket availability
- Local relevance (BS postcode area weighting)
- Organiser reputation score
- Editorial boost flag
- Freshness of last verification

---

## 14. SEO Strategy

- Static event detail pages with `schema.org/Event` structured data
- Clean canonical URLs: `/events/[slug]`
- Category landing pages: `/this-week`, `/free-events`, `/founder-events`, `/ai-events`, `/aztec-west`, `/temple-meads`
- Sitemap + robots.txt from day one
- Newsletter signup on every page (high-value conversion)
- Map view deferred until list + filter experience is excellent

---

## 15. Success Criteria (MVP)

| Metric | Target |
|---|---|
| Sources live | 5+ (Meetup, Eventbrite, techSPARK, Engine Shed, SETsquared) |
| Events indexed | 50+ canonical events at launch |
| Deduplication accuracy | <5% false positives in admin review queue |
| Newsletter subscribers | 100 before launch |
| Automated test count | 500+ before production deploy |
| Lighthouse SEO score | 95+ |
| Page load (event detail) | <1s on Vercel edge |

---

## 16. What This Is NOT

- Not a social network
- Not a job board (yet)
- Not an event ticketing platform
- Not a general "what's on in Bristol" (we are tech-only, always)
- Not trying to beat Eventbrite at their own game — we aggregate them

---

## 17. Key Local Partners (Data Sources + Relationships)

| Partner | Value |
|---|---|
| techSPARK | Primary Bristol tech heartbeat; scrape + ideally partner |
| Engine Shed | Main startup hub (Temple Meads); high-quality events |
| SETsquared Bristol | Deep-tech, university spin-outs |
| Bristol Technology Festival | October; massive annual data source |
| Bristol JS / South West Founders | Meetup groups; strong community signal |

---

## 18. Open Questions (Resolve Before M1)

1. **Hosting Supabase**: Supabase cloud (easiest) or self-hosted (more control, more ops)?
2. **Job scheduling**: Inngest vs Trigger.dev — which does the team prefer?
3. **Newsletter frequency**: Weekly digest or real-time alerts for new events?
4. **Domain**: Is `bristoltechevents.co.uk` or similar available?
5. **Monetisation path**: Sponsored events? Organiser premium listings? Or keep it free?
6. **Admin access**: Just you, or will organisers have edit access to their own events?

---

*Spec created: 2026-03-28. Next step: answer open questions, then run 01_STARTUP.md initialization.*
