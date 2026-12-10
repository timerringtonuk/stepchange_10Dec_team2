import type { Box } from './types'

export interface RoomColors {
  wall: string
  floor: string
  sofa: string
  rug: string
  plant: string
  lamp: string
  door: string
  table: string
}

export const DEFAULT_COLORS: RoomColors = {
  wall: '#EFE8DE',
  floor: '#C9B8A7',
  sofa: '#556B5B',
  rug: '#C56E4E',
  plant: '#6B8271',
  lamp: '#F2D9A6',
  door: '#A98F78',
  table: '#5B4A3A',
}

// amount: -1 (black) to 1 (white)
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16)
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
    Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount),
  )
  return `#${channels.map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

function roomSvg(c: RoomColors): string {
  const sofaDark = shade(c.sofa, -0.2)
  const cushion = shade(c.sofa, 0.15)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 800 500">
<rect width="800" height="500" fill="${c.wall}"/>
<rect y="350" width="800" height="150" fill="${c.floor}"/>
<rect y="340" width="800" height="12" fill="${shade(c.floor, -0.1)}"/>
<rect x="80" y="80" width="180" height="180" rx="4" fill="#8CA3B0"/>
<rect x="92" y="92" width="156" height="156" fill="#DDE7EC"/>
<line x1="170" y1="92" x2="170" y2="248" stroke="#8CA3B0" stroke-width="6"/>
<line x1="92" y1="170" x2="248" y2="170" stroke="#8CA3B0" stroke-width="6"/>
<rect x="640" y="110" width="110" height="240" rx="4" fill="${c.door}"/>
<circle cx="732" cy="235" r="6" fill="#F8F6F1"/>
<rect x="340" y="90" width="120" height="90" fill="#F8F6F1" stroke="#2F2F2F" stroke-width="4"/>
<circle cx="400" cy="135" r="22" fill="#C56E4E"/>
<ellipse cx="400" cy="440" rx="240" ry="38" fill="${c.rug}" opacity=".85"/>
<rect x="250" y="270" width="300" height="100" rx="18" fill="${c.sofa}"/>
<rect x="230" y="300" width="40" height="80" rx="14" fill="${sofaDark}"/>
<rect x="530" y="300" width="40" height="80" rx="14" fill="${sofaDark}"/>
<rect x="270" y="285" width="120" height="50" rx="10" fill="${cushion}"/>
<rect x="410" y="285" width="120" height="50" rx="10" fill="${cushion}"/>
<rect x="340" y="405" width="120" height="22" rx="6" fill="${c.table}"/>
<rect x="596" y="190" width="6" height="190" fill="#2F2F2F"/>
<polygon points="570,190 628,190 618,150 580,150" fill="${c.lamp}"/>
<rect x="168" y="360" width="44" height="50" rx="6" fill="#A98F78"/>
<ellipse cx="190" cy="340" rx="34" ry="44" fill="${c.plant}"/>
</svg>`
}

const toDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

export const SAMPLE_ROOM_URL = toDataUrl(roomSvg(DEFAULT_COLORS))

export function sampleRoomUrl(overrides: Partial<RoomColors>): string {
  return toDataUrl(roomSvg({ ...DEFAULT_COLORS, ...overrides }))
}

export const SAMPLE_BOXES: Record<'window' | 'plant', Box> = {
  window: { x: 10, y: 16, w: 22.5, h: 36 },
  plant: { x: 19.5, y: 59, w: 8.5, h: 23 },
}
