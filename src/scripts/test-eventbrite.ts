import { readFileSync } from 'fs'
import { join } from 'path'

const envContent = readFileSync(join(process.cwd(), '.env.local'), 'utf-8')
for (const line of envContent.split('\n')) {
  const eqIdx = line.indexOf('=')
  if (eqIdx > 0) {
    const key = line.slice(0, eqIdx).trim()
    const value = line.slice(eqIdx + 1).trim()
    if (key && !process.env[key]) process.env[key] = value
  }
}

import { EventbriteScraperAdapter } from '@/src/adapters/eventbrite-scraper'

async function main() {
  const adapter = new EventbriteScraperAdapter('test-id', { maxPages: 1 })
  try {
    const events = await adapter.fetchEvents()
    console.log(`Fetched ${events.length} events`)
    if (events[0]) console.log('Sample:', JSON.stringify(events[0].parsed_snapshot_json, null, 2))
  } catch (err) {
    console.error('Error:', err)
  }
}

main()
