/**
 * Tag inference from event title and description.
 * Tags must match the CHECK constraint in the DB schema.
 */

import { detectAiSignals } from './ai-layer'
import { detectBlockchainSignals } from './blockchain-layer'
import { detectCreativeTechSignals } from './creative-tech-layer'
import { detectCyberSignals } from './cyber-layer'
import { detectFounderSignals } from './founder-layer'
import { detectGreenTechSignals } from './green-tech-layer'
import { detectNetworkingSignals } from './networking-layer'
import { detectTalksSignals } from './talks-layer'
import { detectWorkshopSignals } from './workshop-layer'

type Tag =
  | 'deep-tech'
  | 'green-tech'
  | 'creative-tech'
  | 'fintech'
  | 'founder'
  | 'meetup'
  | 'workshop'
  | 'conference'
  | 'ai'
  | 'free'
  | 'bristol'
  | 'networking'
  | 'talks'
  | 'cyber'
  | 'hiring'
  | 'awards'
  | 'blockchain'

interface TagRule {
  tag: Tag
  patterns: RegExp[]
}

const TAG_RULES: TagRule[] = [
  {
    tag: 'deep-tech',
    patterns: [
      /\b(quantum|aerospace|robotics|semiconductor|photonics|biotech|medtech|defence|deep.?tech|simulation|digital twin|space age|industrial innovation)\b/i,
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
      /\b(pitch|investor|investors)\b/i,
    ],
  },
  {
    tag: 'conference',
    patterns: [
      /\b(conference|summit|symposium|festival|expo|convention|showcase)\b/i,
    ],
  },
  {
    tag: 'creative-tech',
    patterns: [
      /\b(design|creative|film|media)\b/i,
    ],
  },
  {
    tag: 'networking',
    patterns: [
      /\b(networking|network|mixer|breakfast|roundtable|connect|community|collaboration|meet and greet)\b/i,
    ],
  },
  {
    tag: 'talks',
    patterns: [
      /\b(talk|talks|lecture|panel|panels|speaker|speakers|fireside|keynote|conversation|q&a)\b/i,
    ],
  },
  {
    tag: 'cyber',
    patterns: [
      /\b(cyber|cybersecurity|security|infosec|hacking|hacker|threat|ot security)\b/i,
    ],
  },
  {
    tag: 'hiring',
    patterns: [
      /\b(hiring|recruitment|recruiting|careers|career|employer|employers|jobs|talent|registration)\b/i,
    ],
  },
  {
    tag: 'awards',
    patterns: [
      /\b(award|awards|sparkies)\b/i,
    ],
  },
]

