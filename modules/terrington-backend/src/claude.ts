import { randomUUID } from 'node:crypto'
import Anthropic from '@anthropic-ai/sdk'
import { HttpError } from './errors'
import type { FidelityDifference, RoomSpec } from './types'

export const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-opus-4-8'
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

type MediaType = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif'

let client: Anthropic | undefined
function getClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new HttpError(503, 'ANTHROPIC_API_KEY is not set on the backend.')
  }
  return (client ??= new Anthropic())
}

export function claudeConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY)
}

function imageBlock(dataUrl: string): Anthropic.ImageBlockParam {
  const match = /^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/s.exec(dataUrl)
  if (!match) {
    throw new HttpError(400, 'Images must be base64 data URLs (PNG, JPEG, WebP or GIF).')
  }
  if (Math.floor((match[2].length * 3) / 4) > MAX_IMAGE_BYTES) {
    throw new HttpError(413, 'Image is over 5 MB.')
  }
  return {
    type: 'image',
    source: { type: 'base64', media_type: match[1] as MediaType, data: match[2] },
  }
}

async function askJson<T>(
  content: Anthropic.ContentBlockParam[],
  schema: Record<string, unknown>,
): Promise<T> {
  const response = await getClient().messages.create({
    model: MODEL,
    max_tokens: 8000,
    output_config: { format: { type: 'json_schema', schema } },
    messages: [{ role: 'user', content }],
  })

  if (response.stop_reason === 'refusal') {
    throw new HttpError(422, 'Claude declined to process this image.')
  }
  if (response.stop_reason === 'max_tokens') {
    throw new HttpError(502, "Claude's response was cut off. Try a simpler image.")
  }
  const text = response.content.find((b): b is Anthropic.TextBlock => b.type === 'text')
  if (!text) throw new HttpError(502, 'Claude returned no text.')
  return JSON.parse(text.text) as T
}

const ROOM_SPEC_SCHEMA = {
  type: 'object',
  properties: {
    roomType: { type: 'string' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          kind: { type: 'string', enum: ['furniture', 'window', 'door', 'fixture'] },
          label: { type: 'string' },
        },
        required: ['kind', 'label'],
        additionalProperties: false,
      },
    },
    materials: { type: 'array', items: { type: 'string' } },
    lighting: { type: 'string' },
  },
  required: ['roomType', 'items', 'materials', 'lighting'],
  additionalProperties: false,
}

export async function analyzeRoom(image: string): Promise<RoomSpec> {
  const result = await askJson<Omit<RoomSpec, 'items'> & { items: { kind: RoomSpec['items'][number]['kind']; label: string }[] }>(
    [
      imageBlock(image),
      {
        type: 'text',
        text: [
          'This image is a room: a photo, or a screenshot from a room-planning app.',
          'Describe it as structured data so a renderer can reproduce the layout faithfully.',
          '- roomType: e.g. "Living room".',
          '- items: every furniture piece, window, door and fixture you can see. Each label states what it is and where it is, e.g. "3-seat sofa, centre of room" or "Window on left wall".',
          '- materials: visible surface materials (walls, floor, upholstery).',
          '- lighting: where the light comes from and its quality.',
          'Only include what is visible. Do not invent items.',
        ].join('\n'),
      },
    ],
    ROOM_SPEC_SCHEMA,
  )

  return {
    roomType: result.roomType,
    materials: result.materials,
    lighting: result.lighting,
    items: result.items.map((item) => ({ id: randomUUID(), ...item })),
  }
}

const FIDELITY_SCHEMA = {
  type: 'object',
  properties: {
    score: { type: 'number' },
    differences: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          severity: { type: 'string', enum: ['minor', 'major'] },
          description: { type: 'string' },
          box: {
            anyOf: [
              { type: 'null' },
              {
                type: 'object',
                properties: {
                  x: { type: 'number' },
                  y: { type: 'number' },
                  w: { type: 'number' },
                  h: { type: 'number' },
                },
                required: ['x', 'y', 'w', 'h'],
                additionalProperties: false,
              },
            ],
          },
        },
        required: ['severity', 'description', 'box'],
        additionalProperties: false,
      },
    },
  },
  required: ['score', 'differences'],
  additionalProperties: false,
}

export async function checkFidelity(
  original: string,
  render: string,
  spec: RoomSpec,
): Promise<{ score: number; differences: FidelityDifference[] }> {
  const items = spec.items.map((i) => `- ${i.label}`).join('\n')
  const result = await askJson<{
    score: number
    differences: { severity: 'minor' | 'major'; description: string; box: FidelityDifference['box'] | null }[]
  }>(
    [
      { type: 'text', text: 'Image 1: the ORIGINAL room.' },
      imageBlock(original),
      { type: 'text', text: 'Image 2: the RENDER of that room.' },
      imageBlock(render),
      {
        type: 'text',
        text: [
          'Check whether the render stays faithful to the original.',
          'Style, colour, lighting, materials and texture are ALLOWED to differ. Do not report those.',
          'Report only structural differences: furniture or fixtures that are missing, added, moved or resized; windows or doors that changed position, size or count; changed room proportions or perspective.',
          'These items must be present in the render:',
          items,
          'score: 1.0 means every item is present with the same layout and proportions; lower the score in proportion to how many items or structural features are wrong.',
          'For each difference, set box to its location in the RENDER as percentages of the image (x, y = top-left corner, w, h = size, all 0-100), or null if it is not localised (for example a missing item).',
          'If there are no structural differences, return score 1.0 and an empty list.',
        ].join('\n'),
      },
    ],
    FIDELITY_SCHEMA,
  )

  return {
    score: Math.min(1, Math.max(0, result.score)),
    differences: result.differences.map((d) => ({
      id: randomUUID(),
      severity: d.severity,
      description: d.description,
      box: d.box ?? undefined,
    })),
  }
}
