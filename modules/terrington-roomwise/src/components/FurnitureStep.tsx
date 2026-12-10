import { CATEGORY_LABEL } from '../catalogue'
import { nid } from '../concepts'
import type { Category, Disposition, ExistingItem, Project } from '../types'

interface Props {
  project: Project
  update: (fn: (p: Project) => Project) => void
}

const CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[]

export function FurnitureStep({ project, update }: Props) {
  // Typing a size means the user has measured it, so it stops being a "typical" value.
  const setItem = (id: string, patch: Partial<ExistingItem>) =>
    update((p) => ({
      ...p,
      existing: p.existing.map((e) => (e.id === id ? { ...e, ...patch, ...('w' in patch || 'd' in patch ? { assumedDims: false } : {}) } : e)),
      concepts: [],
      activeConceptId: null,
    }))
  const dim = (v: string) => (v === '' ? null : Math.max(0, Number(v)))

  return (
    <section className="card">
      <h1>What's in the room now?</h1>
      <p className="lead">
        Mark each piece to <strong>keep</strong>, <strong>replace</strong> or <strong>remove</strong>. Kept items stay in every design, so you don't buy what you already have.
      </p>

      {project.existing.length === 0 && <p className="muted">Nothing added yet. The room will be designed from scratch.</p>}

      <div className="rows">
        {project.existing.map((item) => {
          const unknown = item.w === null || item.d === null
          return (
            <div className="furn-row" key={item.id}>
              <input aria-label="Name" value={item.name} onChange={(e) => setItem(item.id, { name: e.target.value })} />
              <select aria-label="Type" value={item.category} onChange={(e) => setItem(item.id, { category: e.target.value as Category })}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABEL[c]}
                  </option>
                ))}
              </select>
              <input aria-label="Width (m)" type="number" step="0.05" min="0" placeholder="Width m" value={item.w ?? ''} onChange={(e) => setItem(item.id, { w: dim(e.target.value) })} />
              <input aria-label="Depth (m)" type="number" step="0.05" min="0" placeholder="Depth m" value={item.d ?? ''} onChange={(e) => setItem(item.id, { d: dim(e.target.value) })} />
              <select aria-label="What to do with it" value={item.disposition} onChange={(e) => setItem(item.id, { disposition: e.target.value as Disposition })}>
                <option value="keep">Keep</option>
                <option value="replace">Replace</option>
                <option value="remove">Remove</option>
              </select>
              <button className="icon-btn" aria-label={`Remove ${item.name} from the list`} onClick={() => update((p) => ({ ...p, existing: p.existing.filter((e) => e.id !== item.id), concepts: [], activeConceptId: null }))}>
                ×
              </button>
              {(item.fromPhoto || item.assumedDims || unknown) && (
                <p className="row-note">
                  {item.fromPhoto && 'Found in your photo. '}
                  {item.assumedDims && 'The size shown is typical for this kind of item, not a measurement. Measure it and type it in for an accurate fit check.'}
                  {unknown && "Dimensions unknown. We can place it but can't check that things fit around it. Measure it if you can."}
                </p>
              )}
            </div>
          )
        })}
      </div>

      <button
        className="btn btn-secondary"
        onClick={() =>
          update((p) => ({
            ...p,
            existing: [...p.existing, { id: nid('e'), name: 'New item', category: 'sofa', w: null, d: null, disposition: 'keep' }],
          }))
        }
      >
        Add an item
      </button>
      <p className="muted">Keep = stays in the design. Replace = we suggest a new one. Remove = leaves the room with no replacement.</p>
    </section>
  )
}
