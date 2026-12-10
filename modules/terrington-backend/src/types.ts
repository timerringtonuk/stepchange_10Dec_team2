// Copy of the shared contract in modules/terrington-frontend/src/types.ts. Keep the two in sync.

export type RoomItemKind = 'furniture' | 'window' | 'door' | 'fixture'

export interface RoomItem {
  id: string
  kind: RoomItemKind
  label: string
}

export interface RoomSpec {
  roomType: string
  items: RoomItem[]
  materials: string[]
  lighting: string
}

export interface StyleChoice {
  presetId: string
  notes: string
}

// Box in percent of the image (0-100)
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface FidelityDifference {
  id: string
  severity: 'minor' | 'major'
  description: string
  box?: Box
}

export interface FidelityReport {
  score: number
  threshold: number
  attempts: number
  differences: FidelityDifference[]
}

export interface RenderResult {
  id: string
  imageUrl: string
  previewFilter?: string
  isMockRender?: boolean
  prompt: string
  instruction?: string
  fidelity: FidelityReport
}

export interface RenderApiRequest {
  image: string
  spec: RoomSpec
  style: StyleChoice
  instruction?: string
}
