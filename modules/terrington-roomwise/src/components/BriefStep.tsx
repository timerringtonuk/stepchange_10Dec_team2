import { COLOUR_HEX, STYLES } from '../catalogue'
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
