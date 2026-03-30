import { describe, it, expect } from 'vitest'
import { inferTags, inferIsFree } from '../tag-inferrer'

// Extended tests for thorough coverage of all patterns

describe('inferTags — AI patterns', () => {
  it('matches "ai" in title', () => {
    expect(inferTags('Bristol AI Community', '')).toContain('ai')
  })

  it('matches "artificial intelligence"', () => {
    expect(inferTags('Artificial Intelligence in Healthcare', '')).toContain('ai')
  })

  it('matches "machine learning"', () => {
    expect(inferTags('Machine Learning Bristol', '')).toContain('ai')
  })

  it('matches "llm" abbreviation', () => {
    expect(inferTags('LLM Fine-tuning Workshop', '')).toContain('ai')
  })

  it('matches "gpt" in description', () => {
    expect(inferTags('Tech Evening', 'Exploring GPT and its applications')).toContain('ai')
  })

  it('matches "deep learning"', () => {
    expect(inferTags('Deep Learning Symposium Bristol', '')).toContain('ai')
  })

  it('matches "neural network"', () => {
    expect(inferTags('Neural Network Architecture', '')).toContain('ai')
  })

  it('matches "nlp"', () => {
    expect(inferTags('NLP for Beginners', '')).toContain('ai')
  })

  it('matches "data science"', () => {
    expect(inferTags('Data Science Meetup Bristol', '')).toContain('ai')
  })

  it('matches "generative ai"', () => {
    expect(inferTags('Generative AI Showcase', '')).toContain('ai')
  })

  it('is case-insensitive', () => {
    expect(inferTags('MACHINE LEARNING MEETUP', '')).toContain('ai')
  })
})

describe('inferTags — deep-tech patterns', () => {
  it('matches "quantum"', () => {
    expect(inferTags('Quantum Computing Bristol', '')).toContain('deep-tech')
  })

  it('matches "robotics"', () => {
    expect(inferTags('Robotics Night at Watershed', '')).toContain('deep-tech')
  })

  it('matches "biotech"', () => {
    expect(inferTags('Bristol Biotech Summit', '')).toContain('deep-tech')
  })

  it('matches "medtech"', () => {
    expect(inferTags('MedTech Innovation Day', '')).toContain('deep-tech')
  })

  it('matches "deep tech" with space', () => {
    expect(inferTags('Deep Tech Founders', '')).toContain('deep-tech')
  })

  it('matches "digital twin"', () => {
    expect(inferTags('Digital Twin Workshop', '')).toContain('deep-tech')
  })

  it('matches "simulation"', () => {
    expect(inferTags('Aerospace Simulation Conference', '')).toContain('deep-tech')
  })
})

describe('inferTags — green-tech patterns', () => {
  it('matches "sustainability"', () => {
    expect(inferTags('Sustainability in Tech', '')).toContain('green-tech')
  })

  it('matches "net zero"', () => {
    expect(inferTags('Net Zero Tech Forum Bristol', '')).toContain('green-tech')
  })

  it('matches "cleantech"', () => {
    expect(inferTags('CleanTech Investor Day', '')).toContain('green-tech')
  })

  it('matches "climate"', () => {
    expect(inferTags('Climate Tech Bristol', '')).toContain('green-tech')
  })

  it('matches "renewable"', () => {
    expect(inferTags('Renewable Energy Innovation', '')).toContain('green-tech')
  })

  it('matches "carbon"', () => {
    expect(inferTags('Carbon Removal Startups', '')).toContain('green-tech')
  })

  it('matches "energy transition"', () => {
    expect(inferTags('Energy Transition Summit', '')).toContain('green-tech')
  })
})

describe('inferTags — fintech patterns', () => {
  it('matches "fintech"', () => {
    expect(inferTags('Bristol Fintech Meetup', '')).toContain('fintech')
  })

  it('matches "payments"', () => {
    expect(inferTags('Future of Payments', '')).toContain('fintech')
  })

  it('matches "crypto"', () => {
    expect(inferTags('Crypto & Web3 Bristol', '')).toContain('fintech')
  })

  it('matches "blockchain"', () => {
    expect(inferTags('Blockchain for Supply Chain', '')).toContain('fintech')
  })

  it('matches "investment"', () => {
    expect(inferTags('Investment Readiness Workshop', '')).toContain('fintech')
  })

  it('matches "defi"', () => {
    expect(inferTags('DeFi Deep Dive', '')).toContain('fintech')
  })
})

describe('inferTags — founder patterns', () => {
  it('matches "founder"', () => {
    expect(inferTags('Founder Roundtable Bristol', '')).toContain('founder')
  })

  it('matches "startup"', () => {
    expect(inferTags('Bristol Startup Weekly', '')).toContain('founder')
  })

  it('matches "pitch"', () => {
    expect(inferTags('Pitch Night at Engine Shed', '')).toContain('founder')
  })

  it('matches "accelerator"', () => {
    expect(inferTags('Accelerator Demo Day', '')).toContain('founder')
  })

  it('matches "incubator"', () => {
    expect(inferTags('SETsquared Incubator Open Day', '')).toContain('founder')
  })

  it('matches "scale-up"', () => {
    expect(inferTags('Scale-Up Series Bristol', '')).toContain('founder')
  })

  it('matches "venture"', () => {
    expect(inferTags('Venture Capital Panel', '')).toContain('founder')
  })

  it('matches "entrepreneur"', () => {
    expect(inferTags('Entrepreneur Networking Night', '')).toContain('founder')
  })
})

