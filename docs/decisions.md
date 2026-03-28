# Architectural Decision Records

## ADR-001: Inngest for job scheduling
**Date:** 2026-03-28
**Decision:** Use Inngest for ingestion job scheduling over Trigger.dev.
**Reason:** TypeScript-native SDK, excellent local dev server, built-in retry/backoff, generous free tier, better observability dashboard.
**Consequences:** Ingestion functions are Inngest functions. Local dev uses `npx inngest-cli@latest dev`.

## ADR-002: Raw events are immutable
**Date:** 2026-03-28
**Decision:** `raw_events` rows are never updated after insertion.
**Reason:** Audit trail integrity. Change detection uses `raw_html_hash` comparison on re-fetch; a new row is inserted for each changed payload.
**Consequences:** Do not write UPDATE queries against `raw_events`. Ever.

## ADR-003: LLM as fallback only
**Date:** 2026-03-28
**Decision:** LLM calls are the last resort in parsing pipelines, not the default.
**Reason:** Cost, latency, and hallucination risk. Deterministic extraction (API JSON, schema.org, known CSS selectors) is always tried first.
**Consequences:** Every parser must have a deterministic path. LLM fallback is explicitly gated behind a `confidence < threshold` check.

## ADR-004: Admin-only access for MVP
**Date:** 2026-03-28
**Decision:** No organiser self-serve accounts in MVP.
**Reason:** Auth + ownership model + edit approval workflow is a second product. Audience must be proven first.
**Consequences:** All event management is through the admin UI only. Organisers can suggest corrections via email link.

## ADR-005: Weekly digest newsletter
**Date:** 2026-03-28
**Decision:** Newsletter is a weekly digest ("This Week in Bristol Tech"), not real-time alerts.
**Reason:** Consistent weekly email builds habit and brand. Real-time is high unsubscribe-risk.
**Consequences:** Newsletter sends once per week. Real-time organiser notifications are a future feature.

## ADR-006: Sponsored events schema
**Date:** 2026-03-28
**Decision:** Add `is_sponsored` and `sponsor_expires_at` to `canonical_events` from day one.
**Reason:** Retrofitting monetisation schema mid-flight requires migration + UI rework. Better to have the fields ready.
**Consequences:** Both fields default to false/null. Stripe integration wired in Phase 4+.
