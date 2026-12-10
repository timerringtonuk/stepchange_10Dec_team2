// Rule-based concept generation over the sample catalogue. Stands in for the AI concept service (PRD section 11);
// geometry and budget are still computed deterministically.

import { CATALOGUE, COLOUR_HEX, STYLES } from './catalogue'
import { clampInside, footprint, keptProduct, round, settle, spend, wallLength, type Lookup } from './logic'
import { effectivePriorities } from './profile'
import type { Brief, Category, Concept, ExistingItem, Placement, Product, Room, Wall } from './types'

let seq = 0
export const nid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${seq++}`

export function makeLookup(existing: ExistingItem[]): Lookup {
  const kept = new Map(existing.filter((e) => e.disposition === 'keep').map((e) => [`kept:${e.id}`, keptProduct(e)]))
  const catalogue = new Map(CATALOGUE.map((p) => [p.id, p]))
  return (id) => kept.get(id) ?? catalogue.get(id)
}

export function alternativesFor(category: Category): Product[] {
  return CATALOGUE.filter((p) => p.category === category)
}

function neededCategories(room: Room, existing: ExistingItem[], brief: Brief): Category[] {
  const wanted: Category[] = ['sofa', 'coffee-table', 'rug', 'tv-unit', 'lamp']
  const priorities = effectivePriorities(brief)
  if (room.width * room.length >= 12 || priorities.includes('Seating')) wanted.push('armchair')
  if (priorities.includes('Storage')) wanted.push('shelf')
  const handled = new Set(existing.filter((e) => e.disposition !== 'replace').map((e) => e.category))
  return wanted.filter((c) => !handled.has(c))
}

type Mode = 'best' | 'value'

function score(prod: Product, brief: Brief, room: Room, mode: Mode, styleFocus: string): number {
  if (prod.w === null || prod.d === null) return -100
  let s = 0
  if (prod.styles.includes(styleFocus)) s += 3
  if (brief.colours.includes(prod.colour)) s += 2
  const longest = Math.max(room.width, room.length)
  const shortest = Math.min(room.width, room.length)
  if (prod.category === 'sofa') {
    if (prod.w > longest - 0.6) s -= 20
  } else if (prod.category === 'rug') {
    if (Math.max(prod.w, prod.d) > longest - 0.4 || Math.min(prod.w, prod.d) > shortest - 0.4) s -= 20
  } else if (Math.max(prod.w, prod.d) > shortest * 0.75) {
    s -= 20
  }
  if (effectivePriorities(brief).includes('Space-saving')) s -= prod.w * prod.d
  const unit = Math.max(brief.budget, 1) / 5
  s -= (prod.price / unit) * (mode === 'value' ? 2 : 0.5)
  return s
}

const NORMAL: Record<Wall, [number, number]> = { north: [0, 1], south: [0, -1], west: [1, 0], east: [-1, 0] }
const OPPOSITE: Record<Wall, Wall> = { north: 'south', south: 'north', west: 'east', east: 'west' }
const ORDER: Wall[] = ['north', 'south', 'west', 'east']
const horizontal = (w: Wall) => w === 'north' || w === 'south'
const rotFor = (w: Wall): 0 | 90 => (horizontal(w) ? 0 : 90)

function freeLength(room: Room, wall: Wall): number {
  const used = room.openings.filter((o) => o.wall === wall).reduce((sum, o) => sum + o.width, 0)
  return wallLength(room, wall) - used
}

// depth = how far an item sticks into the room from the wall; span = its extent along the wall
function dims(prod: Product, wall: Wall) {
  const f = footprint(prod, rotFor(wall))
  return horizontal(wall) ? { depth: f.d, span: f.w } : { depth: f.w, span: f.d }
}

// Point at `dist` from `wall` (into the room) and `t` along the wall.
function pointAt(room: Room, wall: Wall, dist: number, t: number): { x: number; y: number } {
  switch (wall) {
    case 'north':
      return { x: t, y: dist }
    case 'south':
      return { x: t, y: room.length - dist }
    case 'west':
      return { x: dist, y: t }
    case 'east':
      return { x: room.width - dist, y: t }
  }
}

export function layout(room: Room, chosen: Partial<Record<Category, Product>>): { placements: Placement[]; sofaWall: Wall } {
  const placements: Placement[] = []
  const add = (prod: Product, wall: Wall, dist: number, t: number) => {
    const pt = pointAt(room, wall, dist, t)
    placements.push(clampInside({ id: nid('pl'), productId: prod.id, x: pt.x, y: pt.y, rot: rotFor(wall) }, prod, room))
  }

  const sofa = chosen.sofa
  const ranked = [...ORDER].sort((a, b) => freeLength(room, b) - freeLength(room, a))
  const sofaWall = ranked[0]
  const mid = wallLength(room, sofaWall) / 2
  let sofaDepth = 0
  let sofaSpan = 0

  if (sofa) {
    const d = dims(sofa, sofaWall)
    sofaDepth = d.depth
    sofaSpan = d.span
    add(sofa, sofaWall, d.depth / 2, mid)
  }

  const table = chosen['coffee-table']
  let tableDist = sofaDepth + 0.45
  if (table) {
    const d = dims(table, sofaWall)
    tableDist = sofaDepth + 0.45 + d.depth / 2
    add(table, sofaWall, tableDist, mid)
  }

  const rug = chosen.rug
  if (rug) add(rug, sofaWall, tableDist, mid)

  const tv = chosen['tv-unit']
  if (tv) {
    const wall = OPPOSITE[sofaWall]
    add(tv, wall, dims(tv, wall).depth / 2, wallLength(room, wall) / 2)
  }

  const lamp = chosen.lamp
  if (lamp) {
    const d = dims(lamp, sofaWall)
    let t = mid + sofaSpan / 2 + d.span / 2 + 0.1
    if (t + d.span / 2 > wallLength(room, sofaWall)) t = mid - sofaSpan / 2 - d.span / 2 - 0.1
    add(lamp, sofaWall, d.depth / 2, t)
  }

  const chair = chosen.armchair
  if (chair) {
    const d = dims(chair, sofaWall)
    const tableSpan = table ? dims(table, sofaWall).span : 0.8
    let t = mid - (tableSpan / 2 + 0.55 + d.span / 2)
    if (t - d.span / 2 < 0) t = mid + tableSpan / 2 + 0.55 + d.span / 2
    add(chair, sofaWall, tableDist, t)
  }

  const shelf = chosen.shelf
  if (shelf) {
    const sides = ORDER.filter((w) => horizontal(w) !== horizontal(sofaWall)).sort((a, b) => freeLength(room, b) - freeLength(room, a))
    const wall = sides[0]
    add(shelf, wall, dims(shelf, wall).depth / 2, wallLength(room, wall) / 2)
  }

  return { placements, sofaWall }
}

function pick(
  category: Category,
  brief: Brief,
  room: Room,
  mode: Mode,
  styleFocus: string,
  avoid: Set<string>,
): Product | undefined {
  const ranked = CATALOGUE.filter((p) => p.category === category)
    .map((p) => ({ p, s: score(p, brief, room, mode, styleFocus) }))
    .sort((a, b) => b.s - a.s)
  const fresh = ranked.find((r) => !avoid.has(r.p.id) && r.s > -50)
  return (fresh ?? ranked.find((r) => r.s > -50) ?? ranked[0])?.p
}

function buildOne(
  name: string,
  styleFocus: string,
  mode: Mode,
  room: Room,
  existing: ExistingItem[],
  brief: Brief,
  avoid: Set<string>,
): Concept {
  const chosen: Partial<Record<Category, Product>> = {}
  for (const e of existing.filter((x) => x.disposition === 'keep')) chosen[e.category] = keptProduct(e)
  for (const cat of neededCategories(room, existing, brief)) {
    const prod = pick(cat, brief, room, mode, styleFocus, avoid)
    if (prod) chosen[cat] = prod
  }

  // Trim towards the budget by swapping the biggest savings first.
  const total = () => Object.values(chosen).reduce((sum, p) => sum + (p?.price ?? 0), 0)
  // If even the cheapest valid products exceed the budget, only the value concept trims; the others stay
  // as designed and are shown as over budget so the user can see the real cost of that look.
  const cheapest = Object.entries(chosen).reduce((sum, [cat, cur]) => {
    if (cur.price === 0) return sum
    const prices = CATALOGUE.filter((p) => p.category === cat && score(p, brief, room, mode, styleFocus) > -50).map((p) => p.price)
    return sum + Math.min(cur.price, ...prices)
  }, 0)
  const trimAllowed = mode === 'value' || cheapest <= brief.budget
  while (trimAllowed && total() > brief.budget) {
    let best: { cat: Category; prod: Product; saving: number } | undefined
    for (const [cat, cur] of Object.entries(chosen) as [Category, Product][]) {
      if (cur.price === 0) continue
      for (const alt of CATALOGUE.filter((p) => p.category === cat && p.price < cur.price)) {
        if (score(alt, brief, room, mode, styleFocus) <= -50) continue
        const saving = cur.price - alt.price
        if (!best || saving > best.saving) best = { cat, prod: alt, saving }
      }
    }
    if (!best) break
    chosen[best.cat] = best.prod
  }

  const lookup = makeLookup(existing)
  const laidOut = layout(room, chosen)
  const placements = settle(room, laidOut.placements, lookup)
  const sofaWall = laidOut.sofaWall
  const sofa = chosen.sofa
  const colours = [...new Set(Object.values(chosen).flatMap((p) => (p && p.colour ? [p.colour] : [])))]
  const spent = spend(placements, lookup).total
  const styleName = STYLES.find((s) => s.id === styleFocus)?.name ?? styleFocus
  const rationale = [
    `${styleName} look in ${colours.slice(0, 3).join(', ')}.`,
    sofa
      ? `The sofa (${sofa.w ?? '?'} m wide) goes on the ${sofaWall} wall, which has ${freeLength(room, sofaWall).toFixed(1)} m free of doors and windows.`
      : '',
    `Estimated spend £${spent} of your £${brief.budget} budget (delivery and tax not included).`,
  ]
    .filter(Boolean)
    .join(' ')

  return {
    id: nid('concept'),
    name,
    palette: colours.map((c) => COLOUR_HEX[c] ?? '#C9B8A7').slice(0, 5),
    rationale,
    placements,
  }
}

export function buildConcepts(room: Room, existing: ExistingItem[], brief: Brief): Concept[] {
  const used = new Set<string>()
  const remember = (c: Concept) => c.placements.forEach((p) => used.add(p.productId))

  const first = buildOne(`${STYLES.find((s) => s.id === brief.style)?.name ?? 'Your style'}: your pick`, brief.style, 'best', room, existing, brief, new Set())
  remember(first)

  const altStyle = brief.styles.find((s) => s !== brief.style) ?? STYLES.find((s) => s.id !== brief.style && s.id !== 'industrial')?.id ?? 'scandi'
  const altName = STYLES.find((s) => s.id === altStyle)?.name ?? altStyle
  const second = buildOne(`${altName}: a different take`, altStyle, 'best', room, existing, brief, used)
  remember(second)

  const third = buildOne('Best value', brief.style, 'value', room, existing, brief, new Set())
  return [first, second, third]
}

export { round }
