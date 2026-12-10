export type Wall = 'north' | 'east' | 'south' | 'west'
export type Confidence = 'manual' | 'estimated' | 'verified'

// offset = metres from the wall's start (west end for north/south walls, north end for east/west walls)
export interface Opening {
  id: string
  kind: 'door' | 'window'
  wall: Wall
  offset: number
  width: number
  // Detected in the user's photo; wall and position are guesses until the user checks them.
  fromPhoto?: boolean
}

export interface Room {
  width: number
  length: number
  height: number
  openings: Opening[]
  confidence: Confidence
  // How many photos the estimate came from (only set when confidence is 'estimated').
  estimatedFrom?: number
}

export type Category =
  | 'sofa'
  | 'armchair'
  | 'coffee-table'
  | 'rug'
  | 'tv-unit'
  | 'shelf'
  | 'lamp'

export type Disposition = 'keep' | 'replace' | 'remove'

export interface ExistingItem {
  id: string
  name: string
  category: Category
  w: number | null
  d: number | null
  disposition: Disposition
  // Found in the user's photo.
  fromPhoto?: boolean
  // Size is a typical value for this kind of item, not a measurement.
  assumedDims?: boolean
}

export interface PhotoSummary {
  thumb: string
  overlay: string
  roomType: string
  sizeBasis: string
  found: string[]
  noticed: string[]
  colours: { colour: string; share: number }[]
  analysedAt: string
}

// The user's profile: answers to the five questions (who, budget, vibe, room, room details).
export interface Brief {
  who: string[]
  budget: number
  styles: string[] // in order of preference; styles[0] is the main style
  style: string // always styles[0], kept for the concept generator
  colours: string[]
  roomType: string
  uses: string[]
  priorities: string[]
}

export interface Product {
  id: string
  category: Category
  title: string
  retailer: string
  price: number
  w: number | null
  d: number | null
  styles: string[]
  colour: string
  checkedAt: string
  url: string
  sample: boolean
  assumedDims?: boolean
}

// x, y = centre of the footprint in metres from the room's north-west corner
export interface Placement {
  id: string
  productId: string
  x: number
  y: number
  rot: 0 | 90
}

export interface Concept {
  id: string
  name: string
  palette: string[]
  rationale: string
  placements: Placement[]
}

export interface Project {
  room: Room
  existing: ExistingItem[]
  brief: Brief
  concepts: Concept[]
  activeConceptId: string | null
  excluded: string[]
  photo?: PhotoSummary
}

export type FitStatus = 'fits' | 'likely-fits' | 'check' | 'conflict'

export interface FitIssue {
  placementId: string
  level: 'conflict' | 'warning' | 'info'
  message: string
}
