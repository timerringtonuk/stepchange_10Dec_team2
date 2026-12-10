// Deterministic geometry and budget rules (PRD section 10). No AI is involved in fit decisions.

import type { Category, ExistingItem, FitIssue, FitStatus, Opening, Placement, Product, Room } from './types'

export interface Rect {
  x0: number
  y0: number
  x1: number
  y1: number
}

// Used for kept items whose dimensions the user has not entered. They can be placed but never pass fit checks.
export const PLACEHOLDER = { w: 1.0, d: 0.6 }

export const DOOR_CLEARANCE = 0.9
export const TIGHT_GAP = 0.3

export function keptProduct(item: ExistingItem): Product {
  return {
    id: `kept:${item.id}`,
    category: item.category,
    title: `Your ${item.name.toLowerCase()} (kept)`,
    retailer: 'Existing item',
    price: 0,
    w: item.w,
    d: item.d,
    styles: [],
    colour: 'grey',
    checkedAt: '',
    url: '',
    sample: false,
    assumedDims: item.assumedDims,
  }
}

export function footprint(prod: Product, rot: 0 | 90): { w: number; d: number } {
  const w = prod.w ?? PLACEHOLDER.w
  const d = prod.d ?? PLACEHOLDER.d
  return rot === 90 ? { w: d, d: w } : { w, d }
}

export function rectOf(pl: Placement, prod: Product): Rect {
  const f = footprint(prod, pl.rot)
  return { x0: pl.x - f.w / 2, y0: pl.y - f.d / 2, x1: pl.x + f.w / 2, y1: pl.y + f.d / 2 }
}

const EPS = 1e-6

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x0 < b.x1 - EPS && b.x0 < a.x1 - EPS && a.y0 < b.y1 - EPS && b.y0 < a.y1 - EPS
}

export function gap(a: Rect, b: Rect): number {
  const dx = Math.max(a.x0 - b.x1, b.x0 - a.x1, 0)
  const dy = Math.max(a.y0 - b.y1, b.y0 - a.y1, 0)
  return Math.hypot(dx, dy)
}

export function insideRoom(r: Rect, room: Room): boolean {
  return r.x0 >= -EPS && r.y0 >= -EPS && r.x1 <= room.width + EPS && r.y1 <= room.length + EPS
}

export function openingRect(o: Opening, room: Room, depth: number): Rect {
  const end = o.offset + o.width
  switch (o.wall) {
    case 'north':
      return { x0: o.offset, x1: end, y0: 0, y1: depth }
    case 'south':
      return { x0: o.offset, x1: end, y0: room.length - depth, y1: room.length }
    case 'west':
      return { x0: 0, x1: depth, y0: o.offset, y1: end }
    case 'east':
      return { x0: room.width - depth, x1: room.width, y0: o.offset, y1: end }
  }
}

export function wallLength(room: Room, wall: Opening['wall']): number {
  return wall === 'north' || wall === 'south' ? room.width : room.length
}

export type Lookup = (productId: string) => Product | undefined

