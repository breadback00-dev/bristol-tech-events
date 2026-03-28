# Bug Root Causes & Fixes

_Add entries here whenever a bug is fixed. Format: date, symptom, root cause, fix, regression test location._

---

<!-- Example entry:
## 2026-03-28: Meetup adapter returning empty array
**Symptom:** Ingestion run shows 0 events fetched from Meetup
**Root cause:** Cursor pagination not handled — only first page fetched
**Fix:** Added `while (cursor)` loop in meetup.ts fetchEvents()
**Regression test:** src/adapters/__tests__/meetup.test.ts → "handles pagination"
-->
