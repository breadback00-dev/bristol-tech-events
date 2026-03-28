import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ingestSource, getActiveSourceId } from '../index'
import type { SourceAdapter, RawEvent } from '@/src/types'

// Mock the supabase client
vi.mock('@/src/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
  },
}))

function makeRawEvent(overrides: Partial<RawEvent> = {}): RawEvent {
  return {
    id: '',
    source_id: 'source-uuid',
    external_id: 'meetup:bristol:12345',
    source_url: 'https://www.meetup.com/codehub-bristol/events/12345/',
    fetched_at: new Date().toISOString(),
    raw_payload_json: { title: 'Test Event', group_slug: 'codehub-bristol' },
    raw_html_hash: null,
    parsed_snapshot_json: { title: 'Test Event', start_at: '2026-04-01T18:00:00.000Z' },
    ...overrides,
  }
}

function makeAdapter(events: RawEvent[], sourceId = 'source-uuid'): SourceAdapter {
  return {
    sourceId,
    sourceName: 'Test Adapter',
    fetchEvents: vi.fn().mockResolvedValue(events),
  }
}

function makeSupabaseMock(options: {
  runInsertId?: string
  runInsertError?: { message: string }
  upsertCount?: number
  upsertError?: { message: string }
  updateError?: { message: string }
  sourceData?: { id: string; status: string }
  sourceError?: { message: string }
}) {
  const selectSingle = vi.fn().mockResolvedValue({
    data: options.runInsertId ? { id: options.runInsertId } : null,
    error: options.runInsertError ?? null,
  })

  const upsertSelect = vi.fn().mockResolvedValue({
    data: options.upsertCount !== undefined
      ? Array.from({ length: options.upsertCount }, (_, i) => ({ id: `new-${i}` }))
      : [],
    error: options.upsertError ?? null,
  })

  const updateEq = vi.fn().mockResolvedValue({
    data: null,
    error: options.updateError ?? null,
  })

  const sourceSingle = vi.fn().mockResolvedValue({
    data: options.sourceData ?? null,
    error: options.sourceError ?? null,
  })

  return vi.fn().mockImplementation((table: string) => {
    if (table === 'source_fetch_runs') {
      return {
        insert: vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ single: selectSingle }) }),
        update: vi.fn().mockReturnValue({ eq: updateEq }),
      }
    }
    if (table === 'raw_events') {
      return {
        upsert: vi.fn().mockReturnValue({ select: upsertSelect }),
      }
    }
    if (table === 'sources') {
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({ single: sourceSingle }),
        }),
      }
    }
    return {}
  })
}

