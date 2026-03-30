import type { RawEvent } from '@/src/types'
import { EventbriteScraperAdapter } from './eventbrite-scraper'
import { detectAiSignals } from '@/src/services/normalization/ai-layer'
import { detectBlockchainSignals } from '@/src/services/normalization/blockchain-layer'
import { detectCreativeTechSignals } from '@/src/services/normalization/creative-tech-layer'
import { detectCyberSignals } from '@/src/services/normalization/cyber-layer'
import { detectFounderSignals } from '@/src/services/normalization/founder-layer'
import { detectGreenTechSignals } from '@/src/services/normalization/green-tech-layer'
import { detectNetworkingSignals } from '@/src/services/normalization/networking-layer'
import { detectTalksSignals } from '@/src/services/normalization/talks-layer'
import { detectWorkshopSignals } from '@/src/services/normalization/workshop-layer'

const AI_EVENTBRITE_URL =
  'https://www.eventbrite.co.uk/d/united-kingdom--bristol/ai--events/'
const FOUNDER_EVENTBRITE_URL =
  'https://www.eventbrite.co.uk/d/united-kingdom--bristol/startup--events/'
const CYBER_EVENTBRITE_URL =
  'https://www.eventbrite.co.uk/d/united-kingdom--bristol/cyber-security--events/'
const NETWORKING_EVENTBRITE_URL =
  'https://www.eventbrite.co.uk/d/united-kingdom--bristol/networking--events/'
const TALKS_EVENTBRITE_URL =
  'https://www.eventbrite.co.uk/d/united-kingdom--bristol/talks--events/'
const WORKSHOP_EVENTBRITE_URL =
  'https://www.eventbrite.co.uk/d/united-kingdom--bristol/workshop--events/'
const GREEN_TECH_EVENTBRITE_URL =
  'https://www.eventbrite.co.uk/d/united-kingdom--bristol/sustainability--events/'
const CREATIVE_TECH_EVENTBRITE_URL =
  'https://www.eventbrite.co.uk/d/united-kingdom--bristol/design--events/'
const BLOCKCHAIN_EVENTBRITE_URL =
  'https://www.eventbrite.co.uk/d/united-kingdom--bristol/web3--events/'

type LayerMatcher = (title: string, description: string, tags: string[]) => boolean

function isTechEcosystemRelevant(title: string, description: string, tags: string[]): boolean {
  const textHaystack = `${title} ${description}`.toLowerCase()
  const tagHaystack = tags.join(' ').toLowerCase()
  const combinedHaystack = `${textHaystack} ${tagHaystack}`.trim()

  const positiveSignals = [
    /\btech\b/,
    /\bdigital\b/,
    /\bsoftware\b/,
    /\bdeveloper\b/,
    /\bengineering\b/,
    /\bengineer\b/,
    /\bproduct\b/,
    /\bdata\b/,
    /\bai\b/,
    /artificial intelligence/,
    /machine learning/,
    /\bcyber\b/,
    /security/,
    /\bstartup\b/,
    /\bfounder\b/,
    /\binnovation\b/,
    /\bsaas\b/,
    /\bcloud\b/,
    /\bux\b/,
    /\bui\b/,
    /service design/,
    /\bdesign systems?\b/,
    /\bcreative tech\b/,
    /\bimmersive\b/,
    /\bxr\b/,
    /\bvr\b/,
    /\bar\b/,
    /\bnet[- ]?zero\b/,
    /\bclimate tech\b/,
    /\bgreen[- ]?tech\b/,
    /\bclean[- ]?tech\b/,
    /\bweb3\b/,
    /\bblockchain\b/,
    /\bethereum\b/,
    /\bsolidity\b/,
    /\bsmart contracts?\b/,
    /\bfintech\b/,
    /\bquantum\b/,
    /\brobotics\b/,
  ]

  const negativeSignals = [
    /\bcrafts?\b/,
    /\bpottery\b/,
    /\bclay\b/,
    /\brug\b/,
    /\bpuppetry\b/,
    /\bfencing\b/,
    /\bfloristry\b/,
    /\bsewing\b/,
    /\bknitting\b/,
    /\bpainting\b/,
    /\bjewellery\b/,
    /\bceramics?\b/,
    /\bcrochet\b/,
    /\bwellness\b/,
    /\byoga\b/,
    /\bdance\b/,
    /\bmusic\b/,
  ]

  if (negativeSignals.some((pattern) => pattern.test(combinedHaystack))) {
    return false
  }

  const hasPositiveTextSignal = positiveSignals.some((pattern) => pattern.test(textHaystack))
  const tagSignalCount = positiveSignals.filter((pattern) => pattern.test(tagHaystack)).length

  return hasPositiveTextSignal || tagSignalCount >= 2
}

function filterByLayer(events: RawEvent[], matcher: LayerMatcher): RawEvent[] {
  return events.filter((event) => {
    const snapshot = event.parsed_snapshot_json ?? {}
    const title = typeof snapshot['title'] === 'string' ? snapshot['title'] : ''
    const description = typeof snapshot['description'] === 'string' ? snapshot['description'] : ''
    const rawTags = Array.isArray(event.raw_payload_json?.['tags'])
      ? event.raw_payload_json['tags']
      : []
    const tags = rawTags.flatMap((value) => {
      if (typeof value === 'string') return [value]
      if (value && typeof value === 'object') {
        const displayName = typeof value['display_name'] === 'string' ? value['display_name'] : null
        const tag = typeof value['tag'] === 'string' ? value['tag'] : null
        return [displayName, tag].filter((entry): entry is string => !!entry)
      }
      return []
    })

    return matcher(title, description, tags)
  })
}

