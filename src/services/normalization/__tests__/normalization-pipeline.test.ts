import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/src/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
  },
}))

vi.mock('../deduplication/pipeline', () => ({
  runDeduplicationPipeline: vi.fn().mockResolvedValue({ tier1: 0, tier2: 0, tier3: 0, total: 0 }),
}), { spy: false })

// Mock the deduplication pipeline to avoid noise
vi.mock('@/src/services/deduplication/pipeline', () => ({
  runDeduplicationPipeline: vi.fn().mockResolvedValue({ total: 0 }),
}))

function makeRawEvent(overrides: Record<string, unknown> = {}) {
  return {
    id: 'raw-1',
    source_id: 'src-1',
    source_url: 'https://meetup.com/event/123',
    parsed_snapshot_json: {
      title: 'Bristol AI Meetup',
      description: 'An AI meetup for Bristol folk',
      start_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days ahead
      venue_city: 'Bristol',
      venue_name: 'Engine Shed',
      venue_postcode: 'BS1 6QH',
      is_online: false,
      ...overrides,
    },
  }
}

function makeSupabaseChain(overrides: Record<string, unknown> = {}) {
  const chain = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    not: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    single: vi.fn(),
    ...overrides,
  }
  return chain
}

describe('runNormalization', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('skips events from non-Bristol locations', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { runNormalization } = await import('../index')

    // No linked IDs
    const linkedChain = makeSupabaseChain()
    linkedChain.not = vi.fn().mockResolvedValue({ data: [], error: null })

    // Raw events — London event
    const rawChain = makeSupabaseChain()
    rawChain.limit = vi.fn().mockResolvedValue({
      data: [makeRawEvent({ venue_city: 'London', venue_postcode: 'EC1A 1BB' })],
      error: null,
    })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(linkedChain as never)
      .mockReturnValueOnce(rawChain as never)

    const result = await runNormalization()
    expect(result.skippedLocation).toBe(1)
    expect(result.created).toBe(0)
  })

  it('skips events with unparseable dates', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { runNormalization } = await import('../index')

    const linkedChain = makeSupabaseChain()
    linkedChain.not = vi.fn().mockResolvedValue({ data: [], error: null })

    const rawChain = makeSupabaseChain()
    rawChain.limit = vi.fn().mockResolvedValue({
      data: [makeRawEvent({ start_at: 'not-a-date', venue_city: 'Bristol' })],
      error: null,
    })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(linkedChain as never)
      .mockReturnValueOnce(rawChain as never)

    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const result = await runNormalization()
    expect(result.errors).toBeGreaterThanOrEqual(1)
    expect(consoleSpy).toHaveBeenCalled()
  })

  it('skips past events', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { runNormalization } = await import('../index')

    const linkedChain = makeSupabaseChain()
    linkedChain.not = vi.fn().mockResolvedValue({ data: [], error: null })

    const pastDate = new Date()
    pastDate.setDate(pastDate.getDate() - 2)

    const rawChain = makeSupabaseChain()
    rawChain.limit = vi.fn().mockResolvedValue({
      data: [makeRawEvent({ start_at: pastDate.toISOString(), venue_city: 'Bristol' })],
      error: null,
    })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(linkedChain as never)
      .mockReturnValueOnce(rawChain as never)

    const result = await runNormalization()
    expect(result.skippedPast).toBe(1)
    expect(result.created).toBe(0)
  })

  it('skips events with duplicate source_url', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { runNormalization } = await import('../index')

    const linkedChain = makeSupabaseChain()
    linkedChain.not = vi.fn().mockResolvedValue({ data: [], error: null })

    const rawChain = makeSupabaseChain()
    rawChain.limit = vi.fn().mockResolvedValue({
      data: [makeRawEvent({ venue_city: 'Bristol' })],
      error: null,
    })

    // Existing event_links with same URL
    const dupeCheckChain = makeSupabaseChain()
    dupeCheckChain.limit = vi.fn().mockResolvedValue({
      data: [{ id: 'existing-link' }],
      error: null,
    })

    const exactMatchChain = makeSupabaseChain()
    exactMatchChain.limit = vi.fn().mockResolvedValue({ data: [], error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(linkedChain as never)
      .mockReturnValueOnce(rawChain as never)
      .mockReturnValueOnce(dupeCheckChain as never)
      .mockReturnValueOnce(exactMatchChain as never)

    const result = await runNormalization()
    expect(result.skippedDuplicate).toBe(1)
    expect(result.created).toBe(0)
  })

  it('skips events when an exact title and start_at canonical already exists', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { runNormalization } = await import('../index')

    const linkedChain = makeSupabaseChain()
    linkedChain.not = vi.fn().mockResolvedValue({ data: [], error: null })

    const rawChain = makeSupabaseChain()
    rawChain.limit = vi.fn().mockResolvedValue({
      data: [makeRawEvent({ venue_city: 'Bristol', ticket_url: 'https://tickets.example.com/123' })],
      error: null,
    })

    const linkCheckChain = makeSupabaseChain()
    linkCheckChain.limit = vi.fn().mockResolvedValue({ data: [], error: null })

    const exactMatchChain = makeSupabaseChain()
    exactMatchChain.limit = vi.fn().mockResolvedValue({ data: [{ id: 'existing-canonical' }], error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(linkedChain as never)
      .mockReturnValueOnce(rawChain as never)
      .mockReturnValueOnce(linkCheckChain as never)
      .mockReturnValueOnce(exactMatchChain as never)

    const result = await runNormalization()
    expect(result.skippedDuplicate).toBe(1)
    expect(result.created).toBe(0)
  })

  it('creates canonical event and links when all checks pass', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { runNormalization } = await import('../index')

    const linkedChain = makeSupabaseChain()
    linkedChain.not = vi.fn().mockResolvedValue({ data: [], error: null })

    const rawChain = makeSupabaseChain()
    rawChain.limit = vi.fn().mockResolvedValue({
      data: [makeRawEvent({ venue_city: 'Bristol' })],
      error: null,
    })

    // No duplicate URL
    const dupeCheckChain = makeSupabaseChain()
    dupeCheckChain.limit = vi.fn().mockResolvedValue({ data: [], error: null })

    const exactMatchChain = makeSupabaseChain()
    exactMatchChain.limit = vi.fn().mockResolvedValue({ data: [], error: null })

    // canonical_events insert
    const canonicalChain = makeSupabaseChain()
    canonicalChain.single = vi.fn().mockResolvedValue({
      data: { id: 'new-canonical-id' },
      error: null,
    })

    // event_links insert
    const linksChain = makeSupabaseChain()
    linksChain.insert = vi.fn().mockResolvedValue({ error: null })

    // event_tags insert
    const tagsChain = makeSupabaseChain()
    tagsChain.insert = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(linkedChain as never)  // getUnprocessedRawEvents – linkedIds
      .mockReturnValueOnce(rawChain as never)     // getUnprocessedRawEvents – raw events
      .mockReturnValueOnce(dupeCheckChain as never) // dupe check
      .mockReturnValueOnce(exactMatchChain as never) // exact canonical match
      .mockReturnValueOnce(canonicalChain as never) // canonical insert
      .mockReturnValueOnce(linksChain as never)   // event_links insert
      .mockReturnValueOnce(tagsChain as never)    // event_tags insert

    const result = await runNormalization()
    expect(result.created).toBe(1)
    expect(result.errors).toBe(0)
  })

  it('counts errors when canonical event insert fails', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { runNormalization } = await import('../index')

    const linkedChain = makeSupabaseChain()
    linkedChain.not = vi.fn().mockResolvedValue({ data: [], error: null })

    const rawChain = makeSupabaseChain()
    rawChain.limit = vi.fn().mockResolvedValue({
      data: [makeRawEvent({ venue_city: 'Bristol' })],
      error: null,
    })

    const dupeCheckChain = makeSupabaseChain()
    dupeCheckChain.limit = vi.fn().mockResolvedValue({ data: [], error: null })

    const exactMatchChain = makeSupabaseChain()
    exactMatchChain.limit = vi.fn().mockResolvedValue({ data: [], error: null })

    const canonicalChain = makeSupabaseChain()
    canonicalChain.single = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'constraint violation' },
    })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(linkedChain as never)
      .mockReturnValueOnce(rawChain as never)
      .mockReturnValueOnce(dupeCheckChain as never)
      .mockReturnValueOnce(exactMatchChain as never)
      .mockReturnValueOnce(canonicalChain as never)

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const result = await runNormalization()
    expect(result.errors).toBe(1)
    expect(result.created).toBe(0)
    expect(consoleSpy).toHaveBeenCalled()
  })

  it('returns zero counts for empty raw events', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { runNormalization } = await import('../index')

    const linkedChain = makeSupabaseChain()
    linkedChain.not = vi.fn().mockResolvedValue({ data: [], error: null })

    const rawChain = makeSupabaseChain()
    rawChain.limit = vi.fn().mockResolvedValue({ data: [], error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(linkedChain as never)
      .mockReturnValueOnce(rawChain as never)

    vi.spyOn(console, 'log').mockImplementation(() => {})
    const result = await runNormalization()
    expect(result.processed).toBe(0)
    expect(result.created).toBe(0)
  })
})
