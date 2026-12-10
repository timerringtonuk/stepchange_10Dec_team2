// Shared shapes and helpers for photo analysis. No browser or model code here, so Node tests can use it.

export interface Segment {
  label: string
  mask: Uint8Array // 255 where the label is present, 0 elsewhere; width * height long
  width: number
  height: number
}

interface RawSegmentOutput {
  label: string
  mask: { data: ArrayLike<number>; width: number; height: number }
}

// Converts the segmentation pipeline output to Segments at (width, height), resampling masks if needed.
export function toSegments(outputs: RawSegmentOutput[], width: number, height: number): Segment[] {
  return outputs.map((o) => {
    const { data, width: mw, height: mh } = o.mask
    const mask = new Uint8Array(width * height)
    for (let y = 0; y < height; y++) {
      const sy = Math.min(mh - 1, Math.floor((y / height) * mh))
      for (let x = 0; x < width; x++) {
        const sx = Math.min(mw - 1, Math.floor((x / width) * mw))
        mask[y * width + x] = data[sy * mw + sx] > 127 ? 255 : 0
      }
    }
    return { label: o.label.trim(), mask, width, height }
  })
}

export interface Component {
  area: number
  x0: number
  y0: number
  x1: number // exclusive
  y1: number // exclusive
}

// 4-connected components of the mask, largest first, ignoring anything smaller than minArea pixels.
export function components(seg: Segment, minArea: number): Component[] {
  const { mask, width, height } = seg
  const seen = new Uint8Array(width * height)
  const stack = new Int32Array(width * height)
  const out: Component[] = []

  for (let start = 0; start < mask.length; start++) {
    if (mask[start] === 0 || seen[start]) continue
    let sp = 0
    stack[sp++] = start
    seen[start] = 1
    let area = 0
    let x0 = width
    let y0 = height
    let x1 = 0
    let y1 = 0
    while (sp > 0) {
      const i = stack[--sp]
      const x = i % width
      const y = (i - x) / width
      area++
      if (x < x0) x0 = x
      if (y < y0) y0 = y
      if (x + 1 > x1) x1 = x + 1
      if (y + 1 > y1) y1 = y + 1
      if (x > 0 && mask[i - 1] && !seen[i - 1]) (seen[i - 1] = 1), (stack[sp++] = i - 1)
      if (x < width - 1 && mask[i + 1] && !seen[i + 1]) (seen[i + 1] = 1), (stack[sp++] = i + 1)
      if (y > 0 && mask[i - width] && !seen[i - width]) (seen[i - width] = 1), (stack[sp++] = i - width)
      if (y < height - 1 && mask[i + width] && !seen[i + width]) (seen[i + width] = 1), (stack[sp++] = i + width)
    }
    if (area >= minArea) out.push({ area, x0, y0, x1, y1 })
  }
  return out.sort((a, b) => b.area - a.area)
}