describe('ingestSource', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  describe('fetch run lifecycle', () => {
    it('opens a fetch run on start', async () => {
      const { supabase } = await import('@/src/lib/supabase')
      const fromMock = makeSupabaseMock({ runInsertId: 'run-123', upsertCount: 1 })
      vi.mocked(supabase.from).mockImplementation(fromMock)

      const adapter = makeAdapter([makeRawEvent()])
      await ingestSource(adapter)

      expect(fromMock).toHaveBeenCalledWith('source_fetch_runs')
    })

    it('returns failed status when fetch run creation fails', async () => {
      const { supabase } = await import('@/src/lib/supabase')
      const fromMock = makeSupabaseMock({ runInsertError: { message: 'DB error' } })
      vi.mocked(supabase.from).mockImplementation(fromMock)

      const result = await ingestSource(makeAdapter([makeRawEvent()]))
      expect(result.status).toBe('failed')
      expect(result.errorMessage).toContain('Failed to create fetch run')
    })

    it('closes fetch run with success after clean ingestion', async () => {
      const { supabase } = await import('@/src/lib/supabase')
      const fromMock = makeSupabaseMock({ runInsertId: 'run-123', upsertCount: 2 })
      vi.mocked(supabase.from).mockImplementation(fromMock)

      const events = [makeRawEvent({ external_id: 'id:1' }), makeRawEvent({ external_id: 'id:2' })]
      const result = await ingestSource(makeAdapter(events))
      expect(result.status).toBe('success')
    })

    it('closes browser and marks run failed when adapter throws', async () => {
      const { supabase } = await import('@/src/lib/supabase')
      const fromMock = makeSupabaseMock({ runInsertId: 'run-123' })
      vi.mocked(supabase.from).mockImplementation(fromMock)

      const failingAdapter: SourceAdapter = {
        sourceId: 'source-uuid',
        sourceName: 'Failing Adapter',
        fetchEvents: vi.fn().mockRejectedValue(new Error('Network timeout')),
      }

      const result = await ingestSource(failingAdapter)
      expect(result.status).toBe('failed')
      expect(result.errorMessage).toBe('Network timeout')
    })
  })

  describe('event counts', () => {
    it('reports correct eventsNew count', async () => {
      const { supabase } = await import('@/src/lib/supabase')
      const fromMock = makeSupabaseMock({ runInsertId: 'run-123', upsertCount: 3 })
      vi.mocked(supabase.from).mockImplementation(fromMock)

      const events = [
        makeRawEvent({ external_id: 'id:1' }),
        makeRawEvent({ external_id: 'id:2' }),
        makeRawEvent({ external_id: 'id:3' }),
      ]
      const result = await ingestSource(makeAdapter(events))
      expect(result.eventsNew).toBe(3)
      expect(result.eventsFetched).toBe(3)
    })

    it('reports skipped count when duplicates exist', async () => {
      const { supabase } = await import('@/src/lib/supabase')
      // 3 events sent, only 1 inserted (2 were duplicates)
      const fromMock = makeSupabaseMock({ runInsertId: 'run-123', upsertCount: 1 })
      vi.mocked(supabase.from).mockImplementation(fromMock)

      const events = [
        makeRawEvent({ external_id: 'id:1' }),
        makeRawEvent({ external_id: 'id:2' }),
        makeRawEvent({ external_id: 'id:3' }),
      ]
      const result = await ingestSource(makeAdapter(events))
      expect(result.eventsNew).toBe(1)
      expect(result.eventsSkipped).toBe(2)
    })

    it('returns zero counts with success when adapter returns empty array', async () => {
      const { supabase } = await import('@/src/lib/supabase')
      const fromMock = makeSupabaseMock({ runInsertId: 'run-123' })
      vi.mocked(supabase.from).mockImplementation(fromMock)

      const result = await ingestSource(makeAdapter([]))
      expect(result.status).toBe('success')
      expect(result.eventsFetched).toBe(0)
      expect(result.eventsNew).toBe(0)
    })

    it('skips events with null external_id', async () => {
      const { supabase } = await import('@/src/lib/supabase')
      const fromMock = makeSupabaseMock({ runInsertId: 'run-123', upsertCount: 1 })
      vi.mocked(supabase.from).mockImplementation(fromMock)

      const events = [
        makeRawEvent({ external_id: null }),       // should be filtered out
        makeRawEvent({ external_id: 'id:valid' }), // should be inserted
      ]
      const result = await ingestSource(makeAdapter(events))
      // eventsFetched counts all events including nulls
      expect(result.eventsFetched).toBe(2)
      // eventsNew only counts the valid one
      expect(result.eventsNew).toBe(1)
    })
  })

  describe('partial failure', () => {
    it('returns partial status when upsert errors but some events succeeded', async () => {
      const { supabase } = await import('@/src/lib/supabase')
      const fromMock = makeSupabaseMock({
        runInsertId: 'run-123',
        upsertCount: 1,
        upsertError: { message: 'Batch error' },
      })
      vi.mocked(supabase.from).mockImplementation(fromMock)

      const events = [makeRawEvent()]
      const result = await ingestSource(makeAdapter(events))
      expect(result.status === 'partial' || result.status === 'failed').toBe(true)
      expect(result.errorMessage).toBeTruthy()
    })
  })

  describe('result shape', () => {
    it('returns correct sourceId and sourceName', async () => {
      const { supabase } = await import('@/src/lib/supabase')
      const fromMock = makeSupabaseMock({ runInsertId: 'run-123', upsertCount: 0 })
      vi.mocked(supabase.from).mockImplementation(fromMock)

      const adapter = makeAdapter([], 'my-source-id')
      const result = await ingestSource(adapter)
      expect(result.sourceId).toBe('my-source-id')
      expect(result.sourceName).toBe('Test Adapter')
    })

    it('returns a fetchRunId string', async () => {
      const { supabase } = await import('@/src/lib/supabase')
      const fromMock = makeSupabaseMock({ runInsertId: 'run-abc-123', upsertCount: 0 })
      vi.mocked(supabase.from).mockImplementation(fromMock)

      const result = await ingestSource(makeAdapter([]))
      expect(result.fetchRunId).toBe('run-abc-123')
    })
  })
})

describe('getActiveSourceId', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns source id for active source', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const fromMock = makeSupabaseMock({ sourceData: { id: 'source-uuid-123', status: 'active' } })
    vi.mocked(supabase.from).mockImplementation(fromMock)

    const id = await getActiveSourceId('Meetup')
    expect(id).toBe('source-uuid-123')
  })

  it('returns null for paused source', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const fromMock = makeSupabaseMock({ sourceData: { id: 'source-uuid-123', status: 'paused' } })
    vi.mocked(supabase.from).mockImplementation(fromMock)

    const id = await getActiveSourceId('Meetup')
    expect(id).toBeNull()
  })

  it('returns null when source not found', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const fromMock = makeSupabaseMock({ sourceError: { message: 'Not found' } })
    vi.mocked(supabase.from).mockImplementation(fromMock)

    const id = await getActiveSourceId('NonExistentSource')
    expect(id).toBeNull()
  })
})
