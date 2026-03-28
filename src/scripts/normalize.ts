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

import { runNormalization } from '@/src/services/normalization/index'

async function main() {
  console.log('Normalization run started\n')
  const result = await runNormalization()

  console.log('\n=== Normalization Summary ===')
  console.log(`Processed:          ${result.processed}`)
  console.log(`Created (canonical):${result.created}`)
  console.log(`Skipped (location): ${result.skippedLocation}`)
  console.log(`Skipped (past):     ${result.skippedPast}`)
  console.log(`Skipped (duplicate):${result.skippedDuplicate}`)
  console.log(`Errors:             ${result.errors}`)
  console.log('=============================\n')
}

main().catch((err) => { console.error(err); process.exit(1) })
