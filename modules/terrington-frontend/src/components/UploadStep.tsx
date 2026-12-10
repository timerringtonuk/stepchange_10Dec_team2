import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { analyzeRoom } from '../api/client'
import { SAMPLE_ROOM_URL } from '../sampleRoom'
import type { RoomSpec } from '../types'

const MAX_MB = 20
const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp']

interface Props {
  onAnalyzed: (url: string, spec: RoomSpec) => void
}

export function UploadStep({ onAnalyzed }: Props) {
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function accept(file: File | undefined) {
    if (!file) return
    if (!ACCEPTED.includes(file.type)) {
      setError('Please upload a PNG, JPG or WebP image.')
      return
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`That file is over ${MAX_MB} MB. Please choose a smaller image.`)
      return
    }
    setError(null)
    setPreview(URL.createObjectURL(file))
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      inputRef.current?.click()
    }
  }

  async function analyse() {
    if (!preview) return
    setBusy(true)
    setError(null)
    try {
      const spec = await analyzeRoom(preview)
      onAnalyzed(preview, spec)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'We could not analyse that image. Try another one.')
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <h1>Show us your room</h1>
      <p className="lead">
        Upload a screenshot from your room planner, or a photo of the room. We'll render it
        photorealistically and check the result still matches your plan.
      </p>

      {!preview ? (
        <>
          <div
            className={`dropzone${dragging ? ' dropzone-active' : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={onKey}
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              accept(e.dataTransfer.files[0])
            }}
          >
            <div className="dropzone-icon" aria-hidden="true">
              +
            </div>
            <strong>Drop an image here, or click to browse</strong>
            <span className="muted">PNG, JPG or WebP, up to {MAX_MB} MB</span>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED.join(',')}
              hidden
              onChange={(e) => accept(e.target.files?.[0])}
            />
          </div>
          <p className="center muted">
            No image to hand?{' '}
            <button className="link" onClick={() => setPreview(SAMPLE_ROOM_URL)}>
              Try the sample room
            </button>
          </p>
        </>
      ) : (
        <div className="upload-preview">
          <img src={preview} alt="Your uploaded room" />
          <div className="actions">
            <button className="btn btn-ghost" onClick={() => setPreview(null)} disabled={busy}>
              Choose a different image
            </button>
            <button className="btn btn-primary" onClick={analyse} disabled={busy}>
              {busy ? 'Analysing your room…' : 'Analyse room'}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
