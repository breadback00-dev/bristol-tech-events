interface BlockchainSignalRule {
  label: string
  weight: number
  patterns: RegExp[]
}

export interface BlockchainSignalResult {
  score: number
  matchedSignals: string[]
  isBlockchainRelevant: boolean
}

const BLOCKCHAIN_SIGNAL_RULES: BlockchainSignalRule[] = [
  {
    label: 'core-blockchain',
    weight: 3,
    patterns: [
      /\bblockchain\b/i,
      /\bweb3\b/i,
      /\bsmart contracts?\b/i,
      /\bethereum\b/i,
      /\bsolidity\b/i,
      /\bdistributed ledger\b/i,
      /\bon[- ]?chain\b/i,
      /\bdapp\b/i,
      /\bprotocol\b/i,
    ],
  },
  {
    label: 'advanced-blockchain',
    weight: 2,
    patterns: [
      /\bzero[- ]?knowledge\b/i,
      /\bzk\b/i,
      /\brollup\b/i,
      /\blayer ?2\b/i,
      /\bl2\b/i,
      /\bwallet infrastructure\b/i,
      /\btokenisation\b/i,
      /\btokenization\b/i,
      /\bcryptography\b/i,
      /\bconsensus\b/i,
    ],
  },
  {
    label: 'builder-context',
    weight: 1,
    patterns: [
      /\bdeveloper\b/i,
      /\bengineering\b/i,
      /\binfrastructure\b/i,
      /\bsecurity\b/i,
      /\bbuild(?:ing)?\b/i,
      /\bresearch\b/i,
    ],
  },
]

const NEGATIVE_PATTERNS = [
  /\btrading signals?\b/i,
  /\bprice prediction\b/i,
  /\bmemecoin\b/i,
  /\bpump\b/i,
  /\binvest now\b/i,
  /\bpassive income\b/i,
  /\bbull run\b/i,
  /\btoken presale\b/i,
  /\bforex\b/i,
  /\bfinancial freedom\b/i,
  /\bget rich\b/i,
]

export function detectBlockchainSignals(
  title: string,
  description: string,
  sourceTags: string[] = []
): BlockchainSignalResult {
  const haystack = `${title} ${description} ${sourceTags.join(' ')}`.trim()

  if (!haystack) {
    return {
      score: 0,
      matchedSignals: [],
      isBlockchainRelevant: false,
    }
  }

  if (NEGATIVE_PATTERNS.some((pattern) => pattern.test(haystack))) {
    return {
      score: 0,
      matchedSignals: [],
      isBlockchainRelevant: false,
    }
  }

  const matchedSignals: string[] = []
  let score = 0

  for (const rule of BLOCKCHAIN_SIGNAL_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(haystack))) {
      matchedSignals.push(rule.label)
      score += rule.weight
    }
  }

  return {
    score,
    matchedSignals,
    isBlockchainRelevant: score >= 2,
  }
}
