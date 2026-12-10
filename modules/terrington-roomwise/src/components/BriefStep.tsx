import { useState } from 'react'
import { COLOUR_HEX, STYLES } from '../catalogue'
import { inferPalette } from '../palette'
import type { Brief, Project } from '../types'

interface Props {
  project: Project
  update: (fn: (p: Project) => Project) => void
}

const PRIORITIES = ['Storage', 'Seating', 'Space-saving', 'Cosy']

export function BriefStep({ project, update }: Props) {
  const { brief } = project
  const setBrief = (patch: Partial<Brief>) => update((p) => ({ ...p, brief: { ...p.brief, ...patch }, concepts: [], activeConceptId: null }))
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const [inferred, setInferred] = useState<{ colour: string; share: number }[] | null>(null)
  const [inspError, setInspError] = useState<string | null>(null)

  async function onInspiration(file: File | undefined) {
    if (!file) return
    setInferred(null)
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setInspError('Please choose a JPG, PNG or WebP image.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setInspError('That image is over 10 MB.')
      return
    }
    setInspError(null)
    const url = URL.createObjectURL(file)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 48
      canvas.height = 48
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('no canvas')
      ctx.drawImage(img, 0, 0, 48, 48)
      setInferred(inferPalette(ctx.getImageData(0, 0, 48, 48).data))
    } catch {
      setInspError('We could not read that image. Try another one.')
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  return (
    <section className="card">
      <h1>Your style and budget</h1>
      <p className="lead">This is a living room redesign. You can change any of this later without starting again.</p>

      <h2>Style</h2>
      <div className="style-grid" role="radiogroup" aria-label="Style">
        {STYLES.map((s) => (
          <button key={s.id} role="radio" aria-checked={brief.style === s.id} className={`style-card${brief.style === s.id ? ' style-card-selected' : ''}`} onClick={() => setBrief({ style: s.id })}>
            <strong>{s.name}</strong>
            <span className="muted">{s.blurb}</span>
          </button>
        ))}
      </div>

      <h2>Colours you like</h2>
      <div className="chips" role="group" aria-label="Colours">
        {Object.entries(COLOUR_HEX).map(([name, hex]) => {
          const on = brief.colours.includes(name)
          return (
            <button key={name} aria-pressed={on} className={`colour-chip${on ? ' on' : ''}`} onClick={() => setBrief({ colours: toggle(brief.colours, name) })}>
              <span className="swatch" style={{ background: hex }} aria-hidden="true" />
              {name}
            </button>
          )
        })}
      </div>

      <h2>Inspiration image (optional)</h2>
      <p className="muted">Upload a photo of a room you like. We read its main colours in your browser; the image is not uploaded anywhere.</p>
      <label className="btn btn-secondary file-btn">
        Choose an image
        <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => onInspiration(e.target.files?.[0])} />
      </label>
      {inspError && (
        <p className="error" role="alert">
          {inspError}
        </p>
      )}
      {inferred && (
        <div className="note" role="status">
          {inferred.length === 0 ? (
            'We could not find clear colours in that image. Pick colours above instead.'
          ) : (
            <>
              <strong>We found:</strong> {inferred.map((c) => `${c.colour} (${Math.round(c.share * 100)}%)`).join(', ')}.{' '}
              <button className="link" onClick={() => { setBrief({ colours: inferred.map((c) => c.colour) }); setInferred(null) }}>
                Use these colours
              </button>{' '}
              ·{' '}
              <button className="link" onClick={() => setInferred(null)}>
                Ignore
              </button>
            </>
          )}
        </div>
      )}

      <div className="two-col">
        <div className="field">
          <label htmlFor="budget">Budget ceiling (£, products only)</label>
          <input id="budget" type="number" min="0" step="50" value={brief.budget} onChange={(e) => setBrief({ budget: Math.max(0, Number(e.target.value)) })} />
          <p className="muted">Delivery and tax are shown separately when known.</p>
        </div>
        <div>
          <h2>Priorities</h2>
          <div className="chips" role="group" aria-label="Priorities">
            {PRIORITIES.map((pr) => (
              <button key={pr} aria-pressed={brief.priorities.includes(pr)} className={`colour-chip${brief.priorities.includes(pr) ? ' on' : ''}`} onClick={() => setBrief({ priorities: toggle(brief.priorities, pr) })}>
                {pr}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
