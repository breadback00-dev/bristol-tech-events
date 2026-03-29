import { describe, it, expect, vi, beforeEach } from 'vitest'
import { embedCanonicalEvent, runTier3Deduplication } from '../tier3-semantic'

// Mock Supabase and embedding module
vi.mock('@/src/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
    rpc: vi.fn(),
  },
}))

vi.mock('../embedding', () => ({
  generateEmbedding: vi.fn(),
  buildEmbeddingText: vi.fn((title: string, desc: string | null) =>
    [title, desc].filter(Boolean).join(' ')
  ),
}))

function makeSupabaseMock() {
  return {
    select: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn(),
  }
}

describe('embedCanonicalEvent', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('generates and stores embedding for the event', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { generateEmbedding } = await import('../embedding')

    const mockEmbedding = new Array(1536).fill(0.1)
    vi.mocked(generateEmbedding).mockResolvedValue(mockEmbedding)

    const chain = makeSupabaseMock()
    chain.single.mockResolvedValue({
      data: { id: 'event-1', title: 'Test Event', short_description: 'A test.' },
      error: null,
    })
    const updateChain = makeSupabaseMock()
    updateChain.eq.mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(chain as never) // select
      .mockReturnValueOnce(updateChain as never) // update

    await embedCanonicalEvent('event-1')

    expect(generateEmbedding).toHaveBeenCalledWith('Test Event A test.')
    expect(updateChain.update).toHaveBeenCalledWith({
      embedding: JSON.stringify(mockEmbedding),
    })
  })

  it('logs warning and returns when event not found', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { generateEmbedding } = await import('../embedding')

    const chain = makeSupabaseMock()
    chain.single.mockResolvedValue({ data: null, error: { message: 'Not found' } })
    vi.mocked(supabase.from).mockReturnValue(chain as never)

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await embedCanonicalEvent('missing-event')

    expect(generateEmbedding).not.toHaveBeenCalled()
    expect(warnSpy).toHaveBeenCalled()
  })

  it('throws when embedding storage fails', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { generateEmbedding } = await import('../embedding')

    vi.mocked(generateEmbedding).mockResolvedValue(new Array(1536).fill(0))

    const selectChain = makeSupabaseMock()
    selectChain.single.mockResolvedValue({
      data: { id: 'evt', title: 'Event', short_description: null },
      error: null,
    })
    const updateChain = makeSupabaseMock()
    updateChain.eq.mockResolvedValue({ error: { message: 'DB error' } })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectChain as never)
      .mockReturnValueOnce(updateChain as never)

    await expect(embedCanonicalEvent('evt')).rejects.toThrow('Failed to store embedding')
  })
})

describe('runTier3Deduplication', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns 0 when no similar events found', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    vi.mocked(supabase.rpc).mockResolvedValue({ data: [], error: null } as never)

    const count = await runTier3Deduplication('new-event-id')
    expect(count).toBe(0)
  })

  it('creates dedupe_candidates and review_queue entries for each match', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    vi.mocked(supabase.rpc).mockResolvedValue({
      data: [
        { id: 'existing-event-1', similarity: 0.95 },
        { id: 'existing-event-2', similarity: 0.93 },
      ],
      error: null,
    } as never)

    const insertChain = makeSupabaseMock()
    insertChain.insert.mockResolvedValue({ error: null })

    vi.mocked(supabase.from).mockReturnValue(insertChain as never)

    const count = await runTier3Deduplication('new-event-id')
    expect(count).toBe(2)
    expect(insertChain.insert).toHaveBeenCalledTimes(4) // 2 dedupe_candidates + 2 review_queue
  })

  it('skips duplicate pair (unique constraint violation)', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    vi.mocked(supabase.rpc).mockResolvedValue({
      data: [{ id: 'existing-1', similarity: 0.96 }],
      error: null,
    } as never)

    const insertChain = makeSupabaseMock()
    insertChain.insert
      .mockResolvedValueOnce({ error: { code: '23505', message: 'duplicate' } }) // unique violation
      .mockResolvedValueOnce({ error: null }) // review_queue (should not be reached)

    vi.mocked(supabase.from).mockReturnValue(insertChain as never)

    const count = await runTier3Deduplication('new-event-id')
    expect(count).toBe(0) // pair skipped, no review_queue entry
  })

  it('throws when pgvector RPC fails', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    vi.mocked(supabase.rpc).mockResolvedValue({
      data: null,
      error: { message: 'pgvector extension not loaded' },
    } as never)

    await expect(runTier3Deduplication('event-id')).rejects.toThrow('pgvector query failed')
  })

  it('calls find_similar_events RPC with correct parameters', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    vi.mocked(supabase.rpc).mockResolvedValue({ data: [], error: null } as never)

    await runTier3Deduplication('test-event-uuid')

    expect(supabase.rpc).toHaveBeenCalledWith('find_similar_events', {
      target_event_id: 'test-event-uuid',
      threshold: 0.92,
      max_results: 10,
    })
  })
})
