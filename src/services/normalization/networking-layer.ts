interface NetworkingSignalRule {
  label: string
  weight: number
  patterns: RegExp[]
}

export interface NetworkingSignalResult {
  score: number
  matchedSignals: string[]
  isNetworkingRelevant: boolean
}

const NETWORKING_SIGNAL_RULES: NetworkingSignalRule[] = [
  {
    label: 'core-networking',
    weight: 3,
    patterns: [
      /\bnetworking\b/i,
      /\bmixer\b/i,
      /\bmeet and greet\b/i,
      /\broundtable\b/i,
      /\bconnect\b/i,
      /\bcoffee morning\b/i,
      /\bbreakfast club\b/i,
      /\bfounder breakfast\b/i,
      /\bend of month drinks\b/i,
    ],
  },
  {
    label: 'community-networking',
    weight: 2,
    patterns: [
      /\bcommunity meetup\b/i,
      /\bcommunity night\b/i,
      /\bafterwork\b/i,
      /\bafter-work\b/i,
      /\bconnect the community\b/i,
      /\bco-working\b/i,
      /\bcoworking\b/i,
      /\bopen networking\b/i,
    ],
  },
  {
    label: 'business-networking',
    weight: 1,
    patterns: [
      /\bbusiness owners\b/i,
      /\bpeer network\b/i,
      /\bcollaboration\b/i,
      /\bintroductions\b/i,
      /\bcommunity building\b/i,
    ],
  },
]

export function detectNetworkingSignals(
  title: string,
  description: string,
  sourceTags: string[] = []
): NetworkingSignalResult {
  const haystack = `${title} ${description} ${sourceTags.join(' ')}`.trim()

  if (!haystack) {
    return {
      score: 0,
      matchedSignals: [],
      isNetworkingRelevant: false,
    }
  }

  const matchedSignals: string[] = []
  let score = 0

  for (const rule of NETWORKING_SIGNAL_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(haystack))) {
      matchedSignals.push(rule.label)
      score += rule.weight
    }
  }

  return {
    score,
    matchedSignals,
    isNetworkingRelevant: score >= 2,
  }
}
