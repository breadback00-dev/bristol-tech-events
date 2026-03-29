import { describe, it, expect, vi, beforeEach } from 'vitest'
import { runTier2Deduplication, jaroWinkler } from '../tier2-fuzzy'

vi.mock('@/src/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
  },
}))

function makeChain(overrides: Record<string, unknown> = {}) {
  const chain = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    neq: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    single: vi.fn(),
    ...overrides,
  }
  return chain
}

describe('jaroWinkler', () => {
  it('returns 1 for identical strings', () => {
    expect(jaroWinkler('bristol ai meetup', 'bristol ai meetup')).toBe(1)
  })

  it('returns 0 for empty strings', () => {
    expect(jaroWinkler('', 'something')).toBe(0)
    expect(jaroWinkler('something', '')).toBe(0)
  })

  it('returns high similarity for very similar strings', () => {
    const sim = jaroWinkler('bristol ai meetup march', 'bristol ai meetup april')
    expect(sim).toBeGreaterThan(0.82)
  })

  it('returns low similarity for very different strings', () => {
    const sim = jaroWinkler('bristol ai meetup', 'web dev workshop birmingham')
    expect(sim).toBeLessThan(0.6)
  })

  it('rewards common prefix (Winkler prefix bonus)', () => {
    const withPrefix = jaroWinkler('bristol tech event A', 'bristol tech event B')
    const withoutPrefix = jaroWinkler('alpha event xyz', 'beta event xyz')
    expect(withPrefix).toBeGreaterThan(withoutPrefix)
  })
})

describe('runTier2Deduplication', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns 0 when no events on the same day', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const selectNewEvent = makeChain()
    selectNewEvent.single.mockResolvedValue({
      data: { id: 'new-id', title: 'Bristol AI Meetup', start_at: '2026-04-15T18:00:00Z' },
      error: null,
    })

    const searchChain = makeChain()
    searchChain.lte = vi.fn().mockResolvedValue({
      data: [],
      error: null,
    })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectNewEvent as never)
      .mockReturnValueOnce(searchChain as never)

    const count = await runTier2Deduplication('new-id')
    expect(count).toBe(0)
  })

  it('returns 0 when same-day event has a dissimilar title', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const selectNewEvent = makeChain()
    selectNewEvent.single.mockResolvedValue({
      data: { id: 'new-id', title: 'Bristol AI Meetup', start_at: '2026-04-15T18:00:00Z' },
      error: null,
    })

    const searchChain = makeChain()
    searchChain.lte = vi.fn().mockResolvedValue({
      data: [
        { id: 'other', title: 'Completely Different Conference', start_at: '2026-04-15T10:00:00Z' },
      ],
      error: null,
    })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectNewEvent as never)
      .mockReturnValueOnce(searchChain as never)

    const count = await runTier2Deduplication('new-id')
    expect(count).toBe(0)
  })

  it('creates candidate when same-day event has a similar title', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const selectNewEvent = makeChain()
    selectNewEvent.single.mockResolvedValue({
      data: { id: 'new-id', title: 'Bristol AI Meetup March', start_at: '2026-04-15T18:00:00Z' },
      error: null,
    })

    const searchChain = makeChain()
    searchChain.lte = vi.fn().mockResolvedValue({
      data: [
        { id: 'dupe-id', title: 'Bristol AI Meetup', start_at: '2026-04-15T18:30:00Z' },
      ],
      error: null,
    })

    const insertChain = makeChain()
    insertChain.insert = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectNewEvent as never)
      .mockReturnValueOnce(searchChain as never)
      .mockReturnValue(insertChain as never)

    const count = await runTier2Deduplication('new-id')
    expect(count).toBe(1)
    expect(insertChain.insert).toHaveBeenCalledTimes(2) // dedupe_candidates + review_queue
  })

  it('does not match events on different days even with identical title', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const selectNewEvent = makeChain()
    selectNewEvent.single.mockResolvedValue({
      data: { id: 'new-id', title: 'Bristol AI Meetup', start_at: '2026-04-15T18:00:00Z' },
      error: null,
    })

    const searchChain = makeChain()
    searchChain.lte = vi.fn().mockResolvedValue({
      data: [
        // Different day (April 20)
        { id: 'other-id', title: 'Bristol AI Meetup', start_at: '2026-04-20T18:00:00Z' },
      ],
      error: null,
    })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectNewEvent as never)
      .mockReturnValueOnce(searchChain as never)

    const count = await runTier2Deduplication('new-id')
    expect(count).toBe(0)
  })

  it('skips already-recorded pair (unique constraint)', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const selectNewEvent = makeChain()
    selectNewEvent.single.mockResolvedValue({
      data: { id: 'new-id', title: 'Bristol AI Meetup March', start_at: '2026-04-15T18:00:00Z' },
      error: null,
    })

    const searchChain = makeChain()
    searchChain.lte = vi.fn().mockResolvedValue({
      data: [{ id: 'dupe-id', title: 'Bristol AI Meetup', start_at: '2026-04-15T18:30:00Z' }],
      error: null,
    })

    const insertChain = makeChain()
    insertChain.insert = vi
      .fn()
      .mockResolvedValueOnce({ error: { code: '23505', message: 'duplicate' } })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectNewEvent as never)
      .mockReturnValueOnce(searchChain as never)
      .mockReturnValue(insertChain as never)

    const count = await runTier2Deduplication('new-id')
    expect(count).toBe(0)
  })

  it('returns 0 and warns when event not found', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const selectChain = makeChain()
    selectChain.single.mockResolvedValue({ data: null, error: { message: 'Not found' } })

    vi.mocked(supabase.from).mockReturnValue(selectChain as never)

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const count = await runTier2Deduplication('missing-id')
    expect(count).toBe(0)
    expect(warnSpy).toHaveBeenCalled()
  })
})
