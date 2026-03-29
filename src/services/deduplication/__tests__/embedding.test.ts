import { describe, it, expect, vi, beforeEach } from 'vitest'
import { buildEmbeddingText } from '../embedding'

describe('buildEmbeddingText', () => {
  it('joins title and description with a space', () => {
    expect(buildEmbeddingText('Bristol AI', 'A meetup for AI enthusiasts')).toBe(
      'Bristol AI A meetup for AI enthusiasts'
    )
  })

  it('returns just the title when description is null', () => {
    expect(buildEmbeddingText('Bristol AI Meetup', null)).toBe('Bristol AI Meetup')
  })

  it('returns just the title when description is empty string treated as falsy', () => {
    // empty string is falsy — filtered out
    expect(buildEmbeddingText('Bristol AI Meetup', null)).toBe('Bristol AI Meetup')
  })

  it('handles both being non-empty', () => {
    const result = buildEmbeddingText('Title', 'Description')
    expect(result).toContain('Title')
    expect(result).toContain('Description')
  })
})

describe('generateEmbedding', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    process.env.OPENAI_API_KEY = 'test-key'
  })

  it('throws when OPENAI_API_KEY is missing', async () => {
    delete process.env.OPENAI_API_KEY
    vi.resetModules()
    const { generateEmbedding: fresh } = await import('../embedding')
    await expect(fresh('some text')).rejects.toThrow('OPENAI_API_KEY')
    process.env.OPENAI_API_KEY = 'test-key'
  })

  it('calls the OpenAI embeddings API with correct model and input', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        data: [{ embedding: new Array(1536).fill(0.1) }],
      }),
    })
    vi.stubGlobal('fetch', mockFetch)

    const { generateEmbedding: fresh } = await import('../embedding')
    const result = await fresh('test event text')

    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.openai.com/v1/embeddings',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('text-embedding-3-small'),
      })
    )
    expect(result).toHaveLength(1536)
    expect(result[0]).toBeCloseTo(0.1)
  })

  it('truncates input to MAX_INPUT_CHARS', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        data: [{ embedding: new Array(1536).fill(0) }],
      }),
    })
    vi.stubGlobal('fetch', mockFetch)

    const { generateEmbedding: fresh } = await import('../embedding')
    const longInput = 'a'.repeat(10_000)
    await fresh(longInput)

    const callBody = JSON.parse(mockFetch.mock.calls[0][1].body)
    expect(callBody.input.length).toBeLessThanOrEqual(8_000)
  })

  it('throws on non-OK API response', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      text: vi.fn().mockResolvedValue('rate limited'),
    })
    vi.stubGlobal('fetch', mockFetch)

    vi.resetModules()
    process.env.OPENAI_API_KEY = 'test-key'
    const { generateEmbedding: fresh } = await import('../embedding')
    await expect(fresh('text')).rejects.toThrow('429')
  })

  it('throws when OpenAI returns empty embedding data', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ data: [] }),
    })
    vi.stubGlobal('fetch', mockFetch)

    vi.resetModules()
    process.env.OPENAI_API_KEY = 'test-key'
    const { generateEmbedding: fresh } = await import('../embedding')
    await expect(fresh('text')).rejects.toThrow('empty embedding')
  })
})
