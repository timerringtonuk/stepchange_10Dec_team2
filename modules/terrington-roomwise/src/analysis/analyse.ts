// Turns segmentation results for one room photo into the starting point for the project:
// existing furniture, windows and doors, a rough room size, room type and colours.
// Everything here is a heuristic over what the model saw, and is labelled as an estimate in the UI.

import { CATEGORY_LABEL } from '../catalogue'
import { inferPalette } from '../palette'
import type { Category, ExistingItem, Opening, Wall } from '../types'
import { components, type Component, type Segment } from './segments'

// ADE20K label -> the furniture category Roomwise understands.
const LABEL_TO_CATEGORY: Record<string, { category: Category; name: string }> = {
  sofa: { category: 'sofa', name: 'Sofa' },
  armchair: { category: 'armchair', name: 'Armchair' },
  chair: { category: 'armchair', name: 'Chair' },
  'swivel chair': { category: 'armchair', name: 'Chair' },
  'coffee table': { category: 'coffee-table', name: 'Coffee table' },
  table: { category: 'coffee-table', name: 'Table' },
  rug: { category: 'rug', name: 'Rug' },
  'television receiver': { category: 'tv-unit', name: 'TV' },
  bookcase: { category: 'shelf', name: 'Bookcase' },
  shelf: { category: 'shelf', name: 'Shelving' },
  cabinet: { category: 'shelf', name: 'Cabinet' },
  wardrobe: { category: 'shelf', name: 'Wardrobe' },
  'chest of drawers': { category: 'shelf', name: 'Chest of drawers' },
  buffet: { category: 'shelf', name: 'Sideboard' },
  lamp: { category: 'lamp', name: 'Lamp' },
}

// Typical sizes in metres (width, depth). Used only as clearly-labelled placeholders, never as measurements.
export const TYPICAL_SIZE: Record<Category, [number, number]> = {
  sofa: [2.0, 0.9],
  armchair: [0.8, 0.8],
  'coffee-table': [1.0, 0.55],
  rug: [1.6, 2.3],
  'tv-unit': [1.2, 0.4],
  shelf: [0.8, 0.35],
  lamp: [0.35, 0.35],
}

const NOTICED: Record<string, string> = {
  curtain: 'curtains',
  painting: 'wall art',
  fireplace: 'a fireplace',
  mirror: 'a mirror',
  plant: 'plants',
  flower: 'flowers',
  vase: 'a vase',
  cushion: 'cushions',
  pillow: 'pillows',
  radiator: 'a radiator',
  clock: 'a clock',
  chandelier: 'a ceiling light',
  blind: 'blinds',
}

const KITCHEN = ['stove', 'refrigerator', 'oven', 'countertop', 'kitchen island', 'sink', 'microwave', 'dishwasher']
const BATHROOM = ['bathtub', 'toilet', 'shower']

export interface DetectedSummary {
  label: string
  share: number // fraction of the image
}

export interface SizeEstimate {
  width: number
  length: number
  height: number
  basis: string
}

export interface PhotoAnalysis {
  width: number
  height: number
  roomType: string
  existing: ExistingItem[]
  openings: Opening[]
  size: SizeEstimate
  colours: { colour: string; share: number }[]
  noticed: string[]
  found: DetectedSummary[]
}

// Shadows and dark rooms read as "black" and bright walls as "white"; neither says much about taste, so
// they are dropped unless nothing else is left.
function styleColours(rgba: ArrayLike<number>) {
  const all = inferPalette(rgba, 5, 0.05)
  const useful = all.filter((c) => c.colour !== 'black' && c.colour !== 'white').slice(0, 3)
  return useful.length > 0 ? useful : all.slice(0, 3)
}

const round2 = (n: number) => Math.round(n * 100) / 100
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

function share(seg: Segment | undefined): number {
  if (!seg) return 0
  let n = 0
  for (let i = 0; i < seg.mask.length; i++) if (seg.mask[i]) n++
  return n / seg.mask.length
}

