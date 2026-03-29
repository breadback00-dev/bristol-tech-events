import { describe, it, expect, vi, beforeEach } from 'vitest'
import { runDeduplicationPipeline } from '../pipeline'

vi.mock('../tier1-exact', () => ({
  runTier1Deduplication: vi.fn(),
}))

vi.mock('../tier2-fuzzy', () => ({
  runTier2Deduplication: vi.fn(),
}))

vi.mock('../tier3-semantic', () => ({
  embedCanonicalEvent: vi.fn(),
  runTier3Deduplication: vi.fn(),
}))

describe('runDeduplicationPipeline', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('runs all three tiers and returns totals when OPENAI_API_KEY is set', async () => {
    process.env.OPENAI_API_KEY = 'test-key'

    const { runTier1Deduplication } = await import('../tier1-exact')
    const { runTier2Deduplication } = await import('../tier2-fuzzy')
    const { embedCanonicalEvent, runTier3Deduplication } = await import('../tier3-semantic')

    vi.mocked(runTier1Deduplication).mockResolvedValue(1)
    vi.mocked(runTier2Deduplication).mockResolvedValue(2)
    vi.mocked(embedCanonicalEvent).mockResolvedValue(undefined)
    vi.mocked(runTier3Deduplication).mockResolvedValue(3)

    const result = await runDeduplicationPipeline('event-id')

    expect(result).toEqual({
      tier1Candidates: 1,
      tier2Candidates: 2,
      tier3Candidates: 3,
      total: 6,
    })
    expect(embedCanonicalEvent).toHaveBeenCalledWith('event-id')
    expect(runTier3Deduplication).toHaveBeenCalledWith('event-id')

    delete process.env.OPENAI_API_KEY
  })

  it('skips tier3 and embedding when OPENAI_API_KEY is not set', async () => {
    delete process.env.OPENAI_API_KEY

    const { runTier1Deduplication } = await import('../tier1-exact')
    const { runTier2Deduplication } = await import('../tier2-fuzzy')
    const { embedCanonicalEvent, runTier3Deduplication } = await import('../tier3-semantic')

    vi.mocked(runTier1Deduplication).mockResolvedValue(1)
    vi.mocked(runTier2Deduplication).mockResolvedValue(1)

    const result = await runDeduplicationPipeline('event-id')

    expect(result).toEqual({
      tier1Candidates: 1,
      tier2Candidates: 1,
      tier3Candidates: 0,
      total: 2,
    })
    expect(embedCanonicalEvent).not.toHaveBeenCalled()
    expect(runTier3Deduplication).not.toHaveBeenCalled()
  })

  it('returns zero totals when no duplicates found', async () => {
    process.env.OPENAI_API_KEY = 'test-key'

    const { runTier1Deduplication } = await import('../tier1-exact')
    const { runTier2Deduplication } = await import('../tier2-fuzzy')
    const { embedCanonicalEvent, runTier3Deduplication } = await import('../tier3-semantic')

    vi.mocked(runTier1Deduplication).mockResolvedValue(0)
    vi.mocked(runTier2Deduplication).mockResolvedValue(0)
    vi.mocked(embedCanonicalEvent).mockResolvedValue(undefined)
    vi.mocked(runTier3Deduplication).mockResolvedValue(0)

    const result = await runDeduplicationPipeline('event-id')
    expect(result.total).toBe(0)

    delete process.env.OPENAI_API_KEY
  })
})
