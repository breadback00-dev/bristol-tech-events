interface GreenTechSignalRule {
  label: string
  weight: number
  patterns: RegExp[]
}

export interface GreenTechSignalResult {
  score: number
  matchedSignals: string[]
  isGreenTechRelevant: boolean
}

const GREEN_TECH_SIGNAL_RULES: GreenTechSignalRule[] = [
  {
    label: 'core-green-tech',
    weight: 3,
    patterns: [
      /\bgreen[- ]?tech\b/i,
      /\bclimate tech\b/i,
      /\bclean[- ]?tech\b/i,
      /\bnet[- ]?zero\b/i,
      /\benergy transition\b/i,
      /\bcarbon removal\b/i,
      /\bcarbon capture\b/i,
      /\bdecarboni[sz]ation\b/i,
    ],
  },
  {
    label: 'sustainability-systems',
    weight: 2,
    patterns: [
      /\bsustainability\b/i,
      /\bsustainable\b/i,
      /\bcircular economy\b/i,
      /\brepair\b/i,
      /\breuse\b/i,
      /\bsharing economy\b/i,
      /\bclimate\b/i,
      /\brenewable\b/i,
      /\bsolar\b/i,
      /\bwind\b/i,
      /\belectrification\b/i,
      /\bheat pump\b/i,
    ],
  },
  {
    label: 'environmental-operations',
    weight: 1,
    patterns: [
      /\bcomposting\b/i,
      /\bwaste to worth\b/i,
      /\blow[- ]?carbon\b/i,
      /\bresource efficiency\b/i,
      /\bgreen innovation\b/i,
      /\bclean energy\b/i,
    ],
  },
]

export function detectGreenTechSignals(
  title: string,
  description: string,
  sourceTags: string[] = []
): GreenTechSignalResult {
  const haystack = `${title} ${description} ${sourceTags.join(' ')}`.trim()

  if (!haystack) {
    return {
      score: 0,
      matchedSignals: [],
      isGreenTechRelevant: false,
    }
  }

  const matchedSignals: string[] = []
  let score = 0

  for (const rule of GREEN_TECH_SIGNAL_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(haystack))) {
      matchedSignals.push(rule.label)
      score += rule.weight
    }
  }

  return {
    score,
    matchedSignals,
    isGreenTechRelevant: score >= 2,
  }
}
