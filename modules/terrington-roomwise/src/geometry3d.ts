// Pure geometry for the 3D view: wall pieces cut around doors and windows. No rendering library here so it can be tested.
// Plan coordinates: x west to east, y north to south (metres). h0 and h1 are heights above the floor.

import type { Opening, Room, Wall } from './types'

export interface Box {
  x0: number
  x1: number
  y0: number
  y1: number
  h0: number
  h1: number
}

export const WALL_THICKNESS = 0.1
export const DOOR_HEIGHT = 2.0
export const WINDOW_SILL = 0.9
export const WINDOW_TOP = 2.1

const WALLS: Wall[] = ['north', 'east', 'south', 'west']

function wallLen(room: Room, wall: Wall) {
  return wall === 'north' || wall === 'south' ? room.width : room.length
}

// A slab on `wall` spanning [t0, t1] along the wall and [h0, h1] in height. The slab sits just outside the room
// so interior dimensions stay exact.
function slab(room: Room, wall: Wall, t0: number, t1: number, h0: number, h1: number): Box {
  const T = WALL_THICKNESS
  switch (wall) {
    case 'north':
      return { x0: t0, x1: t1, y0: -T, y1: 0, h0, h1 }
    case 'south':
      return { x0: t0, x1: t1, y0: room.length, y1: room.length + T, h0, h1 }
    case 'west':
      return { x0: -T, x1: 0, y0: t0, y1: t1, h0, h1 }
    case 'east':
      return { x0: room.width, x1: room.width + T, y0: t0, y1: t1, h0, h1 }
  }
}

function openingTop(o: Opening, height: number) {
  return Math.min(height, o.kind === 'door' ? DOOR_HEIGHT : WINDOW_TOP)
}

export function wallBoxes(room: Room): Box[] {
  const boxes: Box[] = []
  const H = room.height
  for (const wall of WALLS) {
    const len = wallLen(room, wall)
    const openings = room.openings
      .filter((o) => o.wall === wall && o.width > 0)
      .map((o) => ({ ...o, offset: Math.max(0, o.offset), end: Math.min(len, o.offset + o.width) }))
      .filter((o) => o.end > o.offset)
      .sort((a, b) => a.offset - b.offset)

    let cursor = 0
    for (const o of openings) {
      const start = Math.max(o.offset, cursor)
      if (start > cursor) boxes.push(slab(room, wall, cursor, start, 0, H))
      const top = openingTop(o, H)
      if (top < H) boxes.push(slab(room, wall, start, o.end, top, H))
      if (o.kind === 'window') boxes.push(slab(room, wall, start, o.end, 0, Math.min(WINDOW_SILL, H)))
      cursor = Math.max(cursor, o.end)
    }
    if (cursor < len) boxes.push(slab(room, wall, cursor, len, 0, H))
  }
  // Corner posts so the four walls meet cleanly.
  const T = WALL_THICKNESS
  for (const [x, y] of [
    [-T, -T],
    [room.width, -T],
    [-T, room.length],
    [room.width, room.length],
  ]) {
    boxes.push({ x0: x, x1: x + T, y0: y, y1: y + T, h0: 0, h1: H })
  }
  return boxes
}

export interface Panel {
  kind: 'door' | 'window'
  box: Box
}

// Glass for windows and a door leaf for doors, set slightly inside the wall slab.
export function openingPanels(room: Room): Panel[] {
  const panels: Panel[] = []
  for (const o of room.openings) {
    const len = wallLen(room, o.wall)
    const t0 = Math.max(0, o.offset)
    const t1 = Math.min(len, o.offset + o.width)
    if (t1 <= t0) continue
    const top = openingTop(o, room.height)
    const base = o.kind === 'window' ? Math.min(WINDOW_SILL, top) : 0
    const box = slab(room, o.wall, t0, t1, base, top)
    // Thin it to a pane.
    const inset = WALL_THICKNESS * 0.35
    if (o.wall === 'north' || o.wall === 'south') {
      box.y0 += inset
      box.y1 -= inset
    } else {
      box.x0 += inset
      box.x1 -= inset
    }
    panels.push({ kind: o.kind, box })
  }
  return panels
}

// Face area of a wall piece (span along the wall times height), used by tests.
export function faceArea(box: Box): number {
  const span = Math.max(box.x1 - box.x0, box.y1 - box.y0)
  return span * (box.h1 - box.h0)
}
