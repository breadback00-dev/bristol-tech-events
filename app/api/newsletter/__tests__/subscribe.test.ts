import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/src/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
  },
}))

vi.mock('@/src/services/delivery/resend-client', () => ({
  sendConfirmationEmail: vi.fn().mockResolvedValue(undefined),
}))

function makeChain(overrides: Record<string, unknown> = {}) {
  const chain = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn(),
    ...overrides,
  }
  return chain
}

function makeRequest(body: unknown): NextRequest {
  return new NextRequest('http://localhost/api/newsletter/subscribe', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('POST /api/newsletter/subscribe', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('returns 400 for invalid JSON', async () => {
    const { POST } = await import('../subscribe/route')
    const req = new NextRequest('http://localhost/api/newsletter/subscribe', {
      method: 'POST',
      body: 'not-json',
      headers: { 'Content-Type': 'application/json' },
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('returns 400 for missing email', async () => {
    const { POST } = await import('../subscribe/route')
    const res = await POST(makeRequest({}))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toMatch(/email/i)
  })

  it('returns 400 for invalid email format', async () => {
    const { POST } = await import('../subscribe/route')
    const res = await POST(makeRequest({ email: 'not-an-email' }))
    expect(res.status).toBe(400)
  })

  it('returns 409 for already confirmed subscriber', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { POST } = await import('../subscribe/route')

    const chain = makeChain()
    chain.maybeSingle.mockResolvedValue({
      data: { id: 'sub-id', confirmed: true, unsubscribed_at: null },
      error: null,
    })
    vi.mocked(supabase.from).mockReturnValue(chain as never)

    const res = await POST(makeRequest({ email: 'user@example.com' }))
    expect(res.status).toBe(409)
  })

  it('returns 201 and sends confirmation email for new subscriber', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { sendConfirmationEmail } = await import('@/src/services/delivery/resend-client')
    const { POST } = await import('../subscribe/route')

    const selectChain = makeChain()
    selectChain.maybeSingle.mockResolvedValue({ data: null, error: null })

    const insertChain = makeChain()
    insertChain.insert = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectChain as never)
      .mockReturnValueOnce(insertChain as never)

    const res = await POST(makeRequest({ email: 'newuser@example.com' }))
    expect(res.status).toBe(201)
    expect(sendConfirmationEmail).toHaveBeenCalledWith('newuser@example.com', expect.any(String))
  })

  it('normalises email to lowercase', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { sendConfirmationEmail } = await import('@/src/services/delivery/resend-client')
    const { POST } = await import('../subscribe/route')

    const selectChain = makeChain()
    selectChain.maybeSingle.mockResolvedValue({ data: null, error: null })

    const insertChain = makeChain()
    insertChain.insert = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectChain as never)
      .mockReturnValueOnce(insertChain as never)

    await POST(makeRequest({ email: 'USER@EXAMPLE.COM' }))
    expect(sendConfirmationEmail).toHaveBeenCalledWith('user@example.com', expect.any(String))
  })

  it('returns 500 when DB insert fails', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { POST } = await import('../subscribe/route')

    const selectChain = makeChain()
    selectChain.maybeSingle.mockResolvedValue({ data: null, error: null })

    const insertChain = makeChain()
    insertChain.insert = vi.fn().mockResolvedValue({ error: { message: 'DB error' } })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectChain as never)
      .mockReturnValueOnce(insertChain as never)

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await POST(makeRequest({ email: 'user@example.com' }))
    expect(res.status).toBe(500)
    expect(consoleSpy).toHaveBeenCalled()
  })

  it('re-subscribes unsubscribed user and sends new confirmation', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { sendConfirmationEmail } = await import('@/src/services/delivery/resend-client')
    const { POST } = await import('../subscribe/route')

    const selectChain = makeChain()
    selectChain.maybeSingle.mockResolvedValue({
      data: { id: 'sub-id', confirmed: true, unsubscribed_at: '2026-01-01T00:00:00Z' },
      error: null,
    })

    const updateChain = makeChain()
    updateChain.eq = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectChain as never)
      .mockReturnValueOnce(updateChain as never)

    const res = await POST(makeRequest({ email: 'returning@example.com' }))
    expect(res.status).toBe(200)
    expect(sendConfirmationEmail).toHaveBeenCalled()
  })
})

