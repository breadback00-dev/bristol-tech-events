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

import { supabase } from '@/src/lib/supabase'
import { inferIsFree, inferTags } from '@/src/services/normalization/tag-inferrer'

async function main() {
  const { data: events, error } = await supabase
    .from('canonical_events')
    .select('id, title, short_description, long_description, geo_place')

  if (error) throw error

  let updated = 0

  for (const event of events ?? []) {
    const id = event.id as string
    const title = (event.title as string) ?? ''
    const description =
      (event.long_description as string | null) ??
      (event.short_description as string | null) ??
      ''

    const tags = new Set(inferTags(title, description))
    if (inferIsFree({ title, description }) === true) {
      tags.add('free')
    }
    if ((event.geo_place as string | null) === 'bristol') {
      tags.add('bristol')
    }

    const { error: deleteError } = await supabase
      .from('event_tags')
      .delete()
      .eq('canonical_event_id', id)

    if (deleteError) throw deleteError

    const { error: insertError } = await supabase
      .from('event_tags')
      .insert(Array.from(tags).map((tag) => ({ canonical_event_id: id, tag })))

    if (insertError) throw insertError
    updated++
  }

  // Ensure all Bristol events always carry the explicit Bristol tag.
  const bristolEvents = (events ?? []).filter(
    (event) => (event.geo_place as string | null) === 'bristol'
  )

  if (bristolEvents.length > 0) {
    const { error: bristolInsertError } = await supabase
      .from('event_tags')
      .upsert(
        bristolEvents.map((event) => ({
          canonical_event_id: event.id as string,
          tag: 'bristol',
        })),
        {
          onConflict: 'canonical_event_id,tag',
          ignoreDuplicates: true,
        }
      )

    if (bristolInsertError) throw bristolInsertError
  }

  console.log(`Retagged ${updated} canonical events.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
