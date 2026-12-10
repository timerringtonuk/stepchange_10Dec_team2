// MOCK BACKEND. Replace these functions with real calls once the backend exists.
// Contract: see ../types.ts

import { SAMPLE_BOXES, SAMPLE_ROOM_URL, sampleRoomUrl } from '../sampleRoom'
import { STYLE_PRESETS } from '../data/styles'
import type { RenderRequest, RenderResult, RoomSpec, StyleChoice } from '../types'
import { planEdits } from './instructions'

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
    instruction ? `Requested changes: ${instruction}. Change only this.` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

const UNSUPPORTED_HINT =
  "this prototype can only simulate colour changes for the sofa, rug, walls, floor, plant, lamp, door or table (for example \"make the sofa blue\"), and lighting changes like \"warmer\", \"brighter\" or \"darker\"."

export async function renderRoom(
  req: RenderRequest,
  onProgress: (message: string) => void,
): Promise<RenderResult> {
  const instructions = [...(req.previousInstructions ?? []), ...(req.instruction ? [req.instruction] : [])]
  const prompt = buildPrompt(req.spec, req.style, instructions.join('; ') || undefined)
  const preset = STYLE_PRESETS.find((p) => p.id === req.style.presetId)
  const isSample = req.sourceUrl === SAMPLE_ROOM_URL
  const isEdit = Boolean(req.instruction)
  const plan = planEdits(instructions)

  onProgress(isEdit ? 'Applying your change to the room spec' : 'Building render prompt from room spec')
  await sleep(700)
  onProgress('Generating render (attempt 1)')
  await sleep(isEdit ? 1200 : 1800)
  onProgress('Checking fidelity against the original')
  await sleep(isEdit ? 700 : 1000)
  if (!isEdit) {
    onProgress('Fidelity 78% is below the 85% threshold. Retrying')
    await sleep(900)
    onProgress('Generating render (attempt 2)')
    await sleep(1800)
    onProgress('Checking fidelity again')
    await sleep(900)
  }

  // Item colour edits can only be simulated on the sample room, where we can redraw it.
  const canRecolour = isSample && Object.keys(plan.colors).length > 0
  const filter = [preset?.previewFilter, ...plan.filters].filter(Boolean).join(' ')

  let note: string | undefined
  if (isEdit) {
    const last = planEdits([req.instruction!])
    const unrecognised = last.ignored.length > 0
    const colourOnPhoto = !isSample && Object.keys(last.colors).length > 0
    if (unrecognised) {
      note = `Nothing changed: ${UNSUPPORTED_HINT}`
    } else if (colourOnPhoto) {
      note = `Colour changes to individual items only work on the sample room in this prototype, so your photo is unchanged. Lighting changes (warmer, brighter, darker) still apply. A real render engine would handle both.`
    } else {
      note = `Applied: ${last.applied.join(', ')}.`
    }
  }

  return {
    id: uid(),
    imageUrl: canRecolour ? sampleRoomUrl(plan.colors) : req.sourceUrl,
    previewFilter: filter || undefined,
    prompt,
    instruction: req.instruction,
    note,
    fidelity: {
      score: isEdit ? 0.9 : 0.88,
      threshold: 0.85,
      attempts: isEdit ? 1 : 2,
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
