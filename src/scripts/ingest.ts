/**
 * Manual ingestion trigger for development.
 * In production, ingestion is scheduled via Inngest.
 * Usage: npm run ingest
 */

async function main() {
  console.log('Manual ingestion run started')
  // Adapters will be wired in during M1
  console.log('No adapters registered yet — scaffold M1 first')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
