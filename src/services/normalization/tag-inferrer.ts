/**
 * Tag inference from event title and description.
 * Tags must match the CHECK constraint in the DB schema.
 */

type Tag = 'deep-tech' | 'green-tech' | 'creative-tech' | 'fintech' | 'founder' | 'meetup' | 'workshop' | 'conference' | 'ai' | 'free'

interface TagRule {
  tag: Tag
  patterns: RegExp[]
}

const TAG_RULES: TagRule[] = [
  {
    tag: 'ai',
    patterns: [
      /\b(ai|artificial intelligence|machine learning|llm|gpt|deep learning|neural network|nlp|data science|ml|generative ai|large language)\b/i,
    ],
  },
  {
    tag: 'deep-tech',
    patterns: [
      /\b(quantum|aerospace|robotics|semiconductor|photonics|biotech|medtech|defence|deep.?tech|simulation|digital twin)\b/i,
    ],
  },
  {
    tag: 'green-tech',
    patterns: [
      /\b(green.?tech|sustainability|sustainable|climate|net.?zero|clean.?tech|renewable|carbon|energy transition)\b/i,
    ],
  },
  {
    tag: 'fintech',
    patterns: [
      /\b(fintech|finance|financial.?tech|payments|banking|investment|crypto|blockchain|defi)\b/i,
    ],
  },
  {
    tag: 'founder',
    patterns: [
      /\b(founder|startup|start.?up|entrepreneur|pitch|investor|venture|accelerator|incubator|scale.?up)\b/i,
    ],
  },
  {
    tag: 'workshop',
    patterns: [
      /\b(workshop|hands.?on|training|bootcamp|course|learn|tutorial)\b/i,
    ],
  },
  {
    tag: 'conference',
    patterns: [
      /\b(conference|summit|symposium|festival|expo|convention)\b/i,
    ],
  },
  {
    tag: 'creative-tech',
    patterns: [
      /\b(design|ux|ui|creative|digital arts|games|gaming|media|film|animation|vr|ar|xr|immersive)\b/i,
    ],
  },
]

export function inferTags(title: string, description: string): Tag[] {
  const text = `${title} ${description}`
  const tags = new Set<Tag>()

  // Always include meetup as base tag for community events
  tags.add('meetup')

  for (const rule of TAG_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(text)) {
        tags.add(rule.tag)
        break
      }
    }
  }

  return Array.from(tags)
}

export function inferIsFree(snapshot: Record<string, unknown>): boolean | null {
  const isFreeParsed = snapshot['is_free']
  if (typeof isFreeParsed === 'boolean') return isFreeParsed

  const title = (snapshot['title'] as string ?? '').toLowerCase()
  const description = (snapshot['description'] as string ?? '').toLowerCase()

  if (/\bfree\b/.test(title) || /\bfree\b/.test(description)) return true

  return null
}
