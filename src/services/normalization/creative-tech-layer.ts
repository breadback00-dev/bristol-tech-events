interface CreativeTechSignalRule {
  label: string
  weight: number
  patterns: RegExp[]
}

export interface CreativeTechSignalResult {
  score: number
  matchedSignals: string[]
  isCreativeTechRelevant: boolean
}

const CREATIVE_TECH_SIGNAL_RULES: CreativeTechSignalRule[] = [
  {
    label: 'core-creative-tech',
    weight: 3,
    patterns: [
      /\bcreative tech\b/i,
      /\bdesign systems?\b/i,
      /\bux\b/i,
      /\bui\b/i,
      /\buser experience\b/i,
      /\bimmersive\b/i,
      /\bxr\b/i,
      /\bvr\b/i,
      /\bar\b/i,
      /\bvirtual reality\b/i,
      /\baugmented reality\b/i,
      /\bmixed reality\b/i,
    ],
  },
  {
    label: 'digital-media-tech',
    weight: 2,
    patterns: [
      /\bdigital arts?\b/i,
      /\binteractive media\b/i,
      /\bmedia tech\b/i,
      /\bgames?\b/i,
      /\bgaming\b/i,
      /\banimation\b/i,
      /\bmotion design\b/i,
      /\bexperience design\b/i,
      /\bservice design\b/i,
      /\bproduct design\b/i,
      /\bassistive music technology\b/i,
    ],
  },
  {
    label: 'creative-tooling',
    weight: 1,
    patterns: [
      /\bmaker\b/i,
      /\bmakers\b/i,
      /\bstorytelling\b/i,
      /\bcreative coding\b/i,
      /\bdigital culture\b/i,
      /\bsonic\b/i,
    ],
  },
]

export function detectCreativeTechSignals(
  title: string,
  description: string,
  sourceTags: string[] = []
): CreativeTechSignalResult {
  const haystack = `${title} ${description} ${sourceTags.join(' ')}`.trim()

  if (!haystack) {
    return {
      score: 0,
      matchedSignals: [],
      isCreativeTechRelevant: false,
    }
  }

  const matchedSignals: string[] = []
  let score = 0

  for (const rule of CREATIVE_TECH_SIGNAL_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(haystack))) {
      matchedSignals.push(rule.label)
      score += rule.weight
    }
  }

  return {
    score,
    matchedSignals,
    isCreativeTechRelevant: score >= 2,
  }
}
