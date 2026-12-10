import type { Project } from './types'

export const STORAGE_KEY = 'roomwise-project-v1'

export function defaultProject(): Project {
  return {
    room: {
      width: 4.2,
      length: 3.6,
      height: 2.4,
      confidence: 'manual',
      openings: [
        { id: 'o1', kind: 'door', wall: 'south', offset: 0.4, width: 0.8 },
        { id: 'o2', kind: 'window', wall: 'north', offset: 1.2, width: 1.5 },
      ],
    },
    existing: [
      { id: 'e1', name: 'Old sofa', category: 'sofa', w: 1.8, d: 0.85, disposition: 'replace' },
      { id: 'e2', name: 'TV unit', category: 'tv-unit', w: 1.2, d: 0.4, disposition: 'keep' },
      { id: 'e3', name: 'Bookcase', category: 'shelf', w: null, d: null, disposition: 'keep' },
    ],
    brief: { style: 'scandi', colours: ['green', 'cream'], budget: 1000, priorities: ['Storage'] },
    concepts: [],
    activeConceptId: null,
    excluded: [],
  }
}

export function loadProject(): Project {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return { ...defaultProject(), ...JSON.parse(raw) }
  } catch {
    // fall through to defaults
  }
  return defaultProject()
}