describe('inferTags — workshop patterns', () => {
  it('matches "workshop"', () => {
    expect(inferTags('React Workshop for Beginners', '')).toContain('workshop')
  })

  it('matches "bootcamp"', () => {
    expect(inferTags('Python Bootcamp Bristol', '')).toContain('workshop')
  })

  it('matches "hands-on"', () => {
    expect(inferTags('Hands-on Kubernetes Lab', '')).toContain('workshop')
  })

  it('matches "tutorial"', () => {
    expect(inferTags('Git Tutorial Evening', '')).toContain('workshop')
  })

  it('matches "training"', () => {
    expect(inferTags('Leadership Training for CTOs', '')).toContain('workshop')
  })

  it('matches "course"', () => {
    expect(inferTags('Figma Course for Developers', '')).toContain('workshop')
  })
})

describe('inferTags — conference patterns', () => {
  it('matches "conference"', () => {
    expect(inferTags('Bristol Tech Conference 2026', '')).toContain('conference')
  })

  it('matches "summit"', () => {
    expect(inferTags('Web3 Summit UK', '')).toContain('conference')
  })

  it('matches "expo"', () => {
    expect(inferTags('HealthTech Expo Bristol', '')).toContain('conference')
  })

  it('matches "symposium"', () => {
    expect(inferTags('Annual Robotics Symposium', '')).toContain('conference')
  })

  it('matches "festival"', () => {
    expect(inferTags('Bristol Tech Festival', '')).toContain('conference')
  })
})

describe('inferTags — creative-tech patterns', () => {
  it('matches "design"', () => {
    expect(inferTags('Design Systems in Practice', '')).toContain('creative-tech')
  })

  it('matches "ux"', () => {
    expect(inferTags('UX Research Methods', '')).toContain('creative-tech')
  })

  it('matches "gaming"', () => {
    expect(inferTags('Gaming Meetup Bristol', '')).toContain('creative-tech')
  })

  it('matches "vr"', () => {
    expect(inferTags('VR & Immersive Media Night', '')).toContain('creative-tech')
  })

  it('matches "ar"', () => {
    expect(inferTags('AR Product Showcase', '')).toContain('creative-tech')
  })

  it('matches "animation"', () => {
    expect(inferTags('3D Animation Workshop', '')).toContain('creative-tech')
  })
})

describe('inferTags — networking/talks/cyber/hiring/awards patterns', () => {
  it('matches networking terms', () => {
    expect(inferTags('Community Tech Mixer', '')).toContain('networking')
    expect(inferTags('Founder Breakfast', '')).toContain('networking')
  })

  it('matches talks terms', () => {
    expect(inferTags('Future of AI Panel', '')).toContain('talks')
    expect(inferTags('Technical Lecture Series', '')).toContain('talks')
  })

  it('matches cyber terms', () => {
    expect(inferTags('Cyber Security Meetup', '')).toContain('cyber')
    expect(inferTags('Infosec Roundtable', '')).toContain('cyber')
  })

  it('matches hiring terms', () => {
    expect(inferTags('Careers in Engineering', '')).toContain('hiring')
    expect(inferTags('Employer Ticket', '')).toContain('hiring')
  })

  it('matches awards terms', () => {
    expect(inferTags('Awards Night 2026', '')).toContain('awards')
    expect(inferTags('The SPARKies', '')).toContain('awards')
  })
})

describe('inferTags — always includes meetup', () => {
  it('always returns meetup tag', () => {
    expect(inferTags('Some Random Event', '')).toContain('meetup')
  })

  it('returns meetup even for empty strings', () => {
    expect(inferTags('', '')).toContain('meetup')
  })
})

describe('inferTags — multiple tags', () => {
  it('can infer both ai and founder', () => {
    const tags = inferTags('AI Startup Pitch Night', '')
    expect(tags).toContain('ai')
    expect(tags).toContain('founder')
  })

  it('can infer both workshop and ai', () => {
    const tags = inferTags('Machine Learning Workshop', '')
    expect(tags).toContain('ai')
    expect(tags).toContain('workshop')
  })

  it('infers from description when title has no signals', () => {
    const tags = inferTags('Evening Event', 'Join us for a deep learning talk')
    expect(tags).toContain('ai')
  })
})

describe('inferIsFree', () => {
  it('returns true from boolean is_free field', () => {
    expect(inferIsFree({ is_free: true })).toBe(true)
  })

  it('returns false from boolean is_free field', () => {
    expect(inferIsFree({ is_free: false })).toBe(false)
  })

  it('returns true when title contains "free"', () => {
    expect(inferIsFree({ title: 'Free Bristol AI Meetup' })).toBe(true)
  })

  it('does not match "free" as substring of another word', () => {
    // "freedom" should not match
    expect(inferIsFree({ title: 'Freedom to Build: A Startup Story' })).toBeNull()
  })

  it('returns true when description mentions "free"', () => {
    expect(inferIsFree({ description: 'This is a free event, no tickets needed' })).toBe(true)
  })

  it('returns null when no price signal', () => {
    expect(inferIsFree({ title: 'Bristol Tech Meetup', description: 'Join us!' })).toBeNull()
  })

  it('returns null for empty snapshot', () => {
    expect(inferIsFree({})).toBeNull()
  })

  it('case-insensitively matches "Free" with capital F', () => {
    expect(inferIsFree({ title: 'Free Workshop: React Basics' })).toBe(true)
  })
})
