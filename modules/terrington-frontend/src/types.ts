// Shared contract between frontend, room understanding, prompt engine, render engine and fidelity checker.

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

export interface StylePreset {
  id: string
  name: string
  description: string
  swatches: string[]
  previewFilter: string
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

export interface RenderRequest {
  sourceUrl: string
  spec: RoomSpec
  style: StyleChoice
  instruction?: string
  // Mock only: earlier edits, so each edit builds on the last.
  previousInstructions?: string[]
}

export interface RenderResult {
  id: string
  imageUrl: string
  // Mock only: the real render engine returns a finished image and no filter.
  previewFilter?: string
  // True when the backend's render engine is still the stub (image is the unmodified source).
  isMockRender?: boolean
  prompt: string
  instruction?: string
  // Plain-language explanation of what an edit did (or why it did nothing).
  note?: string
  fidelity: FidelityReport
}
