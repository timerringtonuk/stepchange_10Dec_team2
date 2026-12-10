// Infers a rough colour palette from image pixels (FR-013). Runs in the browser; the image is never uploaded.

import { COLOUR_HEX } from './catalogue'

const NAMED = Object.entries(COLOUR_HEX).map(([name, hex]) => {
  const n = parseInt(hex.slice(1), 16)
  return { name, rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const }
})

function nearest(r: number, g: number, b: number): string {
  let best = NAMED[0].name
  let bestDist = Infinity
  for (const c of NAMED) {
    // Weighted RGB distance: the eye is more sensitive to green than blue.
    const d = 2 * (r - c.rgb[0]) ** 2 + 4 * (g - c.rgb[1]) ** 2 + 3 * (b - c.rgb[2]) ** 2
    if (d < bestDist) {
      bestDist = d
      best = c.name
    }
  }
  return best
}

export function inferPalette(
  rgba: ArrayLike<number>,
  max = 3,
  minShare = 0.08,
): { colour: string; share: number }[] {
  const counts = new Map<string, number>()
  let total = 0
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue
    const name = nearest(rgba[i], rgba[i + 1], rgba[i + 2])
    counts.set(name, (counts.get(name) ?? 0) + 1)
    total++
  }
  if (total === 0) return []
  return [...counts.entries()]
    .map(([colour, n]) => ({ colour, share: n / total }))
    .filter((c) => c.share >= minShare)
    .sort((a, b) => b.share - a.share)
    .slice(0, max)
}
