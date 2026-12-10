import { WHO_OPTIONS } from '../profile'
import type { Project } from '../types'

interface Props {
  project: Project
  update: (fn: (p: Project) => Project) => void
}

export function WhoStep({ project, update }: Props) {
  const { who } = project.brief
  const toggle = (option: string) =>
    update((p) => ({
      ...p,
      brief: { ...p.brief, who: p.brief.who.includes(option) ? p.brief.who.filter((w) => w !== option) : [...p.brief.who, option] },
      concepts: [],
      activeConceptId: null,
    }))

  return (
    <section className="card">
      <h1>Who's it for?</h1>
      <p className="lead">Tell us a little about who will use the room, so the ideas fit your life. Pick everything that applies, or skip if you'd rather not say.</p>
      <div className="chips" role="group" aria-label="Who is it for">
        {WHO_OPTIONS.map((option) => (
          <button key={option} aria-pressed={who.includes(option)} className={`colour-chip${who.includes(option) ? ' on' : ''}`} onClick={() => toggle(option)}>
            {option}
          </button>
        ))}
      </div>
      <p className="muted">Your answers stay in this browser. They're used only to choose what to suggest.</p>
    </section>
  )
}
