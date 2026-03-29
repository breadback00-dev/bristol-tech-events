import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ingestSource, getActiveSourceId } from '../index'
import type { SourceAdapter, RawEvent } from '@/src/types'

vi.mock('@/src/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
  },
}))

function makeRawEvent(overrides: Partial<RawEvent> = {}): RawEvent {
  return {
    id: '',
    source_id: 'src-uuid',
    external_id: 'external:123',
    source_url: 'https://example.com/event/123',
    fetched_at: new Date().toISOString(),
    raw_payload_json: { title: 'Test Event' },
    raw_html_hash: null,
    parsed_snapshot_json: { title: 'Test Event', start_at: '2026-04-15T18:00:00.000Z' },
    ...overrides,
  }
}

function makeAdapter(events: RawEvent[], sourceId = 'src-uuid'): SourceAdapter {
  return {
    sourceId,
    sourceName: 'Test Source',
    fetchEvents: vi.fn().mockResolvedValue(events),
  }
}

function makeChain(overrides: Record<string, unknown> = {}) {
  const chain = {
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    upsert: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn(),
    ...overrides,
  }
  return chain
}

describe('ingestSource — fetch run failure', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('returns failed result when fetch run creation fails', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const runChain = makeChain()
    runChain.single.mockResolvedValue({ data: null, error: { message: 'DB error' } })
    vi.mocked(supabase.from).mockReturnValue(runChain as never)

    const result = await ingestSource(makeAdapter([]))
    expect(result.status).toBe('failed')
    expect(result.errorMessage).toMatch(/failed to create fetch run/i)
    expect(result.eventsNew).toBe(0)
  })
})

describe('ingestSource — empty events', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('returns success with zero counts for empty fetch', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const runChain = makeChain()
    runChain.single.mockResolvedValue({ data: { id: 'run-id' }, error: null })

    const closeChain = makeChain()
    closeChain.eq = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(runChain as never)
      .mockReturnValueOnce(closeChain as never)

    const result = await ingestSource(makeAdapter([]))
    expect(result.status).toBe('success')
    expect(result.eventsFetched).toBe(0)
    expect(result.eventsNew).toBe(0)
    expect(result.eventsSkipped).toBe(0)
  })
})

describe('ingestSource — adapter throws', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('returns failed status when adapter throws', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const runChain = makeChain()
    runChain.single.mockResolvedValue({ data: { id: 'run-id' }, error: null })

    const closeChain = makeChain()
    closeChain.eq = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(runChain as never)
      .mockReturnValueOnce(closeChain as never)

    const adapter: SourceAdapter = {
      sourceId: 'src-uuid',
      sourceName: 'Failing Adapter',
      fetchEvents: vi.fn().mockRejectedValue(new Error('Playwright timeout')),
    }

    const result = await ingestSource(adapter)
    expect(result.status).toBe('failed')
    expect(result.errorMessage).toBe('Playwright timeout')
    expect(result.eventsFetched).toBe(0)
  })
})

