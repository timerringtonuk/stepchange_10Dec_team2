import type { RoomSpec, StyleChoice } from './types'

export interface GenerateRequest {
  image: string
  spec: RoomSpec
  style: StyleChoice
  prompt: string
  attempt: number
}

export interface GenerateResult {
  imageUrl: string
  isMockRender: boolean
}

// MOCK. Replace this function with a call to the approved image-generation model.
// It receives the source image plus the prompt and must return an image data URL.
export async function generateImage(req: GenerateRequest): Promise<GenerateResult> {
  await new Promise((resolve) => setTimeout(resolve, 1200))
  return { imageUrl: req.image, isMockRender: true }
}
