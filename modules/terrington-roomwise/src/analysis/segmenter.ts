// Browser side of photo analysis. Runs a small segmentation model (SegFormer-b0, ADE20K) fully in the browser.
// The model and the WebAssembly runtime are served from this app, so no photo or request leaves the device.
// Imported lazily so the model code only loads once someone adds a photo.

import { env, pipeline } from '@huggingface/transformers'
import { analysePhoto, drawOverlay, type PhotoAnalysis } from './analyse'
import { toSegments } from './segments'

const MODEL = 'Xenova/segformer-b0-finetuned-ade-512-512'
const MAX_EDGE = 640

type Segmenter = (input: string) => Promise<unknown>
let loading: Promise<Segmenter> | null = null

function loadModel(): Promise<Segmenter> {
  if (!loading) {
    loading = (async () => {
      const base = new URL(import.meta.env.BASE_URL, window.location.href).href
      env.allowRemoteModels = false
      env.allowLocalModels = true
      // Must be a plain path, not a full http(s) URL: for URLs the library skips its local-file check,
      // decides preprocessor_config.json is missing, and then fails with "this.processor is not a function".
      env.localModelPath = `${import.meta.env.BASE_URL}models/`
      const wasm = env.backends.onnx.wasm
      if (wasm) {
        wasm.wasmPaths = {
          mjs: `${base}ort/ort-wasm-simd-threaded.asyncify.mjs`,
          wasm: `${base}ort/ort-wasm-simd-threaded.asyncify.wasm`,
        }
        wasm.numThreads = 1
      }
      return (await pipeline('image-segmentation', MODEL, { dtype: 'q8', device: 'wasm' })) as unknown as Segmenter
    })()
    loading.catch(() => {
      loading = null
    })
  }
  return loading
}

export interface PhotoResult {
  analysis: PhotoAnalysis
  photoUrl: string
  overlayUrl: string
}

export async function analysePhotoFile(file: Blob, onStatus: (message: string) => void): Promise<PhotoResult> {
  const url = URL.createObjectURL(file)
  try {
    onStatus('Reading your photo…')
    const img = new Image()
    img.src = url
    await img.decode()

    const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.max(1, Math.round(img.naturalWidth * scale))
    const h = Math.max(1, Math.round(img.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('This browser cannot process images.')
    ctx.drawImage(img, 0, 0, w, h)
    const rgba = ctx.getImageData(0, 0, w, h).data
    const photoUrl = canvas.toDataURL('image/jpeg', 0.75)

    onStatus('Loading the analysis model (first time only, about 5 MB)…')
    const segmenter = await loadModel()

    onStatus('Finding furniture, windows and doors in your photo…')
    const outputs = (await segmenter(canvas.toDataURL('image/jpeg', 0.92))) as Parameters<typeof toSegments>[0]
    const segments = toSegments(outputs, w, h)

    onStatus('Working out room size, colours and layout…')
    const analysis = analysePhoto(segments, w, h, rgba)

    const overlay = drawOverlay(rgba, segments, w, h)
    ctx.putImageData(new ImageData(overlay, w, h), 0, 0)
    const overlayUrl = canvas.toDataURL('image/jpeg', 0.8)

    return { analysis, photoUrl, overlayUrl }
  } finally {
    URL.revokeObjectURL(url)
  }
}
