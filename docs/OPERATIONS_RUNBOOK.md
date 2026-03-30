# Operations Runbook

Workspace:

`c:\Users\OYE\Projects\17_bristol_tech`

## Core Commands

Run these from the project root.

### 1. Sync schema

```bash
npx supabase db push
```

Use this when:

- a new migration has been added
- local code expects new columns or constraints
- local and remote migration history have drifted

### 2. Ingest raw events

```bash
npm run ingest
```

This fetches from active sources and inserts into `raw_events`.

### 3. Normalize into canonical events

```bash
npx tsx src/scripts/normalize.ts
```

This classifies geography, validates dates, skips stale items, and inserts into `canonical_events`.

### 4. Backfill tags

```bash
npm run backfill:tags
```

Use after:

- tag inference changes
- tag constraint changes
- adding new supported tags

## Missing Events Troubleshooting

When an event is not showing on the site, check these in order:

### 1. Source status

- confirm the source exists in `sources`
- confirm its status is `active`
- confirm the source name matches `source-registry.ts`

### 2. Raw ingestion

Check whether the event exists in `raw_events`.

If not:

- the adapter may not be finding it
- the source may be empty today
- the source may have changed HTML or structure

### 3. Normalization

If the event exists in `raw_events` but not `canonical_events`, likely causes are:

- missing or invalid `start_at`
- location filtered out
- event classified as past
- duplicate detected

### 4. Geography

Check `venue_city`, `venue_postcode`, and text signals in `parsed_snapshot_json`.

Common failure modes:

- multi-city operators leaking non-target locations
- venue-name false positives
- missing postcode/city

### 5. Canonical display

If the event exists in `canonical_events` but not on the homepage:

- verify `status = published`
- verify `start_at` is still upcoming
- verify the current feed scope and tag filters

## Quality Checks

Admin now exposes a data-quality snapshot for recent raw rows. Use it to spot:

- missing dates
- missing venue names
- missing city values
- missing ticket URLs
- missing descriptions

## Notes

- Bristol remains the default feed.
- Near Bristol is opt-in and should stay secondary.
- Do not manually create one-off DB state if the fix belongs in a migration.
