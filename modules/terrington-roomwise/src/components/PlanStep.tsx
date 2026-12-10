import { useState } from 'react'
import { CATEGORY_LABEL } from '../catalogue'
import { makeLookup } from '../concepts'
import { FIT_LABEL, checkLayout } from '../logic'
import type { Category, Project } from '../types'

const ESSENTIAL: Category[] = ['sofa', 'rug', 'coffee-table']

interface Props {
  project: Project
  update: (fn: (p: Project) => Project) => void
}

export function PlanStep({ project, update }: Props) {
  const [copied, setCopied] = useState(false)
  const lookup = makeLookup(project.existing)
  const concept = project.concepts.find((c) => c.id === project.activeConceptId)

  if (!concept) {
    return (
      <section className="card">
        <h1>Shopping plan</h1>
        <p className="lead">Open a concept in the studio first, then come back to build your shopping plan.</p>
      </section>
    )
  }

  const { status } = checkLayout(project.room, concept.placements, lookup)
  const rows = concept.placements.flatMap((pl) => {
    const prod = lookup(pl.productId)
    return prod && prod.price > 0 ? [{ pl, prod }] : []
  })
  const included = rows.filter((r) => !project.excluded.includes(r.pl.id))
  const total = included.reduce((s, r) => s + r.prod.price, 0)
  const questions = included.filter((r) => status[r.pl.id] !== 'fits')

  const summary = () =>
    [
      `Roomwise shopping plan: ${concept.name}`,
      `Room: ${project.room.width} x ${project.room.length} m (${project.room.confidence === 'estimated' ? 'ESTIMATED from photos, not verified' : 'measurements entered by you'})`,
      '',
      ...included.map((r) => `- ${CATEGORY_LABEL[r.prod.category]}: ${r.prod.title}, £${r.prod.price} at ${r.prod.retailer} (checked ${r.prod.checkedAt}) ${r.prod.url} [sample data]`),
      '',
      `Products total: £${total} of £${project.brief.budget} budget. Delivery and tax: not included, unknown.`,
      questions.length ? `Unresolved fit questions:\n${questions.map((r) => `- ${r.prod.title}: ${FIT_LABEL[status[r.pl.id]]}`).join('\n')}` : 'No unresolved fit questions on your measurements.',
      'Fit results depend on the measurements entered. Check key dimensions before buying.',
    ].join('\n')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary())
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt('Copy your plan:', summary())
    }
  }

  return (
    <section className="card card-wide printable">
      <h1>Shopping plan</h1>
      <p className="lead">
        {concept.name}. Untick anything you don't want to buy. All products here are <strong>sample data</strong> in this prototype; links go to placeholder pages.
      </p>

      <table className="table">
        <thead>
          <tr>
            <th scope="col">Buy</th>
            <th scope="col">Item</th>
            <th scope="col">Retailer</th>
            <th scope="col">Size</th>
            <th scope="col">Fit</th>
            <th scope="col">Price</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ pl, prod }) => (
            <tr key={pl.id}>
              <td>
                <input
                  type="checkbox"
                  aria-label={`Include ${prod.title}`}
                  checked={!project.excluded.includes(pl.id)}
                  onChange={() => update((p) => ({ ...p, excluded: p.excluded.includes(pl.id) ? p.excluded.filter((x) => x !== pl.id) : [...p.excluded, pl.id] }))}
                />
              </td>
              <td>
                <strong>{prod.title}</strong>
                <br />
                <span className="muted">
                  {CATEGORY_LABEL[prod.category]} · {ESSENTIAL.includes(prod.category) ? 'Essential' : 'Optional'}
                </span>
              </td>
              <td>
                {prod.retailer}
                <br />
                <a href={prod.url} target="_blank" rel="noreferrer">
                  View listing
                </a>
                <br />
                <span className="muted">Price checked {prod.checkedAt}</span>
              </td>
              <td>{prod.w !== null && prod.d !== null ? `${(prod.w * 100).toFixed(0)} × ${(prod.d * 100).toFixed(0)} cm` : 'Unknown'}</td>
              <td>
                <span className={`fit fit-${status[pl.id]}`}>{FIT_LABEL[status[pl.id]]}</span>
              </td>
              <td>£{prod.price}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="totals">
        <p>
          <strong>Products total: £{total}</strong> of £{project.brief.budget} budget{' '}
          {total > project.brief.budget ? <span className="badge badge-terracotta">Over budget</span> : <span className="badge badge-sage">Within budget</span>}
        </p>
        <p className="muted">Delivery and tax: not included (unknown). Check each retailer.</p>
      </div>

      <h2>Before you buy</h2>
      {project.room.confidence === 'estimated' && <p className="note">Your room measurements are estimated from photos. Measure the key walls before ordering.</p>}
      {questions.length === 0 ? (
        <p>No unresolved fit questions on your measurements.</p>
      ) : (
        <ul>
          {questions.map((r) => (
            <li key={r.pl.id}>
              {r.prod.title}: {FIT_LABEL[status[r.pl.id]]}
            </li>
          ))}
        </ul>
      )}

      <div className="actions no-print">
        <button className="btn btn-secondary" onClick={() => window.print()}>
          Print
        </button>
        <button className="btn btn-primary" onClick={copy}>
          {copied ? 'Copied' : 'Copy summary to share'}
        </button>
      </div>
    </section>
  )
}
