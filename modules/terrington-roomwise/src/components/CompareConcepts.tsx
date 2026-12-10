import { useState } from 'react'
import { CATEGORY_LABEL } from '../catalogue'
import { makeLookup } from '../concepts'
import { checkLayout, spend } from '../logic'
import type { Category, Concept, Project } from '../types'
import { FloorPlan } from './FloorPlan'

export function CompareConcepts({ project }: { project: Project }) {
  const [aIdx, setA] = useState(0)
  const [bIdx, setB] = useState(1)
  const lookup = makeLookup(project.existing)
  const a = project.concepts[aIdx]
  const b = project.concepts[bIdx]
  if (!a || !b) return null

  const byCategory = (c: Concept) => {
    const map = new Map<Category, { title: string; price: number }>()
    for (const pl of c.placements) {
      const prod = lookup(pl.productId)
      if (prod) map.set(prod.category, { title: prod.title, price: prod.price })
    }
    return map
  }
  const ma = byCategory(a)
  const mb = byCategory(b)
  const categories = [...new Set([...ma.keys(), ...mb.keys()])]
  const totalA = spend(a.placements, lookup).total
  const totalB = spend(b.placements, lookup).total
  const diff = totalB - totalA

  const column = (c: Concept, total: number, set: (n: number) => void, idx: number) => {
    const { status } = checkLayout(project.room, c.placements, lookup)
    return (
      <div className="compare-col">
        <label>
          <span className="muted">Concept</span>
          <select value={idx} onChange={(e) => set(Number(e.target.value))}>
            {project.concepts.map((x, i) => (
              <option key={x.id} value={i}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <FloorPlan room={project.room} placements={c.placements} lookup={lookup} status={status} />
        <p>
          <strong>£{total}</strong> of £{project.brief.budget}{' '}
          {total > project.brief.budget ? <span className="badge badge-terracotta">Over budget</span> : <span className="badge badge-sage">Within budget</span>}
        </p>
      </div>
    )
  }

  return (
    <div className="compare-block">
      <h2>Compare two concepts</h2>
      <div className="compare-cols">
        {column(a, totalA, setA, aIdx)}
        {column(b, totalB, setB, bIdx)}
      </div>

      <table className="table">
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col">{a.name}</th>
            <th scope="col">{b.name}</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((cat) => {
            const x = ma.get(cat)
            const y = mb.get(cat)
            const same = x?.title === y?.title
            return (
              <tr key={cat} className={same ? '' : 'differs'}>
                <th scope="row">{CATEGORY_LABEL[cat]}</th>
                <td>{x ? `${x.title}${x.price ? ` (£${x.price})` : ' (kept)'}` : 'None'}</td>
                <td>
                  {y ? `${y.title}${y.price ? ` (£${y.price})` : ' (kept)'}` : 'None'}
                  {!same && <span className="badge badge-blue diff-badge">Different</span>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p>
        {diff === 0 ? 'Both concepts cost the same.' : `${b.name} costs £${Math.abs(diff)} ${diff > 0 ? 'more' : 'less'} than ${a.name}.`}{' '}
        <span className="muted">Products only; delivery and tax not included.</span>
      </p>
    </div>
  )
}
