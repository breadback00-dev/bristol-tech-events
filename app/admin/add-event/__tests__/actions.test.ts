import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock next/navigation before importing the action
vi.mock('next/navigation', () => ({
  redirect: vi.fn(),
}))

vi.mock('@/src/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
  },
}))

vi.mock('@/src/services/normalization/tag-inferrer', () => ({
  inferTags: vi.fn(() => ['ai', 'meetup']),
}))

function makeChain(insertResult = { data: { id: 'new-event-id' }, error: null }) {
  const chain = {
    insert: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue(insertResult),
    eq: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
  }
  return chain
}

function makeFormData(fields: Record<string, string | null>) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(fields)) {
    if (v !== null) fd.set(k, v)
  }
  return fd
}

describe('addEventAction', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns error when title is missing', async () => {
    const { addEventAction } = await import('../actions')
    const fd = makeFormData({
      title: '',
      start_date: '2026-04-15',
      start_time: '18:00',
    })
    const result = await addEventAction({}, fd)
    expect(result.error).toMatch(/title is required/i)
  })

  it('returns error when start date is missing', async () => {
    const { addEventAction } = await import('../actions')
    const fd = makeFormData({
      title: 'Bristol AI Meetup',
      start_date: '',
      start_time: '18:00',
    })
    const result = await addEventAction({}, fd)
    expect(result.error).toMatch(/start date/i)
  })

  it('returns error when start time is missing', async () => {
    const { addEventAction } = await import('../actions')
    const fd = makeFormData({
      title: 'Bristol AI Meetup',
      start_date: '2026-04-15',
      start_time: '',
    })
    const result = await addEventAction({}, fd)
    expect(result.error).toMatch(/start date/i)
  })

  it('creates event and redirects on success (no venue)', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { redirect } = await import('next/navigation')
    const { addEventAction } = await import('../actions')

    const eventChain = makeChain({ data: { id: 'new-event-id' }, error: null })
    const tagsChain = makeChain({ data: null, error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(eventChain as never) // canonical_events insert
      .mockReturnValueOnce(tagsChain as never) // event_tags insert

    const fd = makeFormData({
      title: 'Bristol AI Meetup',
      start_date: '2026-04-15',
      start_time: '18:00',
    })

    await addEventAction({}, fd).catch(() => {
      // redirect throws — that's expected behaviour in Next.js
    })

    expect(redirect).toHaveBeenCalledWith('/admin')
  })

  it('creates venue row when venue_name is provided', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { addEventAction } = await import('../actions')

    const venueChain = makeChain({ data: { id: 'venue-id' }, error: null })
    const eventChain = makeChain({ data: { id: 'new-event-id' }, error: null })
    const tagsChain = makeChain({ data: null, error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(venueChain as never) // venues insert
      .mockReturnValueOnce(eventChain as never) // canonical_events insert
      .mockReturnValueOnce(tagsChain as never) // event_tags insert

    const fd = makeFormData({
      title: 'Bristol AI Meetup',
      start_date: '2026-04-15',
      start_time: '18:00',
      venue_name: 'Engine Shed',
      venue_postcode: 'BS1 6QH',
    })

    await addEventAction({}, fd).catch(() => {})

    expect(supabase.from).toHaveBeenNthCalledWith(1, 'venues')
    expect(venueChain.insert).toHaveBeenCalledWith({
      name: 'Engine Shed',
      postcode: 'BS1 6QH',
    })
  })

  it('returns error when canonical_events insert fails', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { addEventAction } = await import('../actions')

    const eventChain = makeChain({ data: null, error: { message: 'DB constraint violated' } })
    vi.mocked(supabase.from).mockReturnValue(eventChain as never)

    const fd = makeFormData({
      title: 'Bristol AI Meetup',
      start_date: '2026-04-15',
      start_time: '18:00',
    })

    const result = await addEventAction({}, fd)
    expect(result.error).toMatch(/failed to create event/i)
  })

  it('returns error when venue insert fails', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { addEventAction } = await import('../actions')

    const venueChain = makeChain({ data: null, error: { message: 'Venue insert failed' } })
    vi.mocked(supabase.from).mockReturnValue(venueChain as never)

    const fd = makeFormData({
      title: 'Bristol AI Meetup',
      start_date: '2026-04-15',
      start_time: '18:00',
      venue_name: 'Engine Shed',
    })

    const result = await addEventAction({}, fd)
    expect(result.error).toMatch(/failed to create venue/i)
  })

  it('skips tag insert when inferTags returns empty array', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { inferTags } = await import('@/src/services/normalization/tag-inferrer')
    const { addEventAction } = await import('../actions')

    vi.mocked(inferTags).mockReturnValue([])

    const eventChain = makeChain({ data: { id: 'new-event-id' }, error: null })
    vi.mocked(supabase.from).mockReturnValue(eventChain as never)

    const fd = makeFormData({
      title: 'Generic Event',
      start_date: '2026-04-15',
      start_time: '18:00',
    })

    await addEventAction({}, fd).catch(() => {})

    // Only canonical_events insert — no event_tags call
    expect(supabase.from).toHaveBeenCalledTimes(1)
    expect(supabase.from).toHaveBeenCalledWith('canonical_events')
  })
})
