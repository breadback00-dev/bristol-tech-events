interface WorkshopSignalRule {
  label: string
  weight: number
  patterns: RegExp[]
}

export interface WorkshopSignalResult {
  score: number
  matchedSignals: string[]
  isWorkshopRelevant: boolean
}

const WORKSHOP_SIGNAL_RULES: WorkshopSignalRule[] = [
  {
    label: 'core-workshop',
    weight: 3,
    patterns: [
      /\bworkshop\b/i,
      /\bhands[- ]?on\b/i,
      /\bbootcamp\b/i,
      /\btutorial\b/i,
      /\blab\b/i,
      /\bpractical session\b/i,
      /\bbring your laptop\b/i,
    ],
  },
  {
    label: 'instructional-workshop',
    weight: 2,
    patterns: [
      /\bguided exercises?\b/i,
      /\binteractive session\b/i,
      /\blearn by building\b/i,
      /\bcoding session\b/i,
      /\bbuild with\b/i,
      /\btraining\b/i,
      /\bskills workshop\b/i,
      /\bmaker lab\b/i,
      /\bcourse\b/i,
    ],
  },
  {
    label: 'soft-workshop',
    weight: 1,
    patterns: [
      /\bmasterclass\b/i,
      /\blearn\b/i,
    ],
  },
]

const TALK_LIKE_PATTERNS = [
  /\bpanel\b/i,
  /\bkeynote\b/i,
  /\blecture\b/i,
  /\bfireside\b/i,
  /\bspeaker\b/i,
  /\bseminar\b/i,
]

export function detectWorkshopSignals(
  title: string,
  description: string,
  sourceTags: string[] = []
): WorkshopSignalResult {
  const haystack = `${title} ${description} ${sourceTags.join(' ')}`.trim()

  if (!haystack) {
    return {
      score: 0,
      matchedSignals: [],
      isWorkshopRelevant: false,
    }
  }

  const matchedSignals: string[] = []
  let score = 0

  for (const rule of WORKSHOP_SIGNAL_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(haystack))) {
      matchedSignals.push(rule.label)
      score += rule.weight
    }
  }

  const looksTalkLike = TALK_LIKE_PATTERNS.some((pattern) => pattern.test(haystack))
  const onlySoftSignals = matchedSignals.length > 0 && matchedSignals.every((signal) => signal === 'soft-workshop')

  if (looksTalkLike && onlySoftSignals) {
    score = 0
  }

  return {
    score,
    matchedSignals,
    isWorkshopRelevant: score >= 2,
  }
}
