/**
 * Manual ingestion trigger for development.
 * In production, ingestion is scheduled via Inngest.
 * Usage: npm run ingest
 */
import { readFileSync } from 'fs'
import { join } from 'path'

// Load .env.local
const envPath = join(process.cwd(), '.env.local')
try {
  const envContent = readFileSync(envPath, 'utf-8')
  for (const line of envContent.split('\n')) {
    const eqIdx = line.indexOf('=')
    if (eqIdx > 0) {
      const key = line.slice(0, eqIdx).trim()
      const value = line.slice(eqIdx + 1).trim()
      if (key && !process.env[key]) process.env[key] = value
    }
  }
} catch {
  console.error('Could not load .env.local — ensure it exists with Supabase credentials')
  process.exit(1)
}

import { runAllAdapters, summariseResults } from '@/src/services/ingestion/run-all'

async function main() {
  console.log('Manual ingestion run started\n')
  const results = await runAllAdapters()
  summariseResults(results)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
