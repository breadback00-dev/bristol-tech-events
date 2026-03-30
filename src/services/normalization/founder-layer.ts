interface FounderSignalRule {
  label: string
  weight: number
  patterns: RegExp[]
}

export interface FounderSignalResult {
  score: number
  matchedSignals: string[]
  isFounderRelevant: boolean
}

const FOUNDER_SIGNAL_RULES: FounderSignalRule[] = [
  {
    label: 'core-founder',
    weight: 3,
    patterns: [
      /\bfounder\b/i,
      /\bfounders\b/i,
      /\bstartup\b/i,
      /\bstart[- ]?up\b/i,
      /\bentrepreneur\b/i,
      /\bentrepreneurs\b/i,
      /\bco[- ]?founder\b/i,
      /\bcofounder\b/i,
      /\bventure capital\b/i,
      /\bvc\b/i,
      /\bangel investor\b/i,
      /\bpre[- ]?seed\b/i,
      /\bseed stage\b/i,
      /\bearly[- ]?stage\b/i,
    ],
  },
  {
    label: 'growth-founder',
    weight: 2,
    patterns: [
      /\baccelerator\b/i,
      /\bincubator\b/i,
      /\bdemo day\b/i,
      /\bpitch night\b/i,
      /\bpitch deck\b/i,
      /\binvestor readiness\b/i,
      /\binvestment readiness\b/i,
      /\bventure\b/i,
      /\bscale[- ]?up\b/i,
      /\bgo[- ]?to[- ]?market\b/i,
      /\bfundraising\b/i,
      /\bcapital raising\b/i,
    ],
  },
  {
    label: 'community-founder',
    weight: 1,
    patterns: [
      /\bbusiness owners\b/i,
      /\bfounder breakfast\b/i,
      /\bfounder dinner\b/i,
      /\bfounder meetup\b/i,
      /\bstartup networking\b/i,
      /\bentrepreneur meetup\b/i,
      /\boperator meetup\b/i,
    ],
  },
]

export function detectFounderSignals(
  title: string,
  description: string,
  sourceTags: string[] = []
): FounderSignalResult {
  const haystack = `${title} ${description} ${sourceTags.join(' ')}`.trim()

  if (!haystack) {
    return {
      score: 0,
      matchedSignals: [],
      isFounderRelevant: false,
    }
  }

  const matchedSignals: string[] = []
  let score = 0

  for (const rule of FOUNDER_SIGNAL_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(haystack))) {
      matchedSignals.push(rule.label)
      score += rule.weight
    }
  }

  return {
    score,
    matchedSignals,
    isFounderRelevant: score >= 2,
  }
}
