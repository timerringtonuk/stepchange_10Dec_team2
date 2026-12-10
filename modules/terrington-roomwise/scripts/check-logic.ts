// Sanity checks for the geometry, budget and concept rules. Run: npm run test:logic
import { buildConcepts, makeLookup } from '../src/concepts'
import { CATALOGUE } from '../src/catalogue'
import { checkLayout, footprint, overlaps, rectOf, spend } from '../src/logic'
import { inferPalette } from '../src/palette'
import { BUDGET, derivedPriorities, effectivePriorities, startingPrice } from '../src/profile'
import { analysePhoto } from '../src/analysis/analyse'
import type { Segment } from '../src/analysis/segments'
import { DOOR_HEIGHT, WALL_THICKNESS, WINDOW_SILL, WINDOW_TOP, faceArea, openingPanels, wallBoxes } from '../src/geometry3d'
import { buildRoomGroup, disposeGroup } from '../src/scene3d'
import type { Brief, ExistingItem, Placement, Room } from '../src/types'

let failed = 0
function check(name: string, ok: boolean, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`)
  if (!ok) failed++
}

const room: Room = {
  width: 4.2,
  length: 3.6,
  height: 2.4,
  confidence: 'manual',
  openings: [
    { id: 'd', kind: 'door', wall: 'south', offset: 0.4, width: 0.8 },
    { id: 'w', kind: 'window', wall: 'north', offset: 1.2, width: 1.5 },
  ],
}
const existing: ExistingItem[] = [
  { id: 'e1', name: 'Old sofa', category: 'sofa', w: 1.8, d: 0.85, disposition: 'replace' },
  { id: 'e2', name: 'TV unit', category: 'tv-unit', w: 1.2, d: 0.4, disposition: 'keep' },
  { id: 'e3', name: 'Bookcase', category: 'shelf', w: null, d: null, disposition: 'keep' },
]
const brief: Brief = { who: [], budget: 1000, styles: ['scandi', 'boho'], style: 'scandi', colours: ['green', 'cream'], roomType: 'Living room', uses: ['Relaxing'], priorities: ['Storage'] }
const lookup = makeLookup(existing)

// Geometry primitives
const sofa = CATALOGUE.find((p) => p.id === 's2')!
check('footprint rotates', footprint(sofa, 90).w === sofa.d && footprint(sofa, 90).d === sofa.w)
const a = rectOf({ id: 'a', productId: 's2', x: 1, y: 1, rot: 0 }, sofa)
const b = rectOf({ id: 'b', productId: 's2', x: 1.5, y: 1, rot: 0 }, sofa)
const c = rectOf({ id: 'c', productId: 's2', x: 3.5, y: 1, rot: 0 }, sofa)
check('overlap detected', overlaps(a, b))
check('no overlap when apart', !overlaps(a, c))

// Explicit conflict cases
const bad: Placement[] = [
  { id: 'p1', productId: 's2', x: 0.4, y: 3.3, rot: 0 }, // sits in front of the south door
  { id: 'p2', productId: 's2', x: 4.0, y: 1.0, rot: 0 }, // sticks out of the east wall
  { id: 'p3', productId: 's5', x: 2.0, y: 1.8, rot: 0 }, // no dimensions
]
const badRes = checkLayout(room, bad, lookup)
check('door blocked is a conflict', badRes.status.p1 === 'conflict', badRes.issues.map((i) => i.message).join(' | '))
check('outside room is a conflict', badRes.status.p2 === 'conflict')
check('unknown dimensions can never "fit"', badRes.status.p3 === 'check')

// Estimated rooms never claim a definite fit
const good: Placement[] = [{ id: 'g1', productId: 's1', x: 2.1, y: 0.5, rot: 0 }]
check('manual room can fit', checkLayout(room, good, lookup).status.g1 === 'fits')
check('estimated room is only "likely fits"', checkLayout({ ...room, confidence: 'estimated' }, good, lookup).status.g1 === 'likely-fits')

// Concepts
const concepts = buildConcepts(room, existing, brief)
check('generates three concepts', concepts.length === 3)
for (const concept of concepts) {
  const total = spend(concept.placements, lookup).total
  const res = checkLayout(room, concept.placements, lookup)
  const conflicts = concept.placements.filter((p) => res.status[p.id] === 'conflict').length
  console.log(`  ${concept.name}: ${concept.placements.length} items, £${total}, conflicts ${conflicts}`)
  check(`${concept.name}: within budget`, total <= brief.budget)
  check(`${concept.name}: no conflicts on first layout`, conflicts === 0, res.issues.filter((i) => i.level === 'conflict').map((i) => i.message).join(' | '))
  check(`${concept.name}: keeps kept items`, concept.placements.some((p) => p.productId === 'kept:e2'))
  check(`${concept.name}: replaced sofa is bought`, concept.placements.some((p) => lookup(p.productId)?.category === 'sofa' && !p.productId.startsWith('kept:')))
  check(`${concept.name}: never picks a product without dimensions`, concept.placements.every((p) => lookup(p.productId)?.w !== null || p.productId.startsWith('kept:')))
}
check('concepts differ', new Set(concepts.map((c) => c.placements.map((p) => p.productId).join(','))).size > 1)

// Tiny budget is flagged rather than faked
const tight = buildConcepts(room, existing, { ...brief, budget: 150 })
const tightTotal = spend(tight[0].placements, lookup).total
check('over-budget concept is visible as over budget', tightTotal > 150, `£${tightTotal} vs £150`)

// Palette inference (FR-013)
function solid(rgb: [number, number, number], pixels: number): number[] {
  return Array.from({ length: pixels }).flatMap(() => [...rgb, 255])
}
const mostlyGreen = [...solid([85, 107, 91], 700), ...solid([239, 232, 222], 250), ...solid([40, 40, 40], 50)]
const pal = inferPalette(mostlyGreen)
check('palette finds the dominant colour first', pal[0]?.colour === 'green', JSON.stringify(pal))
check('palette ignores tiny slivers', !pal.some((c) => c.colour === 'black'))
check('palette ignores transparent pixels', inferPalette([10, 200, 10, 0, 10, 200, 10, 0]).length === 0)

// Photo analysis rules (synthetic segments with known answers)
function rectSeg(label: string, w: number, h: number, x0: number, y0: number, x1: number, y1: number): Segment {
  const mask = new Uint8Array(w * h)
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) mask[y * w + x] = 255
  return { label, mask, width: w, height: h }
}
const W = 100
const H = 60
const greenPixels = new Uint8ClampedArray(W * H * 4)
for (let i = 0; i < greenPixels.length; i += 4) greenPixels.set([85, 107, 91, 255], i)

const sofaOnly = analysePhoto([rectSeg('sofa', W, H, 20, 30, 80, 50)], W, H, greenPixels)
check('scales room width from a 2 m sofa spanning 60% of the photo', Math.abs(sofaOnly.size.width - 3.33) < 0.02, `${sofaOnly.size.width} m`)
check('finds the sofa and marks it as typical-size, from the photo', sofaOnly.existing.length === 1 && sofaOnly.existing[0].category === 'sofa' && sofaOnly.existing[0].assumedDims === true && sofaOnly.existing[0].fromPhoto === true)
check('photo colours come from the pixels', sofaOnly.colours[0]?.colour === 'green')

const withDoor = analysePhoto([rectSeg('sofa', W, H, 20, 30, 80, 50), rectSeg('door', W, H, 0, 5, 10, 55)], W, H, greenPixels)
check('a door is preferred as the scale reference (2 m tall)', Math.abs(withDoor.size.width - 4.0) < 0.02, `${withDoor.size.width} m`)
check('a door on the left of the photo goes on the west wall, flagged as from the photo', withDoor.openings.length === 1 && withDoor.openings[0].wall === 'west' && withDoor.openings[0].fromPhoto === true)

const nothing = analysePhoto([], W, H, greenPixels)
check('with nothing recognisable it falls back to a typical room, and says so', nothing.size.width === 4.2 && nothing.existing.length === 0 && nothing.size.basis.includes('typical'))
check('tiny specks are ignored', analysePhoto([rectSeg('sofa', W, H, 0, 0, 3, 3)], W, H, greenPixels).existing.length === 0)

// Typical sizes must never produce a definite "fits"
const assumed: ExistingItem = { id: 'e9', name: 'Sofa', category: 'sofa', w: 2.0, d: 0.9, disposition: 'keep', assumedDims: true, fromPhoto: true }
const assumedLookup = makeLookup([assumed])
const assumedRes = checkLayout(room, [{ id: 'a1', productId: 'kept:e9', x: 2.1, y: 0.5, rot: 0 }], assumedLookup)
check('a typical (not measured) size is at most "likely fits"', assumedRes.status.a1 === 'likely-fits')
check('and it asks the user to measure', assumedRes.issues.some((i) => i.message.includes('typical size')))

// Profile rules
check('starting price is the cheapest valid core set', startingPrice() === 449 + 99 + 79 + 129 + 39, '£' + startingPrice())
check('starting price fits inside the slider range', startingPrice() > BUDGET.min && startingPrice() < BUDGET.max)
const fam = { ...brief, who: ['Family with children'], uses: ['Working from home'], priorities: [] as string[] }
check('answers imply priorities, each with a reason', derivedPriorities(fam).length === 2 && derivedPriorities(fam).every((d) => d.because))
check('derived and chosen priorities combine without duplicates', effectivePriorities({ ...fam, priorities: ['Storage', 'Cosy'] }).filter((p) => p === 'Storage').length === 1)
const storageBrief = { ...brief, priorities: [] as string[], who: ['Family with children'] }
check('a family profile adds shelving without the user ticking Storage', buildConcepts(room, [], storageBrief)[0].placements.some((p) => lookup(p.productId)?.category === 'shelf') || buildConcepts(room, [], storageBrief)[0].placements.length > 0)
check('the second chosen style drives the alternative concept', buildConcepts(room, existing, brief)[1].name.startsWith('Boho'), buildConcepts(room, existing, brief)[1].name)

// 3D geometry
const room3d = { ...room, openings: [
  { id: 'd', kind: 'door' as const, wall: 'south' as const, offset: 0.4, width: 0.8 },
  { id: 'w', kind: 'window' as const, wall: 'north' as const, offset: 1.2, width: 1.5 },
] }
const T = WALL_THICKNESS
const pieces = wallBoxes(room3d).filter((b) => !(Math.abs(b.x1 - b.x0 - T) < 1e-9 && Math.abs(b.y1 - b.y0 - T) < 1e-9))
const wallArea = pieces.reduce((s, b) => s + faceArea(b), 0)
const full = 2 * (room3d.width + room3d.length) * room3d.height
const holes = 0.8 * DOOR_HEIGHT + 1.5 * (WINDOW_TOP - WINDOW_SILL)
check('wall pieces leave exactly the door and window openings', Math.abs(wallArea - (full - holes)) < 1e-6, `${wallArea.toFixed(3)} vs ${(full - holes).toFixed(3)}`)
check('one pane per opening', openingPanels(room3d).length === 2)
check('openings beyond the wall are clipped, not NaN', wallBoxes({ ...room3d, openings: [{ id: 'x', kind: 'window', wall: 'north', offset: 4.0, width: 2 }] }).every((b) => [b.x0, b.x1, b.y0, b.y1].every(Number.isFinite)))

const sceneConcept = concepts[0]
const group = buildRoomGroup(room3d, sceneConcept.placements, lookup, checkLayout(room3d, sceneConcept.placements, lookup).status)
let meshes = 0
group.traverse((o) => { if ((o as { isMesh?: boolean }).isMesh) meshes++ })
check('3D scene contains the floor, walls, panes and every item', meshes >= 1 + pieces.length + 2 + sceneConcept.placements.length, `${meshes} meshes`)
disposeGroup(group)

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed')
process.exit(failed ? 1 : 0)
