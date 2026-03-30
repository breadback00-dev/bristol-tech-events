interface CyberSignalRule {
  label: string
  weight: number
  patterns: RegExp[]
}

export interface CyberSignalResult {
  score: number
  matchedSignals: string[]
  isCyberRelevant: boolean
}

const CYBER_SIGNAL_RULES: CyberSignalRule[] = [
  {
    label: 'core-cyber',
    weight: 3,
    patterns: [
      /\bcyber\b/i,
      /\bcybersecurity\b/i,
      /\binfosec\b/i,
      /\binformation security\b/i,
      /\bsecurity operations\b/i,
      /\bsoc\b/i,
      /\bthreat intelligence\b/i,
      /\bincident response\b/i,
    ],
  },
  {
    label: 'applied-cyber',
    weight: 2,
    patterns: [
      /\bzero trust\b/i,
      /\biam\b/i,
      /\bot security\b/i,
      /\bics security\b/i,
      /\bcloud security\b/i,
      /\bapplication security\b/i,
      /\bappsec\b/i,
      /\bpenetration testing\b/i,
      /\bpen testing\b/i,
      /\bsecurity engineering\b/i,
      /\bthreat hunting\b/i,
      /\bvulnerability\b/i,
      /\bransomware\b/i,
    ],
  },
  {
    label: 'security-community',
    weight: 1,
    patterns: [
      /\bblue team\b/i,
      /\bred team\b/i,
      /\bctf\b/i,
      /\bhacker\b/i,
      /\bhacking\b/i,
      /\bdefender\b/i,
      /\bsecurity meetup\b/i,
    ],
  },
]

export function detectCyberSignals(
  title: string,
  description: string,
  sourceTags: string[] = []
): CyberSignalResult {
  const haystack = `${title} ${description} ${sourceTags.join(' ')}`.trim()

  if (!haystack) {
    return {
      score: 0,
      matchedSignals: [],
      isCyberRelevant: false,
    }
  }

  const matchedSignals: string[] = []
  let score = 0

  for (const rule of CYBER_SIGNAL_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(haystack))) {
      matchedSignals.push(rule.label)
      score += rule.weight
    }
  }

  return {
    score,
    matchedSignals,
    isCyberRelevant: score >= 2,
  }
}
