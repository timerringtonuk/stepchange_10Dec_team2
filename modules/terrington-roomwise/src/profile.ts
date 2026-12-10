// Options for the questionnaire and the (deliberately simple, visible) rules that turn answers into priorities.

import { CATALOGUE } from './catalogue'
import type { Brief, Category } from './types'

export const WHO_OPTIONS = [
  'Student',
  'Young professional',
  'Couple',
  'Family with children',
  'Sharing with housemates',
  'Retired or downsizing',
  'Renting (no permanent changes)',
  'Have pets',
]

export const USE_OPTIONS = ['Relaxing', 'TV and movies', 'Entertaining', 'Working from home', "Children's play"]
export const PRIORITY_OPTIONS = ['Storage', 'Seating', 'Space-saving', 'Cosy']
export const MAX_STYLES = 3

// Only the living room has furniture in the prototype catalogue.
export const ROOM_TYPES: { name: string; available: boolean }[] = [
  { name: 'Living room', available: true },
  { name: 'Bedroom', available: false },
  { name: 'Bathroom', available: false },
  { name: 'Kitchen', available: false },
  { name: 'Dining room', available: false },
  { name: 'Home office', available: false },
]

export const BUDGET = { min: 250, max: 2500, step: 50 }

const WHO_RULES: Record<string, string> = {
  Student: 'Space-saving',
  'Family with children': 'Storage',
  'Sharing with housemates': 'Seating',
}
const USE_RULES: Record<string, string> = {
  'Working from home': 'Storage',
  Entertaining: 'Seating',
}

// Priorities implied by the answers, each with the reason shown to the user.
export function derivedPriorities(brief: Pick<Brief, 'who' | 'uses'>): { priority: string; because: string }[] {
  const out: { priority: string; because: string }[] = []
  for (const w of brief.who) if (WHO_RULES[w]) out.push({ priority: WHO_RULES[w], because: w })
  for (const u of brief.uses) if (USE_RULES[u]) out.push({ priority: USE_RULES[u], because: u })
  return out
}

export function effectivePriorities(brief: Brief): string[] {
  return [...new Set([...brief.priorities, ...derivedPriorities(brief).map((d) => d.priority)])]
}

const CORE: Category[] = ['sofa', 'coffee-table', 'rug', 'tv-unit', 'lamp']

// Lowest total for one of each core item, using only products that have dimensions.
export function startingPrice(): number {
  return CORE.reduce((sum, cat) => {
    const prices = CATALOGUE.filter((p) => p.category === cat && p.w !== null && p.d !== null).map((p) => p.price)
    return sum + (prices.length ? Math.min(...prices) : 0)
  }, 0)
}
