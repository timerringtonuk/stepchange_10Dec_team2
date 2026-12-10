// Copies the ONNX Runtime WebAssembly files next to the app so the browser never needs a CDN.
import { cpSync, existsSync, mkdirSync } from 'node:fs'

const src = 'node_modules/onnxruntime-web/dist'
mkdirSync('public/ort', { recursive: true })
for (const f of ['ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm']) {
  if (!existsSync(`${src}/${f}`)) throw new Error(`Missing ${src}/${f}. Run npm install first.`)
  cpSync(`${src}/${f}`, `public/ort/${f}`)
}
console.log('Copied ONNX Runtime wasm files to public/ort')
