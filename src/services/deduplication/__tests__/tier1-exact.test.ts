import { describe, it, expect, vi, beforeEach } from 'vitest'
import { runTier1Deduplication, normaliseTitle } from '../tier1-exact'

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
    single: vi.fn(),
    ...overrides,
  }
  return chain
}

describe('normaliseTitle', () => {
  it('lowercases and trims', () => {
    expect(normaliseTitle('  Bristol AI Meetup  ')).toBe('bristol ai meetup')
  })

  it('replaces hyphens with spaces', () => {
    expect(normaliseTitle('Bristol-AI Meetup')).toBe('bristol ai meetup')
  })

  it('replaces colons and pipes', () => {
    expect(normaliseTitle('AI Meetup: Bristol | April')).toBe('ai meetup bristol april')
  })

  it('collapses multiple whitespace', () => {
    expect(normaliseTitle('Bristol   AI   Meetup')).toBe('bristol ai meetup')
  })

  it('handles em-dash', () => {
    expect(normaliseTitle('Bristol AI — Spring Edition')).toBe('bristol ai spring edition')
  })
})

describe('runTier1Deduplication', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns 0 when no published events match', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const selectNewEvent = makeChain()
    selectNewEvent.single.mockResolvedValue({
      data: { id: 'new-id', title: 'Bristol AI Meetup' },
      error: null,
    })

    const selectCandidates = makeChain()
    selectCandidates.neq = vi.fn().mockResolvedValue({
      data: [{ id: 'other-id', title: 'completely different event' }],
      error: null,
    })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectNewEvent as never)
      .mockReturnValueOnce(selectCandidates as never)

    const count = await runTier1Deduplication('new-id')
    expect(count).toBe(0)
  })

  it('creates dedupe candidate and review queue entry for exact match', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const selectNewEvent = makeChain()
    selectNewEvent.single.mockResolvedValue({
      data: { id: 'new-id', title: 'Bristol AI Meetup' },
      error: null,
    })

    const selectCandidates = makeChain()
    selectCandidates.neq = vi.fn().mockResolvedValue({
      data: [
        { id: 'dupe-id', title: 'Bristol AI Meetup' },
        { id: 'other-id', title: 'Web Dev Workshop' },
      ],
      error: null,
    })

    const insertChain = makeChain()
    insertChain.insert = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectNewEvent as never)
      .mockReturnValueOnce(selectCandidates as never)
      .mockReturnValue(insertChain as never)

    const count = await runTier1Deduplication('new-id')
    expect(count).toBe(1)
    expect(insertChain.insert).toHaveBeenCalledTimes(2) // dedupe_candidates + review_queue
  })

  it('matches titles that differ only by casing and punctuation', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const selectNewEvent = makeChain()
    selectNewEvent.single.mockResolvedValue({
      data: { id: 'new-id', title: 'Bristol AI: Meetup' },
      error: null,
    })

    const selectCandidates = makeChain()
    selectCandidates.neq = vi.fn().mockResolvedValue({
      data: [{ id: 'dupe-id', title: 'BRISTOL AI MEETUP' }],
      error: null,
    })

    const insertChain = makeChain()
    insertChain.insert = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectNewEvent as never)
      .mockReturnValueOnce(selectCandidates as never)
      .mockReturnValue(insertChain as never)

    const count = await runTier1Deduplication('new-id')
    expect(count).toBe(1)
  })

  it('inserts dedupe candidate with similarity_score 1.0 and tier1', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const selectNewEvent = makeChain()
    selectNewEvent.single.mockResolvedValue({
      data: { id: 'new-id', title: 'Bristol Startup Showcase' },
      error: null,
    })

    const selectCandidates = makeChain()
    selectCandidates.neq = vi.fn().mockResolvedValue({
      data: [{ id: 'dupe-id', title: 'Bristol Startup Showcase' }],
      error: null,
    })

    const insertChain = makeChain()
    insertChain.insert = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectNewEvent as never)
      .mockReturnValueOnce(selectCandidates as never)
      .mockReturnValue(insertChain as never)

    await runTier1Deduplication('new-id')

    expect(insertChain.insert).toHaveBeenNthCalledWith(1, {
      event_a_id: 'new-id',
      event_b_id: 'dupe-id',
      tier: 'tier1',
      similarity_score: 1.0,
      resolved: false,
      resolution: 'pending',
    })
  })

  it('skips already-recorded pair (unique constraint)', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const selectNewEvent = makeChain()
    selectNewEvent.single.mockResolvedValue({
      data: { id: 'new-id', title: 'Bristol AI Meetup' },
      error: null,
    })

    const selectCandidates = makeChain()
    selectCandidates.neq = vi.fn().mockResolvedValue({
      data: [{ id: 'dupe-id', title: 'Bristol AI Meetup' }],
      error: null,
    })

    const insertChain = makeChain()
    insertChain.insert = vi
      .fn()
      .mockResolvedValueOnce({ error: { code: '23505', message: 'duplicate' } })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectNewEvent as never)
      .mockReturnValueOnce(selectCandidates as never)
      .mockReturnValue(insertChain as never)

    const count = await runTier1Deduplication('new-id')
    expect(count).toBe(0)
  })

  it('returns 0 and warns when event not found', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const selectChain = makeChain()
    selectChain.single.mockResolvedValue({ data: null, error: { message: 'Not found' } })

    vi.mocked(supabase.from).mockReturnValue(selectChain as never)

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const count = await runTier1Deduplication('missing-id')
    expect(count).toBe(0)
    expect(warnSpy).toHaveBeenCalled()
  })
})
