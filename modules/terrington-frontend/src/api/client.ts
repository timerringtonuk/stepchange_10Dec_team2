// Facade the UI calls. Uses the real backend when VITE_USE_BACKEND=true, otherwise the mock.

import { STYLE_PRESETS } from '../data/styles'
import type { RenderRequest, RenderResult, RoomSpec } from '../types'
import * as mock from './mockApi'

const useBackend = import.meta.env.VITE_USE_BACKEND === 'true'

// Claude cannot read SVG, and the API limits image size, so normalise to a capped JPEG.
async function toJpegDataUrl(url: string, maxEdge = 1600): Promise<string> {
  const img = new Image()
  img.src = url
  await img.decode()
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.naturalWidth * scale)
  canvas.height = Math.round(img.naturalHeight * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser could not process the image.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.9)
}

async function readError(res: Response): Promise<string> {
  try {
    const body = await res.json()
    return body.error ?? res.statusText
  } catch {
    return res.statusText || `Request failed (${res.status})`
  }
}

export async function analyzeRoom(sourceUrl: string): Promise<RoomSpec> {
  if (!useBackend) return mock.analyzeRoom(sourceUrl)

  const image = await toJpegDataUrl(sourceUrl)
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image }),
  })
  if (!res.ok) throw new Error(await readError(res))
  return res.json()
}

export async function renderRoom(
  req: RenderRequest,
  onProgress: (message: string) => void,
): Promise<RenderResult> {
  if (!useBackend) return mock.renderRoom(req, onProgress)

  const image = await toJpegDataUrl(req.sourceUrl)
  const res = await fetch('/api/render', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image, spec: req.spec, style: req.style, instruction: req.instruction }),
  })
  if (!res.ok || !res.body) throw new Error(await readError(res))

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let result: RenderResult | undefined

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    let newline: number
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim()
      buffer = buffer.slice(newline + 1)
      if (!line) continue
      const message = JSON.parse(line)
      if (message.type === 'progress') onProgress(message.message)
      else if (message.type === 'result') result = message.result
      else if (message.type === 'error') throw new Error(message.message)
    }
  }

  if (!result) throw new Error('The server closed the connection before finishing.')

  if (result.isMockRender) {
    const preset = STYLE_PRESETS.find((p) => p.id === req.style.presetId)
    result.previewFilter = preset?.previewFilter
  }
  return result
}
