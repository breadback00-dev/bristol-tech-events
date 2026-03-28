import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { join } from 'path'

// Load .env.local manually
const envPath = join(process.cwd(), '.env.local')
const envContent = readFileSync(envPath, 'utf-8')
for (const line of envContent.split('\n')) {
  const [key, ...rest] = line.split('=')
  if (key && rest.length) process.env[key.trim()] = rest.join('=').trim()
}

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !key) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}

const supabase = createClient(url, key)

async function main() {
  const { data, error } = await supabase.from('sources').select('*')

  if (error) {
    console.error('Connection failed:', error.message)
    console.log('\nThe migration likely has not been applied yet.')
    console.log('Go to your Supabase dashboard → SQL Editor and paste the contents of:')
    console.log('  supabase/migrations/20260328000001_initial_schema.sql')
  } else {
    console.log('Connection OK')
    console.log('Sources seeded:', data.map((s: { name: string }) => s.name).join(', '))
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