export function analysePhoto(segments: Segment[], width: number, height: number, rgba: ArrayLike<number>): PhotoAnalysis {
  const byLabel = new Map(segments.map((s) => [s.label, s]))
  const total = width * height
  const minItemArea = Math.round(total * 0.006)
  const minSmallArea = Math.round(total * 0.002)

  // --- Furniture: one item per category, taking the label with the most pixels.
  const best = new Map<Category, { name: string; comps: Component[]; area: number }>()
  for (const [label, info] of Object.entries(LABEL_TO_CATEGORY)) {
    const seg = byLabel.get(label)
    if (!seg) continue
    const comps = components(seg, info.category === 'lamp' ? minSmallArea : minItemArea)
    if (comps.length === 0) continue
    const area = comps.reduce((s, c) => s + c.area, 0)
    const cur = best.get(info.category)
    if (!cur || area > cur.area) best.set(info.category, { name: info.name, comps, area })
  }

  // --- Scale: use something in the photo whose real size is well known.
  const door = components(byLabel.get('door') ?? { label: 'door', mask: new Uint8Array(0), width, height }, minSmallArea)[0]
  const sofa = best.get('sofa')?.comps[0]
  const table = best.get('coffee-table')?.comps[0]
  const tv = best.get('tv-unit')?.comps[0]
  const chair = best.get('armchair')?.comps[0]

  let metresPerPixel: number | undefined
  let referenceName = ''
  if (door && door.y1 - door.y0 >= height * 0.25) {
    metresPerPixel = 2.0 / (door.y1 - door.y0)
    referenceName = 'a door (assumed 2.0 m tall)'
  } else if (sofa && sofa.x1 - sofa.x0 >= width * 0.15) {
    metresPerPixel = TYPICAL_SIZE.sofa[0] / (sofa.x1 - sofa.x0)
    referenceName = 'the sofa (assumed 2.0 m wide)'
  } else if (table && table.x1 - table.x0 >= width * 0.1) {
    metresPerPixel = TYPICAL_SIZE['coffee-table'][0] / (table.x1 - table.x0)
    referenceName = 'the table (assumed 1.0 m wide)'
  } else if (tv && tv.x1 - tv.x0 >= width * 0.1) {
    metresPerPixel = TYPICAL_SIZE['tv-unit'][0] / (tv.x1 - tv.x0)
    referenceName = 'the TV unit (assumed 1.2 m wide)'
  } else if (chair && chair.x1 - chair.x0 >= width * 0.1) {
    metresPerPixel = TYPICAL_SIZE.armchair[0] / (chair.x1 - chair.x0)
    referenceName = 'the chair (assumed 0.8 m wide)'
  }

  let size: SizeEstimate
  if (metresPerPixel) {
    const w = round2(clamp(width * metresPerPixel, 2.4, 7))
    size = {
      width: w,
      length: round2(clamp(w * 0.85, 2.4, 7)),
      height: 2.4,
      basis: `Scaled from ${referenceName} in your photo. The photo cannot show how deep the room is, so length is assumed to be 0.85 times the width, and ceiling height is assumed to be 2.4 m.`,
    }
  } else {
    size = {
      width: 4.2,
      length: 3.6,
      height: 2.4,
      basis: 'No object in the photo was reliable enough to scale from, so a typical living room size is used.',
    }
  }

  // --- Existing furniture.
  const existing: ExistingItem[] = [...best.entries()].map(([category, info], i) => {
    const [w, d] = TYPICAL_SIZE[category]
    return {
      id: `photo-${i}-${category}`,
      name: info.name,
      category,
      w,
      d,
      disposition: 'keep',
      fromPhoto: true,
      assumedDims: true,
    }
  })

  // --- Windows and doors. The wall is a guess from where it sits in the picture.
  const openings: Opening[] = []
  const addOpenings = (label: 'windowpane' | 'door', kind: Opening['kind'], max: number) => {
    const seg = byLabel.get(label)
    if (!seg) return
    for (const c of components(seg, minSmallArea).slice(0, max)) {
      const cx = (c.x0 + c.x1) / 2 / width
      const wall: Wall = cx < 0.33 ? 'west' : cx > 0.67 ? 'east' : 'north'
      const wallLen = wall === 'north' ? size.width : size.length
      const measured = metresPerPixel ? (c.x1 - c.x0) * metresPerPixel : kind === 'window' ? 1.2 : 0.8
      const w = round2(kind === 'window' ? clamp(measured, 0.6, 2.4) : clamp(measured, 0.7, 1.2))
      const along = wall === 'north' ? clamp(((cx - 0.33) / 0.34) * wallLen - w / 2, 0, wallLen - w) : (wallLen - w) / 2
      openings.push({ id: `photo-${kind}-${openings.length}`, kind, wall, offset: round2(along), width: w, fromPhoto: true })
    }
  }
  addOpenings('windowpane', 'window', 2)
  addOpenings('door', 'door', 1)

  // --- Room type.
  const sum = (labels: string[]) => labels.reduce((s, l) => s + share(byLabel.get(l)), 0)
  const roomType =
    share(byLabel.get('bed')) >= 0.01
      ? 'Bedroom'
      : sum(KITCHEN) >= 0.015
        ? 'Kitchen'
        : sum(BATHROOM) >= 0.01
          ? 'Bathroom'
          : 'Living room'

  const noticed = Object.entries(NOTICED)
    .filter(([label]) => share(byLabel.get(label)) >= 0.003)
    .map(([, text]) => text)

  const found = [...best.entries()].map(([category, info]) => ({
    label: CATEGORY_LABEL[category] === info.name ? info.name : `${info.name}`,
    share: info.area / total,
  }))

  return {
    width,
    height,
    roomType,
    existing,
    openings,
    size,
    colours: styleColours(rgba),
    noticed: [...new Set(noticed)],
    found,
  }
}

const OVERLAY: Record<string, [number, number, number]> = {
  sofa: [85, 107, 91],
  armchair: [140, 163, 176],
  'coffee-table': [197, 110, 78],
  rug: [201, 184, 167],
  'tv-unit': [47, 47, 47],
  shelf: [169, 143, 120],
  lamp: [242, 217, 166],
  windowpane: [91, 143, 185],
  door: [197, 110, 78],
}

// RGBA pixels of the photo with detected items tinted, so people can see what the analysis found.
export function drawOverlay(rgba: ArrayLike<number>, segments: Segment[], width: number, height: number): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < out.length; i++) out[i] = rgba[i]
  const tint = (seg: Segment, colour: [number, number, number]) => {
    for (let p = 0; p < seg.mask.length; p++) {
      if (!seg.mask[p]) continue
      const o = p * 4
      out[o] = out[o] * 0.45 + colour[0] * 0.55
      out[o + 1] = out[o + 1] * 0.45 + colour[1] * 0.55
      out[o + 2] = out[o + 2] * 0.45 + colour[2] * 0.55
    }
  }
  for (const seg of segments) {
    const category = LABEL_TO_CATEGORY[seg.label]?.category
    const colour = (category && OVERLAY[category]) ?? OVERLAY[seg.label]
    if (colour) tint(seg, colour)
  }
  return out
}
