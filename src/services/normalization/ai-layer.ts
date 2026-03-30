interface AiSignalRule {
  label: string
  weight: number
  patterns: RegExp[]
}

export interface AiSignalResult {
  score: number
  matchedSignals: string[]
  isAiRelevant: boolean
}

const AI_SIGNAL_RULES: AiSignalRule[] = [
  {
    label: 'core-ai',
    weight: 3,
    patterns: [
      /\bai\b/i,
      /artificial intelligence/i,
      /machine learning/i,
      /\bml\b/i,
      /generative ai/i,
      /\bgenai\b/i,
      /\bllm\b/i,
      /large language model/i,
      /\bgpt\b/i,
    ],
  },
  {
    label: 'applied-ai',
    weight: 2,
    patterns: [
      /deep learning/i,
      /neural network/i,
      /\bnlp\b/i,
      /natural language processing/i,
      /computer vision/i,
      /\bmlops\b/i,
      /\brag\b/i,
      /prompt engineering/i,
      /vector database/i,
      /fine[- ]?tuning/i,
    ],
  },
  {
    label: 'data-ai',
    weight: 2,
    patterns: [
      /data science/i,
      /predictive/i,
      /analytics/i,
      /intelligent systems/i,
      /autonomous systems/i,
    ],
  },
]

export function detectAiSignals(
  title: string,
  description: string,
  sourceTags: string[] = []
): AiSignalResult {
  const haystack = `${title} ${description} ${sourceTags.join(' ')}`.trim()

  if (!haystack) {
    return {
      score: 0,
      matchedSignals: [],
      isAiRelevant: false,
    }
  }

  const matchedSignals: string[] = []
  let score = 0

  for (const rule of AI_SIGNAL_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(haystack))) {
      matchedSignals.push(rule.label)
      score += rule.weight
    }
  }

  return {
    score,
    matchedSignals,
    isAiRelevant: score >= 2,
  }
}
