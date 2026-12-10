import { STYLE_PRESETS } from '../data/styles'
import type { StyleChoice } from '../types'

interface Props {
  style: StyleChoice
  onChange: (style: StyleChoice) => void
  onBack: () => void
  onNext: () => void
}

export function StyleStep({ style, onChange, onBack, onNext }: Props) {
  return (
    <section className="card">
      <h1>Pick a style</h1>
      <p className="lead">Choose a look, then add any details in your own words.</p>

      <div className="style-grid" role="radiogroup" aria-label="Design style">
        {STYLE_PRESETS.map((p) => {
          const selected = p.id === style.presetId
          return (
            <button
              key={p.id}
              role="radio"
              aria-checked={selected}
              className={`style-card${selected ? ' style-card-selected' : ''}`}
              onClick={() => onChange({ ...style, presetId: p.id })}
            >
              <span className="swatches" aria-hidden="true">
                {p.swatches.map((c) => (
                  <span key={c} className="swatch" style={{ background: c }} />
                ))}
              </span>
              <strong>{p.name}</strong>
              <span className="muted">{p.description}</span>
            </button>
          )
        })}
      </div>

      <div className="field">
        <label htmlFor="notes">Anything else? (optional)</label>
        <textarea
          id="notes"
          rows={3}
          placeholder="e.g. warm evening light, oak floor, lots of plants"
          value={style.notes}
          onChange={(e) => onChange({ ...style, notes: e.target.value })}
        />
      </div>

      <div className="actions">
        <button className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <button className="btn btn-primary" onClick={onNext}>
          Render my room
        </button>
      </div>
    </section>
  )
}
