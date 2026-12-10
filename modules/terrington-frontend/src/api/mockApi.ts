// MOCK BACKEND. Replace these functions with real calls once the backend exists.
// Contract: see ../types.ts

import { SAMPLE_BOXES, SAMPLE_ROOM_URL } from '../sampleRoom'
import { STYLE_PRESETS } from '../data/styles'
import type { RenderRequest, RenderResult, RoomSpec, StyleChoice } from '../types'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

let counter = 0
export const uid = () => `id-${Date.now().toString(36)}-${counter++}`

export async function analyzeRoom(_sourceUrl: string): Promise<RoomSpec> {
  await sleep(1400)
  return {
    roomType: 'Living room',
    items: [
      { id: uid(), kind: 'furniture', label: '3-seat sofa, centre of room' },
      { id: uid(), kind: 'furniture', label: 'Coffee table in front of sofa' },
      { id: uid(), kind: 'furniture', label: 'Round rug under sofa and table' },
      { id: uid(), kind: 'furniture', label: 'Potted plant, left of sofa' },
      { id: uid(), kind: 'fixture', label: 'Floor lamp, right of sofa' },
      { id: uid(), kind: 'fixture', label: 'Framed art above sofa' },
      { id: uid(), kind: 'window', label: 'Window on left wall' },
      { id: uid(), kind: 'door', label: 'Door on right wall' },
    ],
    materials: ['Painted walls', 'Wood-effect floor', 'Fabric sofa'],
    lighting: 'Natural daylight from left window',
  }
}

export function buildPrompt(spec: RoomSpec, style: StyleChoice, instruction?: string): string {
  const preset = STYLE_PRESETS.find((p) => p.id === style.presetId)
  const items = spec.items.map((i) => `- ${i.label}`).join('\n')
  return [
    `Photorealistic interior render of a ${spec.roomType.toLowerCase()}.`,
    `Style: ${preset?.name ?? 'Custom'}${style.notes ? `. ${style.notes}` : ''}.`,
    `Keep the layout, proportions, windows and doors exactly as in the source image.`,
    `Items that must be present:`,
    items,
    `Materials: ${spec.materials.join(', ') || 'unspecified'}.`,
    `Lighting: ${spec.lighting || 'unspecified'}.`,
    instruction ? `Requested change: ${instruction}. Change only this.` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

export async function renderRoom(
  req: RenderRequest,
  onProgress: (message: string) => void,
): Promise<RenderResult> {
  const prompt = buildPrompt(req.spec, req.style, req.instruction)
  const preset = STYLE_PRESETS.find((p) => p.id === req.style.presetId)
  const isSample = req.sourceUrl === SAMPLE_ROOM_URL

  onProgress('Building render prompt from room spec')
  await sleep(700)
  onProgress('Generating render (attempt 1)')
  await sleep(1800)
  onProgress('Checking fidelity against the original')
  await sleep(1000)
  onProgress('Fidelity 78% is below the 85% threshold. Retrying')
  await sleep(900)
  onProgress('Generating render (attempt 2)')
  await sleep(1800)
  onProgress('Checking fidelity again')
  await sleep(900)

  const filter = `${preset?.previewFilter ?? ''}${req.instruction ? ' saturate(1.12)' : ''}`.trim()

  return {
    id: uid(),
    imageUrl: req.sourceUrl,
    previewFilter: filter || undefined,
    prompt,
    instruction: req.instruction,
    fidelity: {
      score: 0.88,
      threshold: 0.85,
      attempts: 2,
      differences: [
        {
          id: uid(),
          severity: 'minor',
          description: 'Window on the left wall looks slightly narrower than in the original',
          box: isSample ? SAMPLE_BOXES.window : undefined,
        },
        {
          id: uid(),
          severity: 'minor',
          description: 'Plant pot colour differs from the original',
          box: isSample ? SAMPLE_BOXES.plant : undefined,
        },
      ],
    },
  }
}
