# Bristol Tech Events — Session Log

_Append-only. One entry per session. Newest at top._

---

## 2026-03-29 to 2026-03-30 — post-M4 hardening + source/category expansion

**Sessions:** 2 sessions

**Delivered:**
- Admin auth foundations added for `/admin` plus login form/server actions
- Homepage/feed expanded with Bristol vs Near Bristol controls, geo filtering, calendar/list toggle, and richer event cards
- New category landing pages added for `/cyber-events`, `/green-tech-events`, `/creative-tech-events`, `/networking-events`, `/talks-events`, and `/blockchain-events`
- Event detail data/metadata utilities added and slug handling tightened
- Newsletter flow improved: subscription handling, confirmation path updates, delivery client/test coverage
- Source foundation expanded with registry + docs for Bristol and Near Bristol discovery
- New live source adapters added: Future Leap, UWE Future Space, Watershed, South West Founders, Tramshed Tech, CyNam, Hub8, Cyber Innovation Hub
- Layered Eventbrite discovery added for AI, founder, cyber, networking, talks, workshop, green-tech, creative-tech, and blockchain
- Geo model expanded to named nearby places including Newport
- Event tag support expanded with new migrations and `backfill:tags` script
- Docs added for implementation brief, operations runbook, and source/geo notes

**Verification snapshot:**
- Full Vitest run currently reports `594/598` passing tests
- Known failing tests at time of update:
  - `app/admin/add-event/__tests__/actions.test.ts`
  - `src/lib/__tests__/ranking-final.test.ts`
  - `src/services/normalization/__tests__/tag-inferrer-extended.test.ts` (2 assertions)

**Next session should start with:** Fix the 4 failing tests, then decide whether to ship the expanded source/category work as one commit or split it into smaller commits.

---

## 2026-03-28 — M3 (complete) + M4 (complete)

**Sessions:** 2 sessions (M3 completed prior, M4 this session)

**M4 delivered:**
- Tier 1 exact deduplication (`tier1-exact.ts`) + Tier 2 fuzzy dedup (`tier2-fuzzy.ts`, Jaro-Winkler)
- Dedup pipeline (`pipeline.ts`) wired into `runNormalization()`
- Event detail pages at `/events/[slug]` with SEO metadata + OG tags
- Tag filter UI on homepage (URL-based, `?tag=ai`)
- SEO landing pages: `/this-week`, `/free-events`, `/founder-events`, `/ai-events`
- `robots.txt` + dynamic `sitemap.xml`
- Ranking algorithm (`src/lib/ranking.ts`) — proximity + quality + source confidence
- Admin "Add Event" form (`/admin/add-event`) — server action, venue creation, tag inference
- 500 tests passing (up from 218 at M3 end)
- Clean build, zero type/lint errors

**Next session should start with:** Deployment prep (Vercel env vars, Inngest prod, domain)

---

## 2026-03-28 — M1 + M2 partial

**Sessions:** 1 long session
**Commits:**
- `6948528` Initial setup: scaffolding, CLAUDE.md, schema, skills, hooks
- `a203e0c` M1: Meetup RSS adapter — 16 Bristol groups, 22 tests passing
- `a9c2bfc` M1: Admin dashboard + ingestion service (M1 complete, 59 tests)
- `6505ced` M2: Normalization service + public events page (119 tests)

**M1 complete.**

**M2 status:** Normalization + homepage done. Deduplication not started. Event detail pages not started. Tag filter UI not started.

**Next session should start with:** Tier 1 + Tier 2 deduplication implementation in `src/services/deduplication/`

---
