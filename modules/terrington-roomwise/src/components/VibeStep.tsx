import { useState } from 'react'
import { COLOUR_HEX, STYLES } from '../catalogue'
import { inferPalette } from '../palette'
import { MAX_STYLES } from '../profile'
import type { Project } from '../types'

interface Props {
  project: Project
  update: (fn: (p: Project) => Project) => void
}

export function VibeStep({ project, update }: Props) {
  const { brief } = project
  const [inferred, setInferred] = useState<{ colour: string; share: number }[] | null>(null)
  const [inspError, setInspError] = useState<string | null>(null)

  const setBrief = (patch: Partial<typeof brief>) =>
    update((p) => ({ ...p, brief: { ...p.brief, ...patch }, concepts: [], activeConceptId: null }))

  function toggleStyle(id: string) {
    const has = brief.styles.includes(id)
    if (!has && brief.styles.length >= MAX_STYLES) return
    const styles = has ? brief.styles.filter((s) => s !== id) : [...brief.styles, id]
    // Keep at least one style so concepts always have something to aim for.
    if (styles.length === 0) return
    setBrief({ styles, style: styles[0] })
  }

  const toggleColour = (name: string) =>
    setBrief({ colours: brief.colours.includes(name) ? brief.colours.filter((c) => c !== name) : [...brief.colours, name] })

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
      <h1>What's your vibe?</h1>
      <p className="lead">Pick up to {MAX_STYLES} styles you like. Your first pick is the main look; the others add variety.</p>

      <div className="style-grid" role="group" aria-label="Styles">
        {STYLES.map((s) => {
          const index = brief.styles.indexOf(s.id)
          const on = index >= 0
          return (
            <button key={s.id} aria-pressed={on} className={`style-card${on ? ' style-card-selected' : ''}`} onClick={() => toggleStyle(s.id)}>
              <strong>
                {s.name} {on && <span className="badge badge-sage">{index === 0 ? 'Main' : `#${index + 1}`}</span>}
              </strong>
              <span className="muted">{s.blurb}</span>
            </button>
          )
        })}
      </div>

      <h2>Colours you like</h2>
      <div className="chips" role="group" aria-label="Colours">
        {Object.entries(COLOUR_HEX).map(([name, hex]) => {
          const on = brief.colours.includes(name)
          return (
            <button key={name} aria-pressed={on} className={`colour-chip${on ? ' on' : ''}`} onClick={() => toggleColour(name)}>
              <span className="swatch" style={{ background: hex }} aria-hidden="true" />
              {name}
            </button>
          )
        })}
      </div>

      <h2>Got an inspiration image? (optional extra)</h2>
      <p className="muted">We read its main colours in your browser. The image isn't uploaded anywhere. Analysing style from inspiration boards is planned for a later version.</p>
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
              <button
                className="link"
                onClick={() => {
                  setBrief({ colours: inferred.map((c) => c.colour) })
                  setInferred(null)
                }}
              >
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
    </section>
  )
}
