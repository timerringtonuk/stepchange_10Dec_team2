import { PRIORITY_OPTIONS, ROOM_TYPES, USE_OPTIONS, derivedPriorities } from '../profile'
import type { Project } from '../types'

interface Props {
  project: Project
  update: (fn: (p: Project) => Project) => void
}

export function RoomTypeStep({ project, update }: Props) {
  const { brief } = project
  const setBrief = (patch: Partial<typeof brief>) =>
    update((p) => ({ ...p, brief: { ...p.brief, ...patch }, concepts: [], activeConceptId: null }))
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const derived = derivedPriorities(brief)

  return (
    <section className="card">
      <h1>Where's the room?</h1>
      <p className="lead">Which room are you designing?</p>

      <div className="style-grid" role="radiogroup" aria-label="Room type">
        {ROOM_TYPES.map((r) => (
          <button
            key={r.name}
            role="radio"
            aria-checked={brief.roomType === r.name}
            aria-disabled={!r.available}
            disabled={!r.available}
            className={`style-card${brief.roomType === r.name ? ' style-card-selected' : ''}${r.available ? '' : ' style-card-disabled'}`}
            onClick={() => setBrief({ roomType: r.name })}
          >
            <strong>{r.name}</strong>
            <span className="muted">{r.available ? 'Available now' : 'Coming soon'}</span>
          </button>
        ))}
      </div>
      <p className="muted">The prototype only has furniture for living rooms so far. Other rooms are planned.</p>

      <h2>What will you use it for?</h2>
      <div className="chips" role="group" aria-label="Uses">
        {USE_OPTIONS.map((u) => (
          <button key={u} aria-pressed={brief.uses.includes(u)} className={`colour-chip${brief.uses.includes(u) ? ' on' : ''}`} onClick={() => setBrief({ uses: toggle(brief.uses, u) })}>
            {u}
          </button>
        ))}
      </div>

      <h2>What matters most?</h2>
      <div className="chips" role="group" aria-label="Priorities">
        {PRIORITY_OPTIONS.map((pr) => (
          <button key={pr} aria-pressed={brief.priorities.includes(pr)} className={`colour-chip${brief.priorities.includes(pr) ? ' on' : ''}`} onClick={() => setBrief({ priorities: toggle(brief.priorities, pr) })}>
            {pr}
          </button>
        ))}
      </div>

      {derived.length > 0 && (
        <div className="note">
          <strong>From your answers we'll also prioritise:</strong>
          <ul className="because">
            {derived.map((d) => (
              <li key={`${d.priority}-${d.because}`}>
                {d.priority} (because: {d.because})
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
