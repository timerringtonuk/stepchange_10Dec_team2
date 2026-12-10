import { CATEGORY_LABEL } from '../catalogue'
import { makeLookup } from '../concepts'
import { checkLayout, spend } from '../logic'
import type { Project } from '../types'
import { CompareConcepts } from './CompareConcepts'

interface Props {
  project: Project
  regenerate: () => void
  open: (conceptId: string) => void
}

export function ConceptsStep({ project, regenerate, open }: Props) {
  const lookup = makeLookup(project.existing)
  const { budget } = project.brief

  if (project.concepts.length === 0) {
    return (
      <section className="card">
        <h1>Design concepts</h1>
        <p className="lead">Nothing generated yet. We'll build three concepts from your room, your kept furniture and your brief.</p>
        <button className="btn btn-primary" onClick={regenerate}>
          Generate concepts
        </button>
      </section>
    )
  }

  return (
    <section className="card card-wide">
      <h1>Design concepts</h1>
      <p className="lead">Three different takes on your room. Open one in the studio to move things around and check the fit.</p>
      <div className="concept-grid">
        {project.concepts.map((c) => {
          const total = spend(c.placements, lookup).total
          const over = total - budget
          const { status } = checkLayout(project.room, c.placements, lookup)
          const counts = Object.values(status).reduce<Record<string, number>>((acc, s) => ({ ...acc, [s]: (acc[s] ?? 0) + 1 }), {})
          return (
            <article className="concept" key={c.id}>
              <h2>{c.name}</h2>
              <div className="palette" aria-label="Palette">
                {c.palette.map((hex) => (
                  <span key={hex} style={{ background: hex }} />
                ))}
              </div>
              <p>{c.rationale}</p>
              <p className="price-line">
                <strong>£{total}</strong> of £{budget}{' '}
                {over > 0 ? <span className="badge badge-terracotta">Over budget by £{over}</span> : <span className="badge badge-sage">Within budget</span>}
              </p>
              {over > 0 && <p className="muted">This look costs more than your budget. Try the Best value concept, or raise the budget on the brief.</p>}
              <ul className="item-lines">
                {c.placements.map((pl) => {
                  const prod = lookup(pl.productId)
                  if (!prod) return null
                  return (
                    <li key={pl.id}>
                      <span>
                        <strong>{CATEGORY_LABEL[prod.category]}:</strong> {prod.title}
                      </span>
                      <span>{prod.price > 0 ? `£${prod.price}` : 'kept'}</span>
                    </li>
                  )
                })}
              </ul>
              <p className="muted">
                Fit: {counts.fits ?? 0} fit, {counts['likely-fits'] ?? 0} likely, {counts.check ?? 0} to check, {counts.conflict ?? 0} conflicts
              </p>
              <button className="btn btn-primary" onClick={() => open(c.id)}>
                Open in studio
              </button>
            </article>
          )
        })}
      </div>
      {project.concepts.length >= 2 && <CompareConcepts project={project} />}
      <div className="actions">
        <button className="btn btn-ghost" onClick={regenerate}>
          Regenerate concepts
        </button>
      </div>
    </section>
  )
}
