# Bristol Tech Events — Session Log

_Append-only. One entry per session. Newest at top._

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
