/**
 * Live test: fetch real RSS feeds from Bristol Meetup groups.
 * Usage: npx tsx src/scripts/test-meetup-rss.ts
 */

import { MeetupRssAdapter, BRISTOL_MEETUP_GROUPS } from '@/src/adapters/meetup-rss'

async function main() {
  console.log(`Testing Meetup RSS adapter against ${BRISTOL_MEETUP_GROUPS.length} groups...\n`)

  const adapter = new MeetupRssAdapter('test-source-id')
  const events = await adapter.fetchEvents()

  const byGroup = new Map<string, number>()
  for (const event of events) {
    const slug = event.raw_payload_json['group_slug'] as string
    byGroup.set(slug, (byGroup.get(slug) ?? 0) + 1)
  }

  console.log('Results per group:')
  for (const [slug, count] of byGroup.entries()) {
    console.log(`  ${slug}: ${count} events`)
  }

  const missing = BRISTOL_MEETUP_GROUPS.filter((g) => !byGroup.has(g.slug))
  if (missing.length > 0) {
    console.log('\nGroups with no events (may be inactive or blocked):')
    for (const g of missing) {
      console.log(`  ${g.slug}`)
    }
  }

  console.log(`\nTotal raw events fetched: ${events.length}`)

  if (events[0]) {
    console.log('\nSample event:')
    console.log(JSON.stringify(events[0].parsed_snapshot_json, null, 2))
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
