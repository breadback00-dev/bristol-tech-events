interface TalksSignalRule {
  label: string
  weight: number
  patterns: RegExp[]
}

export interface TalksSignalResult {
  score: number
  matchedSignals: string[]
  isTalksRelevant: boolean
}

const TALKS_SIGNAL_RULES: TalksSignalRule[] = [
  {
    label: 'core-talks',
    weight: 3,
    patterns: [
      /\btalk\b/i,
      /\btalks\b/i,
      /\blecture\b/i,
      /\bpanel\b/i,
      /\bpanels\b/i,
      /\bkeynote\b/i,
      /\bfireside\b/i,
      /\bq&a\b/i,
      /\bspeaker\b/i,
      /\bspeakers\b/i,
    ],
  },
  {
    label: 'event-format-talks',
    weight: 2,
    patterns: [
      /\bconversation\b/i,
      /\btechnical lecture\b/i,
      /\bfounder stories\b/i,
      /\bshowcase day\b/i,
      /\bstage discussion\b/i,
      /\bguest speaker\b/i,
      /\bseminar\b/i,
      /\bwebinar\b/i,
    ],
  },
  {
    label: 'community-talks',
    weight: 1,
    patterns: [
      /\bstorytelling\b/i,
      /\bcase study\b/i,
      /\binsights\b/i,
      /\bdeep dive\b/i,
      /\bask me anything\b/i,
    ],
  },
]

export function detectTalksSignals(
  title: string,
  description: string,
  sourceTags: string[] = []
): TalksSignalResult {
  const haystack = `${title} ${description} ${sourceTags.join(' ')}`.trim()

  if (!haystack) {
    return {
      score: 0,
      matchedSignals: [],
      isTalksRelevant: false,
    }
  }

  const matchedSignals: string[] = []
  let score = 0

  for (const rule of TALKS_SIGNAL_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(haystack))) {
      matchedSignals.push(rule.label)
      score += rule.weight
    }
  }

  return {
    score,
    matchedSignals,
    isTalksRelevant: score >= 2,
  }
}
