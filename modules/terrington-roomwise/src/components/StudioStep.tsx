import { Suspense, lazy, useMemo, useState } from 'react'
import { CATEGORY_LABEL } from '../catalogue'
import { alternativesFor, makeLookup } from '../concepts'
import { FIT_LABEL, checkLayout, clampInside, spend } from '../logic'
import type { Concept, Placement, Project } from '../types'
import { FloorPlan } from './FloorPlan'

const Room3D = lazy(() => import('./Room3D'))

interface Props {
  project: Project
  update: (fn: (p: Project) => Project) => void
}

export function StudioStep({ project, update }: Props) {
  const [view, setView] = useState<'plan' | '3d'>('plan')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [history, setHistory] = useState<Placement[][]>([])
  const lookup = useMemo(() => makeLookup(project.existing), [project.existing])
  const concept = project.concepts.find((c) => c.id === project.activeConceptId)

  if (!concept) {
    return (
      <section className="card">
        <h1>Studio</h1>
        <p className="lead">Open a concept from the Concepts step to start editing the layout.</p>
      </section>
    )
  }

  const setPlacements = (fn: (pl: Placement[]) => Placement[]) =>
    update((p) => ({
      ...p,
      concepts: p.concepts.map((c): Concept => (c.id === concept.id ? { ...c, placements: fn(c.placements) } : c)),
    }))

  const snapshot = () => setHistory((h) => [...h.slice(-29), concept.placements])
  const undo = () => {
    const last = history[history.length - 1]
    if (!last) return
    setHistory((h) => h.slice(0, -1))
    setPlacements(() => last)
  }

  const { issues, status } = checkLayout(project.room, concept.placements, lookup)
  const total = spend(concept.placements, lookup).total
  const over = total - project.brief.budget
  const selected = concept.placements.find((pl) => pl.id === selectedId)
  const selectedProd = selected ? lookup(selected.productId) : undefined

  const move = (id: string, x: number, y: number) =>
    setPlacements((list) =>
      list.map((pl) => {
        if (pl.id !== id) return pl
        const prod = lookup(pl.productId)
        return prod ? clampInside({ ...pl, x, y }, prod, project.room) : pl
      }),
    )

  const rotate = () => {
    if (!selected || !selectedProd) return
    snapshot()
    setPlacements((list) =>
      list.map((pl) => (pl.id === selected.id ? clampInside({ ...pl, rot: pl.rot === 0 ? 90 : 0 }, selectedProd, project.room) : pl)),
    )
  }

  const swap = (productId: string) => {
    if (!selected) return
    const prod = lookup(productId)
    if (!prod) return
    snapshot()
    setPlacements((list) => list.map((pl) => (pl.id === selected.id ? clampInside({ ...pl, productId }, prod, project.room) : pl)))
  }

  const alternatives = selectedProd && !selectedProd.id.startsWith('kept:') ? alternativesFor(selectedProd.category).filter((p) => p.id !== selectedProd.id) : []

  return (
    <section className="card card-wide">
      <h1>Studio</h1>

      <div className="tabs" role="tablist" aria-label="Concepts">
        {project.concepts.map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={c.id === concept.id}
            className={`version${c.id === concept.id ? ' version-active' : ''}`}
            onClick={() => {
              setHistory([])
              setSelectedId(null)
              update((p) => ({ ...p, activeConceptId: c.id }))
            }}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="studio">
        <div>
          <div className="tabs" role="group" aria-label="View">
            <button className={`version${view === 'plan' ? ' version-active' : ''}`} aria-pressed={view === 'plan'} onClick={() => setView('plan')}>
              Plan view
            </button>
            <button className={`version${view === '3d' ? ' version-active' : ''}`} aria-pressed={view === '3d'} onClick={() => setView('3d')}>
              3D view
            </button>
          </div>
          {view === 'plan' ? (
            <>
              <FloorPlan
                room={project.room}
                placements={concept.placements}
                lookup={lookup}
                status={status}
                selectedId={selectedId}
                showDoorZones
                onSelect={setSelectedId}
                onMoveStart={snapshot}
                onMove={move}
              />
              <p className="muted">Drag items, or select one and use the arrow keys (hold Shift for bigger steps). The dashed area in front of a door must stay clear.</p>
            </>
          ) : (
            <>
              <Suspense fallback={<p className="muted">Loading 3D view…</p>}>
                <Room3D room={project.room} placements={concept.placements} lookup={lookup} status={status} />
              </Suspense>
              <p className="muted">
                Drag to orbit, scroll or pinch to zoom. The 3D view is read-only: switch to the plan view to move things. Item heights are typical values for each type, not measured, so treat the 3D view as indicative. Items outlined in terracotta have a fit problem.
              </p>
            </>
          )}
        </div>

        <aside className="inspector" aria-label="Item details">
          <p className="price-line">
            <strong>£{total}</strong> of £{project.brief.budget}{' '}
            {over > 0 ? <span className="badge badge-terracotta">Over by £{over}</span> : <span className="badge badge-sage">Within budget</span>}
          </p>
          <p className="muted">Products only. Delivery and tax not included.</p>
          <button className="btn btn-ghost" onClick={undo} disabled={history.length === 0}>
            Undo
          </button>

          {selected && selectedProd ? (
            <div className="inspect-card">
              <h2>{selectedProd.title}</h2>
              <p className="muted">
                {CATEGORY_LABEL[selectedProd.category]} · {selectedProd.retailer}
                {selectedProd.sample ? ' (sample data)' : ''}
              </p>
              <p>
                {selectedProd.w !== null && selectedProd.d !== null ? `${(selectedProd.w * 100).toFixed(0)} × ${(selectedProd.d * 100).toFixed(0)} cm` : 'Dimensions unknown'}
                {selectedProd.price > 0 && ` · £${selectedProd.price}`}
              </p>
              <p>
                <span className={`fit fit-${status[selected.id]}`}>{FIT_LABEL[status[selected.id]]}</span>
              </p>
              <button className="btn btn-secondary" onClick={rotate}>
                Rotate 90°
              </button>
              {alternatives.length > 0 && (
                <>
                  <h3>Swap for</h3>
                  <ul className="alt-list">
                    {alternatives.map((a) => {
                      const delta = a.price - selectedProd.price
                      return (
                        <li key={a.id}>
                          <button className="alt" onClick={() => swap(a.id)}>
                            <span>
                              {a.title}
                              <small>
                                {a.w !== null && a.d !== null ? ` ${(a.w * 100).toFixed(0)}×${(a.d * 100).toFixed(0)} cm` : ' no dimensions'}
                              </small>
                            </span>
                            <span>
                              £{a.price} ({delta >= 0 ? '+' : '−'}£{Math.abs(delta)})
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}
            </div>
          ) : (
            <p className="muted">Select an item on the plan to see its details, rotate it or swap it.</p>
          )}
        </aside>
      </div>

      <h2>Fit checks</h2>
      {issues.length === 0 ? (
        <p>
          <span className="badge badge-sage">No problems found</span> on your measurements.
        </p>
      ) : (
        <ul className="issues">
          {issues.map((i, n) => (
            <li key={n} className={`issue issue-${i.level}`}>
              <strong>{i.level === 'conflict' ? 'Problem' : i.level === 'warning' ? 'Check' : 'Note'}:</strong> {i.message}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
