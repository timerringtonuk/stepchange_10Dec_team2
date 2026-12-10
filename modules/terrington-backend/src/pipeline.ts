import { randomUUID } from 'node:crypto'
import { checkFidelity } from './claude'
import { generateImage } from './renderEngine'
import type { FidelityReport, RenderApiRequest, RenderResult, RoomSpec, StyleChoice } from './types'

const THRESHOLD = 0.85
const MAX_ATTEMPTS = 3

export function buildPrompt(spec: RoomSpec, style: StyleChoice, instruction?: string): string {
  return [
    `Photorealistic interior render of a ${spec.roomType.toLowerCase()}.`,
    `Style: ${style.presetId}${style.notes ? `. ${style.notes}` : ''}.`,
    'Keep the layout, proportions, windows and doors exactly as in the source image.',
    'Items that must be present:',
    ...spec.items.map((i) => `- ${i.label}`),
    `Materials: ${spec.materials.join(', ') || 'unspecified'}.`,
    `Lighting: ${spec.lighting || 'unspecified'}.`,
    instruction ? `Requested change: ${instruction}. Change only this.` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

export async function runRender(
  req: RenderApiRequest,
  onProgress: (message: string) => void,
): Promise<RenderResult> {
  onProgress('Building render prompt from room spec')
  const prompt = buildPrompt(req.spec, req.style, req.instruction)

  let best: { imageUrl: string; isMockRender: boolean; report: FidelityReport } | undefined

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    onProgress(`Generating render (attempt ${attempt})`)
    const generated = await generateImage({
      image: req.image,
      spec: req.spec,
      style: req.style,
      prompt,
      attempt,
    })

    onProgress('Checking fidelity against the original')
    const check = await checkFidelity(req.image, generated.imageUrl, req.spec)
    const report: FidelityReport = {
      score: check.score,
      threshold: THRESHOLD,
      attempts: attempt,
      differences: check.differences,
    }
    if (!best || report.score > best.report.score) {
      best = { ...generated, report: { ...report } }
    }
    best.report.attempts = attempt

    if (report.score >= THRESHOLD) break
    if (attempt < MAX_ATTEMPTS) {
      onProgress(
        `Fidelity ${Math.round(report.score * 100)}% is below the ${Math.round(THRESHOLD * 100)}% threshold. Retrying`,
      )
    }
  }

  // The loop always runs at least once.
  const final = best!
  return {
    id: randomUUID(),
    imageUrl: final.imageUrl,
    isMockRender: final.isMockRender,
    prompt,
    instruction: req.instruction,
    fidelity: final.report,
  }
}
