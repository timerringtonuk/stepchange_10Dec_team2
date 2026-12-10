// Runs the real segmentation model on a photo in Node and prints what the analysis finds.
// Usage: npm run test:photo -- path/to/photo.jpg [overlay-output.png]
import path from 'node:path'
import { RawImage, env, pipeline } from '@huggingface/transformers'
import { analysePhoto, drawOverlay } from '../src/analysis/analyse'
import { toSegments } from '../src/analysis/segments'

const file = process.argv[2]
if (!file) throw new Error('Pass a photo path')
const outPath = process.argv[3]

env.allowRemoteModels = false
env.allowLocalModels = true
env.localModelPath = path.resolve('public/models') + path.sep

const MAX_EDGE = 640
const seg = await pipeline('image-segmentation', 'Xenova/segformer-b0-finetuned-ade-512-512', { dtype: 'q8' })
let img = await RawImage.read(file)
const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height))
img = await img.resize(Math.round(img.width * scale), Math.round(img.height * scale))
// Note: RawImage.rgba() converts in place, so build RGBA by hand and leave `img` as 3-channel for the model.
const rgba = new Uint8ClampedArray(img.width * img.height * 4)
for (let i = 0, j = 0; i < img.data.length; i += img.channels, j += 4) {
  rgba[j] = img.data[i]
  rgba[j + 1] = img.data[i + 1]
  rgba[j + 2] = img.data[i + 2]
  rgba[j + 3] = 255
}

const t0 = Date.now()
const outputs = (await seg(img)) as unknown as Parameters<typeof toSegments>[0]
const segments = toSegments(outputs, img.width, img.height)
const analysis = analysePhoto(segments, img.width, img.height, rgba)
console.log(`analysed ${img.width}x${img.height} in ${Date.now() - t0} ms`)
console.log('room type :', analysis.roomType)
console.log('size      :', analysis.size.width, 'x', analysis.size.length, 'x', analysis.size.height, '\n            ', analysis.size.basis)
console.log('furniture :', analysis.existing.map((e) => `${e.name} [${e.category}]`).join(', ') || '(none)')
console.log('openings  :', analysis.openings.map((o) => `${o.kind} on ${o.wall} wall, offset ${o.offset}, ${o.width} m`).join('; ') || '(none)')
console.log('colours   :', analysis.colours.map((c) => `${c.colour} ${Math.round(c.share * 100)}%`).join(', '))
console.log('also seen :', analysis.noticed.join(', ') || '(nothing else)')

if (outPath) {
  const overlay = drawOverlay(rgba, segments, img.width, img.height)
  await new RawImage(overlay, img.width, img.height, 4).save(outPath)
  console.log('overlay saved to', outPath)
}
