import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { renderRoom } from '../api/client'
import type { RenderResult, RoomSpec, StyleChoice } from '../types'
import { CompareSlider } from './CompareSlider'
import { FidelityPanel } from './FidelityPanel'

interface Props {
  source: string
  spec: RoomSpec
  style: StyleChoice
  onBack: () => void
  onRestart: () => void
}

async function downloadRender(r: RenderResult) {
  const img = new Image()
  img.src = r.imageUrl
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth || 1600
  canvas.height = img.naturalHeight || 1000
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.filter = r.previewFilter ?? 'none'
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  canvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'roomrender.png'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  })
}

export function RenderStep({ source, spec, style, onBack, onRestart }: Props) {
  const [versions, setVersions] = useState<RenderResult[]>([])
  const [active, setActive] = useState(0)
  const [busy, setBusy] = useState(true)
  const [progress, setProgress] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [showDiffs, setShowDiffs] = useState(true)
  const [showPrompt, setShowPrompt] = useState(false)
  const [draft, setDraft] = useState('')
  const started = useRef(false)
  const count = useRef(0)
  const applied = useRef<string[]>([])

  const run = useCallback(
    async (instruction?: string) => {
      setBusy(true)
      setError(null)
      setProgress([])
      try {
        const result = await renderRoom(
          { sourceUrl: source, spec, style, instruction, previousInstructions: applied.current },
          (m) => setProgress((p) => [...p, m]),
        )
        if (instruction) applied.current = [...applied.current, instruction]
        setVersions((v) => [...v, result])
        setActive(count.current)
        count.current += 1
      } catch (e) {
        const detail = e instanceof Error ? `${e.message} ` : ''
        setError(`${detail}Your inputs are saved, so you can try again.`)
      } finally {
        setBusy(false)
      }
    },
    [source, spec, style],
  )

  useEffect(() => {
    if (started.current) return
    started.current = true
    run()
  }, [run])

  function send(e: FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if (!text || busy) return
    setDraft('')
    run(text)
  }

  const current = versions[active]

  return (
    <section className="card card-wide">
      <h1>Your render</h1>

      {busy && (
        <div className="progress" role="status" aria-live="polite">
          <div className="spinner" aria-hidden="true" />
          <ul>
            {progress.map((m, i) => (
              <li key={i} className={i === progress.length - 1 ? 'progress-now' : ''}>
                {m}
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && (
        <div className="error" role="alert">
          {error}{' '}
          <button className="link" onClick={() => run()}>
            Try again
          </button>
        </div>
      )}

      {current && (
        <>
          <div className="result-grid">
            <div>
              <CompareSlider
                sourceUrl={source}
                renderUrl={current.imageUrl}
                renderFilter={current.previewFilter}
                differences={current.fidelity.differences}
                showDifferences={showDiffs}
              />
              <div className="toolbar">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={showDiffs}
                    onChange={(e) => setShowDiffs(e.target.checked)}
                  />
                  Highlight differences
                </label>
                <button className="btn btn-secondary" onClick={() => downloadRender(current)}>
                  Download
                </button>
              </div>
            </div>
            <FidelityPanel report={current.fidelity} />
          </div>

          {current.note && (
            <p className="note" role="status">
              {current.note}
            </p>
          )}

          {versions.length > 1 && (
            <div className="versions" role="tablist" aria-label="Render versions">
              {versions.map((v, i) => (
                <button
                  key={v.id}
                  role="tab"
                  aria-selected={i === active}
                  className={`version${i === active ? ' version-active' : ''}`}
                  onClick={() => setActive(i)}
                >
                  {i === 0 ? 'Original render' : `Edit ${i}: ${v.instruction}`}
                </button>
              ))}
            </div>
          )}

          <form className="chat" onSubmit={send}>
            <label htmlFor="chat">Want a change? Tell us in plain words.</label>
            <div className="chat-row">
              <input
                id="chat"
                placeholder="e.g. make the sofa green, warmer lighting"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={busy}
              />
              <button className="btn btn-primary" disabled={busy || !draft.trim()}>
                Update render
              </button>
            </div>
          </form>

          <button className="link" onClick={() => setShowPrompt((s) => !s)}>
            {showPrompt ? 'Hide' : 'Show'} the prompt we used
          </button>
          {showPrompt && <pre className="prompt">{current.prompt}</pre>}
        </>
      )}

      <div className="actions">
        <button className="btn btn-ghost" onClick={onBack} disabled={busy}>
          Change style
        </button>
        <button className="btn btn-secondary" onClick={onRestart} disabled={busy}>
          Start a new room
        </button>
      </div>
    </section>
  )
}
