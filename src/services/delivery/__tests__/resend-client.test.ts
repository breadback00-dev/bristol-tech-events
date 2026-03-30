import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock resend before importing the module under test
vi.mock('resend', () => ({
  Resend: vi.fn().mockImplementation(() => ({
    emails: {
      send: vi.fn().mockResolvedValue({ data: { id: 'email-id' }, error: null }),
    },
  })),
}))

describe('sendWeeklyDigest', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    process.env.RESEND_API_KEY = 'test-resend-key'
  })

  it('returns {sent:0, failed:0} for empty recipients', async () => {
    const { sendWeeklyDigest } = await import('../resend-client')
    const digest = { subject: 'Weekly Digest', html: '<p>Hi</p>', eventCount: 5, weekStart: new Date(), weekEnd: new Date() }
    const result = await sendWeeklyDigest(digest, [])
    expect(result).toEqual({ sent: 0, failed: 0 })
  })

  it('sends personalized digest per recipient with unsubscribe link', async () => {
    const { Resend } = await import('resend')
    const { sendWeeklyDigest } = await import('../resend-client')

    const mockSend = vi.fn().mockResolvedValue({})
    vi.mocked(Resend).mockImplementation(() => ({ emails: { send: mockSend } }) as never)

    const digest = { subject: 'Weekly Digest', html: '<p>Hi {{unsubscribe_url}}</p>', eventCount: 3, weekStart: new Date(), weekEnd: new Date() }
    const recipients = [
      { email: 'a@example.com', unsubscribeToken: 'token-a' },
      { email: 'b@example.com', unsubscribeToken: 'token-b' },
      { email: 'c@example.com', unsubscribeToken: 'token-c' },
    ]
    const result = await sendWeeklyDigest(digest, recipients)

    expect(mockSend).toHaveBeenCalledTimes(3)
    expect(mockSend).toHaveBeenCalledWith(expect.objectContaining({
      to: 'a@example.com',
      subject: 'Weekly Digest',
      html: expect.stringContaining('unsubscribe_token=token-a'),
    }))
    expect(result.sent).toBe(3)
    expect(result.failed).toBe(0)
  })

  it('sends one message per recipient for larger recipient lists', async () => {
    const { Resend } = await import('resend')
    const { sendWeeklyDigest } = await import('../resend-client')

    const mockSend = vi.fn().mockResolvedValue({})
    vi.mocked(Resend).mockImplementation(() => ({ emails: { send: mockSend } }) as never)

    const digest = { subject: 'Digest', html: '<p>content</p>', eventCount: 1, weekStart: new Date(), weekEnd: new Date() }
    const recipients = Array.from({ length: 110 }, (_, i) => ({
      email: `user${i}@example.com`,
      unsubscribeToken: `token-${i}`,
    }))
    const result = await sendWeeklyDigest(digest, recipients)

    expect(mockSend).toHaveBeenCalledTimes(110)
    expect(result.sent).toBe(110)
    expect(result.failed).toBe(0)
  })

  it('counts failed recipients when sends throw', async () => {
    const { Resend } = await import('resend')
    const { sendWeeklyDigest } = await import('../resend-client')

    const mockSend = vi.fn()
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error('rate limit'))
      .mockResolvedValue({})

    vi.mocked(Resend).mockImplementation(() => ({ emails: { send: mockSend } }) as never)

    const digest = { subject: 'Digest', html: '<p>content</p>', eventCount: 1, weekStart: new Date(), weekEnd: new Date() }
    const recipients = Array.from({ length: 3 }, (_, i) => ({
      email: `user${i}@example.com`,
      unsubscribeToken: `token-${i}`,
    }))

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const result = await sendWeeklyDigest(digest, recipients)

    expect(result.sent).toBe(2)
    expect(result.failed).toBe(1)
    expect(consoleSpy).toHaveBeenCalled()
  })

  it('throws when RESEND_API_KEY is missing', async () => {
    delete process.env.RESEND_API_KEY
    vi.resetModules()
    const { sendWeeklyDigest } = await import('../resend-client')
    const digest = { subject: 'Digest', html: '<p>content</p>', eventCount: 1, weekStart: new Date(), weekEnd: new Date() }
    await expect(sendWeeklyDigest(digest, [{ email: 'a@example.com', unsubscribeToken: 'abc' }])).rejects.toThrow('RESEND_API_KEY')
    process.env.RESEND_API_KEY = 'test-key'
  })
})

describe('sendConfirmationEmail', () => {
  beforeEach(() => {
    process.env.RESEND_API_KEY = 'test-resend-key'
  })

  it('sends a confirmation email with the token URL', async () => {
    const { Resend } = await import('resend')
    const { sendConfirmationEmail } = await import('../resend-client')

    const mockSend = vi.fn().mockResolvedValue({})
    vi.mocked(Resend).mockImplementation(() => ({ emails: { send: mockSend } }) as never)

    await sendConfirmationEmail('user@example.com', 'abc123token')

    expect(mockSend).toHaveBeenCalledWith(expect.objectContaining({
      to: 'user@example.com',
      subject: 'Confirm your Bristol Tech Events subscription',
      html: expect.stringContaining('abc123token'),
    }))
  })

  it('includes the confirmation URL in the email body', async () => {
    const { Resend } = await import('resend')

    const mockSend = vi.fn().mockResolvedValue({})
    vi.mocked(Resend).mockImplementation(() => ({ emails: { send: mockSend } }) as never)

    process.env.NEXT_PUBLIC_BASE_URL = 'https://mysite.com'
    vi.resetModules()
    const { sendConfirmationEmail: fresh } = await import('../resend-client')
    const freshSend = vi.fn().mockResolvedValue({})
    vi.mocked(Resend).mockImplementation(() => ({ emails: { send: freshSend } }) as never)

    await fresh('user@example.com', 'mytoken')

    const callArgs = freshSend.mock.calls[0][0] as { html: string }
    expect(callArgs.html).toContain('/api/newsletter/confirm?token=mytoken')
  })

  it('URL-encodes special characters in token', async () => {
    const { Resend } = await import('resend')
    vi.resetModules()
    const { sendConfirmationEmail } = await import('../resend-client')

    const mockSend = vi.fn().mockResolvedValue({})
    vi.mocked(Resend).mockImplementation(() => ({ emails: { send: mockSend } }) as never)

    await sendConfirmationEmail('user@example.com', 'token+with/special=chars')

    const callArgs = mockSend.mock.calls[0][0] as { html: string }
    expect(callArgs.html).not.toContain('token+with/special=chars')
    expect(callArgs.html).toContain(encodeURIComponent('token+with/special=chars'))
  })
})
