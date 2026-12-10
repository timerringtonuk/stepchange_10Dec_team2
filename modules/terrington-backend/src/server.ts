import express from 'express'
import type { Response } from 'express'
import { MODEL, analyzeRoom, claudeConfigured } from './claude'
import { HttpError, describeError } from './errors'
import { runRender } from './pipeline'
import type { RenderApiRequest } from './types'

const app = express()
app.use(express.json({ limit: '25mb' }))

function fail(res: Response, e: unknown) {
  const { status, message } = describeError(e)
  res.status(status).json({ error: message })
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, claude: claudeConfigured(), model: MODEL })
})

app.post('/api/analyze', async (req, res) => {
  try {
    const image: unknown = req.body?.image
    if (typeof image !== 'string') throw new HttpError(400, 'image is required.')
    res.json(await analyzeRoom(image))
  } catch (e) {
    fail(res, e)
  }
})

function parseRenderRequest(body: unknown): RenderApiRequest {
  const b = body as Partial<RenderApiRequest> | undefined
  if (
    !b ||
    typeof b.image !== 'string' ||
    !b.spec ||
    !Array.isArray(b.spec.items) ||
    !b.style ||
    typeof b.style.presetId !== 'string'
  ) {
    throw new HttpError(400, 'image, spec and style are required.')
  }
  return b as RenderApiRequest
}

// Streams newline-delimited JSON: {type:"progress"|"result"|"error", ...}
app.post('/api/render', async (req, res) => {
  let payload: RenderApiRequest
  try {
    payload = parseRenderRequest(req.body)
    if (!claudeConfigured()) {
      throw new HttpError(503, 'ANTHROPIC_API_KEY is not set on the backend.')
    }
  } catch (e) {
    fail(res, e)
    return
  }

  res.setHeader('Content-Type', 'application/x-ndjson')
  const send = (message: object) => res.write(`${JSON.stringify(message)}\n`)
  try {
    const result = await runRender(payload, (message) => send({ type: 'progress', message }))
    send({ type: 'result', result })
  } catch (e) {
    send({ type: 'error', message: describeError(e).message })
  }
  res.end()
})

const port = Number(process.env.PORT ?? 8787)
app.listen(port, () => {
  console.log(`RoomRender backend on http://localhost:${port} (model ${MODEL}, Claude ${claudeConfigured() ? 'configured' : 'NOT configured'})`)
})
