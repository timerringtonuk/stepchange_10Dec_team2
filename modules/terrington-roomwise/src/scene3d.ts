import * as THREE from 'three'
import { CATEGORY_HEIGHT, COLOUR_HEX } from './catalogue'
import { openingPanels, wallBoxes, type Box } from './geometry3d'
import { footprint, type Lookup } from './logic'
import type { FitStatus, Placement, Room } from './types'

// Plan x maps to three.js X, plan y (north to south) maps to Z, height to Y.
function boxGeometry(b: Box) {
  const g = new THREE.BoxGeometry(b.x1 - b.x0, b.h1 - b.h0, b.y1 - b.y0)
  g.translate((b.x0 + b.x1) / 2, (b.h0 + b.h1) / 2, (b.y0 + b.y1) / 2)
  return g
}

export function buildRoomGroup(
  room: Room,
  placements: Placement[],
  lookup: Lookup,
  status: Record<string, FitStatus> = {},
): THREE.Group {
  const group = new THREE.Group()

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(room.width, room.length), new THREE.MeshStandardMaterial({ color: 0xe8dfd5 }))
  floor.rotation.x = -Math.PI / 2
  floor.position.set(room.width / 2, 0, room.length / 2)
  group.add(floor)

  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xf1ece4, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
  for (const box of wallBoxes(room)) group.add(new THREE.Mesh(boxGeometry(box), wallMaterial))

  const glass = new THREE.MeshStandardMaterial({ color: 0x8ca3b0, transparent: true, opacity: 0.55 })
  const door = new THREE.MeshStandardMaterial({ color: 0xc56e4e })
  for (const panel of openingPanels(room)) group.add(new THREE.Mesh(boxGeometry(panel.box), panel.kind === 'window' ? glass : door))

  for (const pl of placements) {
    const prod = lookup(pl.productId)
    if (!prod) continue
    const f = footprint(prod, pl.rot)
    const h = CATEGORY_HEIGHT[prod.category]
    const geometry = new THREE.BoxGeometry(f.w, h, f.d)
    geometry.translate(pl.x, h / 2, pl.y)
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: COLOUR_HEX[prod.colour] ?? 0xc9b8a7 }))
    mesh.name = prod.title
    group.add(mesh)

    const conflict = status[pl.id] === 'conflict'
    group.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: conflict ? 0xc56e4e : 0x2f2f2f })))
  }
  return group
}

export function disposeGroup(group: THREE.Group) {
  const materials = new Set<THREE.Material>()
  group.traverse((obj) => {
    const o = obj as THREE.Mesh
    o.geometry?.dispose()
    const m = o.material
    if (Array.isArray(m)) m.forEach((x) => materials.add(x))
    else if (m) materials.add(m)
  })
  materials.forEach((m) => m.dispose())
}