const SOURCE_TAG_ALIASES: Record<string, Tag> = {
  startup: 'founder',
  founder: 'founder',
  founders: 'founder',
  entrepreneur: 'founder',
  entrepreneurs: 'founder',
  venture: 'founder',
  investor: 'founder',
  investors: 'founder',
  accelerator: 'founder',
  incubator: 'founder',
  'demo-day': 'founder',
  'demo_day': 'founder',
  'pitch-night': 'founder',
  'pitch_night': 'founder',
  'scale-up': 'founder',
  'scale_up': 'founder',
  'creative-tech': 'creative-tech',
  creativetech: 'creative-tech',
  design: 'creative-tech',
  ux: 'creative-tech',
  ui: 'creative-tech',
  immersive: 'creative-tech',
  xr: 'creative-tech',
  vr: 'creative-tech',
  ar: 'creative-tech',
  gaming: 'creative-tech',
  animation: 'creative-tech',
  'digital-arts': 'creative-tech',
  'digital_arts': 'creative-tech',
  blockchain: 'blockchain',
  web3: 'blockchain',
  ethereum: 'blockchain',
  solidity: 'blockchain',
  'smart-contracts': 'blockchain',
  'smart_contracts': 'blockchain',
  onchain: 'blockchain',
  'on-chain': 'blockchain',
  dapp: 'blockchain',
  rollup: 'blockchain',
  'layer-2': 'blockchain',
  'layer_2': 'blockchain',
  zk: 'blockchain',
  'green-tech': 'green-tech',
  greentech: 'green-tech',
  cleantech: 'green-tech',
  'clean-tech': 'green-tech',
  sustainability: 'green-tech',
  sustainable: 'green-tech',
  climate: 'green-tech',
  'climate-tech': 'green-tech',
  'climate_tech': 'green-tech',
  'net-zero': 'green-tech',
  'net_zero': 'green-tech',
  renewable: 'green-tech',
  carbon: 'green-tech',
  'circular-economy': 'green-tech',
  'circular_economy': 'green-tech',
  networking: 'networking',
  mixer: 'networking',
  roundtable: 'networking',
  coworking: 'networking',
  'co-working': 'networking',
  breakfast: 'networking',
  meetup: 'meetup',
  workshop: 'workshop',
  tutorial: 'workshop',
  bootcamp: 'workshop',
  training: 'workshop',
  lab: 'workshop',
  talk: 'talks',
  talks: 'talks',
  panel: 'talks',
  keynote: 'talks',
  lecture: 'talks',
  seminar: 'talks',
  webinar: 'talks',
  cyber: 'cyber',
  cybersecurity: 'cyber',
  infosec: 'cyber',
  'information-security': 'cyber',
  'information_security': 'cyber',
  'cloud-security': 'cyber',
  'cloud_security': 'cyber',
  'ot-security': 'cyber',
  'ot_security': 'cyber',
  appsec: 'cyber',
  'machine-learning': 'ai',
  'machine_learning': 'ai',
  'artificial-intelligence': 'ai',
  'artificial_intelligence': 'ai',
  'data-science': 'ai',
  'data_science': 'ai',
  'generative-ai': 'ai',
  'generative_ai': 'ai',
  llm: 'ai',
  mlops: 'ai',
  nlp: 'ai',
}

export function inferTags(title: string, description: string): Tag[] {
  const text = `${title} ${description}`
  const tags = new Set<Tag>()

  // Always include meetup as base tag for community events
  tags.add('meetup')

  if (detectAiSignals(title, description).isAiRelevant) {
    tags.add('ai')
  }

  if (detectFounderSignals(title, description).isFounderRelevant) {
    tags.add('founder')
  }

  if (detectGreenTechSignals(title, description).isGreenTechRelevant) {
    tags.add('green-tech')
  }

  if (detectCreativeTechSignals(title, description).isCreativeTechRelevant) {
    tags.add('creative-tech')
  }

  if (detectBlockchainSignals(title, description).isBlockchainRelevant) {
    tags.add('blockchain')
  }

  if (detectCyberSignals(title, description).isCyberRelevant) {
    tags.add('cyber')
  }

  if (detectNetworkingSignals(title, description).isNetworkingRelevant) {
    tags.add('networking')
  }

  if (detectTalksSignals(title, description).isTalksRelevant) {
    tags.add('talks')
  }

  if (detectWorkshopSignals(title, description).isWorkshopRelevant) {
    tags.add('workshop')
  }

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

export function normaliseSourceTags(input: unknown): Tag[] {
  if (!Array.isArray(input)) return []

  const allowedTags = new Set<Tag>([
    'deep-tech',
    'green-tech',
    'creative-tech',
    'fintech',
    'founder',
    'meetup',
    'workshop',
    'conference',
    'ai',
    'free',
    'bristol',
    'networking',
    'talks',
    'cyber',
    'hiring',
    'awards',
    'blockchain',
  ])

  const tags = new Set<Tag>()
  for (const value of input) {
    if (typeof value !== 'string') continue
    const raw = value.trim().toLowerCase()
    const mapped = (SOURCE_TAG_ALIASES[raw] ?? raw) as Tag
    if (allowedTags.has(mapped)) {
      tags.add(mapped)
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