class LayeredEventbriteAdapter extends EventbriteScraperAdapter {
  private readonly matcher: LayerMatcher

  constructor(
    sourceId: string,
    options: {
      sourceName: string
      baseUrl: string
      defaultTags: string[]
      matcher: LayerMatcher
      maxPages?: number
    }
  ) {
    super(sourceId, {
      baseUrl: options.baseUrl,
      sourceName: options.sourceName,
      externalIdPrefix: 'eventbrite',
      defaultTags: options.defaultTags,
      maxPages: options.maxPages ?? 1,
    })

    this.matcher = options.matcher
  }

  override async fetchEvents(): Promise<RawEvent[]> {
    const events = await super.fetchEvents()
    return filterByLayer(events, this.matcher)
  }
}

export class BristolAiEventbriteAdapter extends LayeredEventbriteAdapter {
  constructor(sourceId: string) {
    super(sourceId, {
      sourceName: 'Bristol AI Discovery (Eventbrite)',
      baseUrl: AI_EVENTBRITE_URL,
      defaultTags: ['meetup', 'ai'],
      matcher: (title, description, tags) =>
        detectAiSignals(title, description, tags).isAiRelevant,
    })
  }
}

export class BristolFounderEventbriteAdapter extends LayeredEventbriteAdapter {
  constructor(sourceId: string) {
    super(sourceId, {
      sourceName: 'Bristol Founder Discovery (Eventbrite)',
      baseUrl: FOUNDER_EVENTBRITE_URL,
      defaultTags: ['meetup', 'founder', 'networking'],
      matcher: (title, description, tags) =>
        detectFounderSignals(title, description, tags).isFounderRelevant,
    })
  }
}

export class BristolCyberEventbriteAdapter extends LayeredEventbriteAdapter {
  constructor(sourceId: string) {
    super(sourceId, {
      sourceName: 'Bristol Cyber Discovery (Eventbrite)',
      baseUrl: CYBER_EVENTBRITE_URL,
      defaultTags: ['meetup', 'cyber'],
      matcher: (title, description, tags) =>
        detectCyberSignals(title, description, tags).isCyberRelevant,
    })
  }
}

export class BristolNetworkingEventbriteAdapter extends LayeredEventbriteAdapter {
  constructor(sourceId: string) {
    super(sourceId, {
      sourceName: 'Bristol Networking Discovery (Eventbrite)',
      baseUrl: NETWORKING_EVENTBRITE_URL,
      defaultTags: ['meetup', 'networking'],
      matcher: (title, description, tags) =>
        detectNetworkingSignals(title, description, tags).isNetworkingRelevant &&
        isTechEcosystemRelevant(title, description, tags),
    })
  }
}

export class BristolTalksEventbriteAdapter extends LayeredEventbriteAdapter {
  constructor(sourceId: string) {
    super(sourceId, {
      sourceName: 'Bristol Talks Discovery (Eventbrite)',
      baseUrl: TALKS_EVENTBRITE_URL,
      defaultTags: ['meetup', 'talks'],
      matcher: (title, description, tags) =>
        detectTalksSignals(title, description, tags).isTalksRelevant &&
        isTechEcosystemRelevant(title, description, tags),
    })
  }
}

export class BristolWorkshopEventbriteAdapter extends LayeredEventbriteAdapter {
  constructor(sourceId: string) {
    super(sourceId, {
      sourceName: 'Bristol Workshop Discovery (Eventbrite)',
      baseUrl: WORKSHOP_EVENTBRITE_URL,
      defaultTags: ['meetup', 'workshop'],
      matcher: (title, description, tags) =>
        detectWorkshopSignals(title, description, tags).isWorkshopRelevant &&
        isTechEcosystemRelevant(title, description, tags),
    })
  }
}

export class BristolGreenTechEventbriteAdapter extends LayeredEventbriteAdapter {
  constructor(sourceId: string) {
    super(sourceId, {
      sourceName: 'Bristol Green Tech Discovery (Eventbrite)',
      baseUrl: GREEN_TECH_EVENTBRITE_URL,
      defaultTags: ['meetup', 'green-tech'],
      matcher: (title, description, tags) =>
        detectGreenTechSignals(title, description, tags).isGreenTechRelevant &&
        isTechEcosystemRelevant(title, description, tags),
    })
  }
}

export class BristolCreativeTechEventbriteAdapter extends LayeredEventbriteAdapter {
  constructor(sourceId: string) {
    super(sourceId, {
      sourceName: 'Bristol Creative Tech Discovery (Eventbrite)',
      baseUrl: CREATIVE_TECH_EVENTBRITE_URL,
      defaultTags: ['meetup', 'creative-tech'],
      matcher: (title, description, tags) =>
        detectCreativeTechSignals(title, description, tags).isCreativeTechRelevant,
    })
  }
}

export class BristolBlockchainEventbriteAdapter extends LayeredEventbriteAdapter {
  constructor(sourceId: string) {
    super(sourceId, {
      sourceName: 'Bristol Blockchain Discovery (Eventbrite)',
      baseUrl: BLOCKCHAIN_EVENTBRITE_URL,
      defaultTags: ['meetup', 'blockchain'],
      matcher: (title, description, tags) =>
        detectBlockchainSignals(title, description, tags).isBlockchainRelevant,
    })
  }
}