export function checkLayout(
  room: Room,
  placements: Placement[],
  lookup: Lookup,
): { issues: FitIssue[]; status: Record<string, FitStatus> } {
  const issues: FitIssue[] = []
  const hardConflict = new Set<string>()
  const softWarning = new Set<string>()
  const doorZones = room.openings
    .filter((o) => o.kind === 'door')
    .map((o) => openingRect(o, room, DOOR_CLEARANCE))

  const items = placements.flatMap((pl) => {
    const prod = lookup(pl.productId)
    return prod ? [{ pl, prod, rect: rectOf(pl, prod) }] : []
  })

  for (const it of items) {
    if (!insideRoom(it.rect, room)) {
      issues.push({ placementId: it.pl.id, level: 'conflict', message: `${it.prod.title} extends outside the room.` })
      hardConflict.add(it.pl.id)
    }
    if (it.prod.category !== 'rug' && doorZones.some((z) => overlaps(it.rect, z))) {
      issues.push({ placementId: it.pl.id, level: 'conflict', message: `${it.prod.title} blocks a door (needs ${DOOR_CLEARANCE * 100} cm clear).` })
      hardConflict.add(it.pl.id)
    }
  }

  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i]
      const b = items[j]
      if (a.prod.category === 'rug' || b.prod.category === 'rug') continue
      if (overlaps(a.rect, b.rect)) {
        issues.push({ placementId: a.pl.id, level: 'conflict', message: `${a.prod.title} overlaps ${b.prod.title}.` })
        hardConflict.add(a.pl.id)
        hardConflict.add(b.pl.id)
      } else if (gap(a.rect, b.rect) < TIGHT_GAP) {
        issues.push({
          placementId: a.pl.id,
          level: 'warning',
          message: `Under ${TIGHT_GAP * 100} cm between ${a.prod.title} and ${b.prod.title}. Check you can walk or reach between them.`,
        })
        softWarning.add(a.pl.id)
        softWarning.add(b.pl.id)
      }
    }
  }

  const status: Record<string, FitStatus> = {}
  for (const it of items) {
    const unknown = it.prod.w === null || it.prod.d === null
    if (unknown) {
      status[it.pl.id] = 'check'
      issues.push({
        placementId: it.pl.id,
        level: 'info',
        message: `${it.prod.title} has no dimensions, so it cannot be checked for fit. Measure it and update.`,
      })
    } else if (hardConflict.has(it.pl.id)) {
      status[it.pl.id] = 'conflict'
    } else if (softWarning.has(it.pl.id) || room.confidence === 'estimated' || it.prod.assumedDims) {
      status[it.pl.id] = 'likely-fits'
      if (it.prod.assumedDims) {
        issues.push({
          placementId: it.pl.id,
          level: 'info',
          message: `${it.prod.title} uses a typical size, not a measurement. Measure it on the Furniture step so it can be checked properly.`,
        })
      }
    } else {
      status[it.pl.id] = 'fits'
    }
  }
  if (room.confidence === 'estimated') {
    issues.push({
      placementId: '',
      level: 'info',
      message: 'Room measurements are estimated from photos, so nothing can be marked as a definite fit. Check key lengths first.',
    })
  }
  return { issues, status }
}

export const FIT_LABEL: Record<FitStatus, string> = {
  fits: 'Fits (on your measurements)',
  'likely-fits': 'Likely fits',
  check: 'Check measurements',
  conflict: 'Does not fit here',
}

export function spend(placements: Placement[], lookup: Lookup): { total: number; items: number } {
  let total = 0
  let items = 0
  for (const pl of placements) {
    const prod = lookup(pl.productId)
    if (prod && prod.price > 0) {
      total += prod.price
      items++
    }
  }
  return { total, items }
}

export function clampInside(pl: Placement, prod: Product, room: Room): Placement {
  const f = footprint(prod, pl.rot)
  const x = Math.min(Math.max(pl.x, f.w / 2), Math.max(f.w / 2, room.width - f.w / 2))
  const y = Math.min(Math.max(pl.y, f.d / 2), Math.max(f.d / 2, room.length - f.d / 2))
  return { ...pl, x: round(x), y: round(y) }
}

export const round = (n: number, step = 0.01) => Math.round(n / step) * step

// Moves any item that conflicts (outside the room, blocking a door, overlapping another item)
// to the nearest free spot on a 10 cm grid. Items with no free spot are left where they are.
export function settle(room: Room, placements: Placement[], lookup: Lookup): Placement[] {
  const out = [...placements]
  const zones = room.openings.filter((o) => o.kind === 'door').map((o) => openingRect(o, room, DOOR_CLEARANCE))

  for (let i = 0; i < out.length; i++) {
    const prod = lookup(out[i].productId)
    if (!prod || prod.category === 'rug') continue
    const others = out.flatMap((pl, j) => {
      const q = lookup(pl.productId)
      return j !== i && q && q.category !== 'rug' ? [rectOf(pl, q)] : []
    })
    const blocked = (r: Rect) =>
      !insideRoom(r, room) || zones.some((z) => overlaps(r, z)) || others.some((o) => overlaps(r, o) || gap(r, o) < 0.05)
    if (!blocked(rectOf(out[i], prod))) continue

    let best: Placement | undefined
    let bestDistance = Infinity
    for (let x = 0; x <= room.width; x += 0.1) {
      for (let y = 0; y <= room.length; y += 0.1) {
        const cand = { ...out[i], x: round(x), y: round(y) }
        if (blocked(rectOf(cand, prod))) continue
        const d = Math.hypot(cand.x - out[i].x, cand.y - out[i].y)
        if (d < bestDistance) {
          bestDistance = d
          best = cand
        }
      }
    }
    if (best) out[i] = best
  }
  return out
}

export function categoriesOf(placements: Placement[], lookup: Lookup): Category[] {
  return placements.flatMap((pl) => {
    const prod = lookup(pl.productId)
    return prod ? [prod.category] : []
  })
}