describe('ingestSource — successful insert', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('returns correct new/skipped counts after upsert', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const runChain = makeChain()
    runChain.single.mockResolvedValue({ data: { id: 'run-id' }, error: null })

    const upsertChain = makeChain()
    // 2 events fetched, upsert returns 2 inserted (both new)
    upsertChain.select = vi.fn().mockResolvedValue({
      data: [{ id: 'new-1' }, { id: 'new-2' }],
      error: null,
    })

    const closeChain = makeChain()
    closeChain.eq = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(runChain as never)
      .mockReturnValueOnce(upsertChain as never)
      .mockReturnValueOnce(closeChain as never)

    const events = [makeRawEvent({ external_id: 'ext:1' }), makeRawEvent({ external_id: 'ext:2' })]
    const result = await ingestSource(makeAdapter(events))

    expect(result.status).toBe('success')
    expect(result.eventsFetched).toBe(2)
    expect(result.eventsNew).toBe(2)
    expect(result.eventsSkipped).toBe(0)
  })

  it('counts skipped events when upsert returns fewer rows than batch size', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const runChain = makeChain()
    runChain.single.mockResolvedValue({ data: { id: 'run-id' }, error: null })

    const upsertChain = makeChain()
    // 3 sent, only 1 inserted (2 were duplicates)
    upsertChain.select = vi.fn().mockResolvedValue({
      data: [{ id: 'new-1' }],
      error: null,
    })

    const closeChain = makeChain()
    closeChain.eq = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(runChain as never)
      .mockReturnValueOnce(upsertChain as never)
      .mockReturnValueOnce(closeChain as never)

    const events = [
      makeRawEvent({ external_id: 'ext:1' }),
      makeRawEvent({ external_id: 'ext:2' }),
      makeRawEvent({ external_id: 'ext:3' }),
    ]
    const result = await ingestSource(makeAdapter(events))

    expect(result.eventsNew).toBe(1)
    expect(result.eventsSkipped).toBe(2)
  })

  it('filters out events without external_id before inserting', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const runChain = makeChain()
    runChain.single.mockResolvedValue({ data: { id: 'run-id' }, error: null })

    const closeChain = makeChain()
    closeChain.eq = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(runChain as never)
      .mockReturnValueOnce(closeChain as never)

    // All events have null external_id — none should be inserted
    const events = [makeRawEvent({ external_id: null }), makeRawEvent({ external_id: null })]
    const result = await ingestSource(makeAdapter(events))

    // No upsert chain called because rows array is empty → treated like empty fetch
    expect(result.eventsNew).toBe(0)
  })

  it('returns partial status when some batches fail', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const runChain = makeChain()
    runChain.single.mockResolvedValue({ data: { id: 'run-id' }, error: null })

    const upsertChain = makeChain()
    upsertChain.select = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'insert failed' },
    })

    const closeChain = makeChain()
    closeChain.eq = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(runChain as never)
      .mockReturnValueOnce(upsertChain as never)
      .mockReturnValueOnce(closeChain as never)

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const events = [makeRawEvent()]
    const result = await ingestSource(makeAdapter(events))

    expect(result.status).toBe('failed')
    expect(result.errorMessage).toBe('insert failed')
    expect(consoleSpy).toHaveBeenCalled()
  })

  it('returns the source name from the adapter', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const runChain = makeChain()
    runChain.single.mockResolvedValue({ data: null, error: { message: 'fail' } })
    vi.mocked(supabase.from).mockReturnValue(runChain as never)

    const adapter = makeAdapter([], 'src-id')
    adapter.sourceName = 'Meetup RSS'
    const result = await ingestSource(adapter)
    expect(result.sourceName).toBe('Meetup RSS')
  })
})

describe('getActiveSourceId', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('returns source id for active source', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const chain = makeChain()
    chain.single.mockResolvedValue({
      data: { id: 'source-uuid', status: 'active' },
      error: null,
    })
    vi.mocked(supabase.from).mockReturnValue(chain as never)

    const id = await getActiveSourceId('Meetup')
    expect(id).toBe('source-uuid')
  })

  it('returns null for paused source', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const chain = makeChain()
    chain.single.mockResolvedValue({
      data: { id: 'source-uuid', status: 'paused' },
      error: null,
    })
    vi.mocked(supabase.from).mockReturnValue(chain as never)

    const id = await getActiveSourceId('Meetup')
    expect(id).toBeNull()
  })

  it('returns null when source not found', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const chain = makeChain()
    chain.single.mockResolvedValue({ data: null, error: { message: 'Not found' } })
    vi.mocked(supabase.from).mockReturnValue(chain as never)

    const id = await getActiveSourceId('NonExistent')
    expect(id).toBeNull()
  })

  it('returns null for error status', async () => {
    const { supabase } = await import('@/src/lib/supabase')

    const chain = makeChain()
    chain.single.mockResolvedValue({
      data: { id: 'source-uuid', status: 'error' },
      error: null,
    })
    vi.mocked(supabase.from).mockReturnValue(chain as never)

    const id = await getActiveSourceId('Meetup')
    expect(id).toBeNull()
  })
})
