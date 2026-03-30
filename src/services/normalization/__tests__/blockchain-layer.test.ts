import { describe, expect, it } from 'vitest'
import { detectBlockchainSignals } from '../blockchain-layer'

describe('detectBlockchainSignals', () => {
  it('marks technical blockchain events as relevant', () => {
    const result = detectBlockchainSignals(
      'Ethereum Smart Contracts Workshop',
      'A developer session on Solidity, protocol design and on-chain apps'
    )

    expect(result.isBlockchainRelevant).toBe(true)
    expect(result.score).toBeGreaterThanOrEqual(3)
    expect(result.matchedSignals).toContain('core-blockchain')
  })

  it('marks advanced Web3 research topics as relevant', () => {
    const result = detectBlockchainSignals(
      'Zero-Knowledge Rollup Deep Dive',
      'Research talk on L2 architecture, wallets and cryptography'
    )

    expect(result.isBlockchainRelevant).toBe(true)
    expect(result.matchedSignals.length).toBeGreaterThan(0)
  })

  it('does not mark speculative crypto marketing as relevant', () => {
    const result = detectBlockchainSignals(
      'Crypto Bull Run Night',
      'Price predictions, token presale tips and passive income ideas'
    )

    expect(result.isBlockchainRelevant).toBe(false)
    expect(result.score).toBe(0)
  })

  it('does not mark generic fintech events as blockchain by default', () => {
    const result = detectBlockchainSignals(
      'FinTech Breakfast',
      'A session on payments and banking infrastructure'
    )

    expect(result.isBlockchainRelevant).toBe(false)
    expect(result.score).toBeLessThan(2)
  })
})