describe('GET /api/newsletter/confirm', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('redirects to invalid when no token provided', async () => {
    const { GET } = await import('../confirm/route')
    const req = new NextRequest('http://localhost/api/newsletter/confirm')
    const res = await GET(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toContain('newsletter=invalid')
  })

  it('redirects to invalid when token not found', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { GET } = await import('../confirm/route')

    const chain = makeChain()
    chain.maybeSingle.mockResolvedValue({ data: null, error: null })
    vi.mocked(supabase.from).mockReturnValue(chain as never)

    const req = new NextRequest('http://localhost/api/newsletter/confirm?token=badtoken')
    const res = await GET(req)
    expect(res.headers.get('location')).toContain('newsletter=invalid')
  })

  it('redirects to already-confirmed when already confirmed', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { GET } = await import('../confirm/route')

    const chain = makeChain()
    chain.maybeSingle.mockResolvedValue({
      data: { id: 'sub-id', confirmed: true },
      error: null,
    })
    vi.mocked(supabase.from).mockReturnValue(chain as never)

    const req = new NextRequest('http://localhost/api/newsletter/confirm?token=abc123')
    const res = await GET(req)
    expect(res.headers.get('location')).toContain('newsletter=already-confirmed')
  })

  it('confirms subscription and redirects to confirmed', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { GET } = await import('../confirm/route')

    const selectChain = makeChain()
    selectChain.maybeSingle.mockResolvedValue({
      data: {
        id: 'sub-id',
        confirmed: false,
        confirmation_expires_at: new Date(Date.now() + 60_000).toISOString(),
      },
      error: null,
    })

    const updateChain = makeChain()
    updateChain.eq = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectChain as never)
      .mockReturnValueOnce(updateChain as never)

    const req = new NextRequest('http://localhost/api/newsletter/confirm?token=validtoken')
    const res = await GET(req)
    expect(res.headers.get('location')).toContain('newsletter=confirmed')
  })

  it('redirects to error when update fails', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { GET } = await import('../confirm/route')

    const selectChain = makeChain()
    selectChain.maybeSingle.mockResolvedValue({
      data: {
        id: 'sub-id',
        confirmed: false,
        confirmation_expires_at: new Date(Date.now() + 60_000).toISOString(),
      },
      error: null,
    })

    const updateChain = makeChain()
    updateChain.eq = vi.fn().mockResolvedValue({ error: { message: 'DB error' } })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectChain as never)
      .mockReturnValueOnce(updateChain as never)

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const req = new NextRequest('http://localhost/api/newsletter/confirm?token=validtoken')
    const res = await GET(req)
    expect(res.headers.get('location')).toContain('newsletter=error')
    expect(consoleSpy).toHaveBeenCalled()
  })

  it('redirects to expired when confirmation token is expired', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { GET } = await import('../confirm/route')

    const chain = makeChain()
    chain.maybeSingle.mockResolvedValue({
      data: {
        id: 'sub-id',
        confirmed: false,
        confirmation_expires_at: new Date(Date.now() - 60_000).toISOString(),
      },
      error: null,
    })
    vi.mocked(supabase.from).mockReturnValue(chain as never)

    const req = new NextRequest('http://localhost/api/newsletter/confirm?token=expiredtoken')
    const res = await GET(req)
    expect(res.headers.get('location')).toContain('newsletter=expired')
  })

  it('processes unsubscribe token and redirects to unsubscribed', async () => {
    const { supabase } = await import('@/src/lib/supabase')
    const { GET } = await import('../confirm/route')

    const selectChain = makeChain()
    selectChain.maybeSingle.mockResolvedValue({
      data: { id: 'sub-id', unsubscribed_at: null },
      error: null,
    })

    const updateChain = makeChain()
    updateChain.eq = vi.fn().mockResolvedValue({ error: null })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(selectChain as never)
      .mockReturnValueOnce(updateChain as never)

    const req = new NextRequest('http://localhost/api/newsletter/confirm?unsubscribe_token=u123')
    const res = await GET(req)
    expect(res.headers.get('location')).toContain('newsletter=unsubscribed')
  })
})
