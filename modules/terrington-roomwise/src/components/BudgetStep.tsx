import { BUDGET, startingPrice } from '../profile'
import type { Project } from '../types'

interface Props {
  project: Project
  update: (fn: (p: Project) => Project) => void
}

const gbp = (n: number) => `£${n.toLocaleString('en-GB')}`

export function BudgetStep({ project, update }: Props) {
  const { budget } = project.brief
  const floor = startingPrice()
  const set = (value: number) =>
    update((p) => ({
      ...p,
      brief: { ...p.brief, budget: Math.min(BUDGET.max, Math.max(0, value)) },
      concepts: [],
      activeConceptId: null,
    }))

  return (
    <section className="card">
      <h1>What's your budget?</h1>
      <p className="lead">Roughly how much do you want to spend on furniture and furnishings for this room?</p>

      <p className="budget-figure" aria-live="polite">
        {gbp(budget)}
      </p>
      <input
        className="budget-slider"
        type="range"
        min={BUDGET.min}
        max={BUDGET.max}
        step={BUDGET.step}
        value={Math.min(Math.max(budget, BUDGET.min), BUDGET.max)}
        aria-label="Budget in pounds"
        aria-valuetext={gbp(budget)}
        onChange={(e) => set(Number(e.target.value))}
      />
      <div className="slider-scale" aria-hidden="true">
        <span>{gbp(BUDGET.min)}</span>
        <span>{gbp(BUDGET.max)}</span>
      </div>

      <div className="field">
        <label htmlFor="budget-exact">Or type an exact amount (£)</label>
        <input id="budget-exact" type="number" min="0" step="50" value={budget} onChange={(e) => set(Number(e.target.value))} />
      </div>

      {budget < floor ? (
        <p className="note" role="status">
          A full living room set (sofa, coffee table, rug, TV unit and lamp) starts at about <strong>{gbp(floor)}</strong> in our sample catalogue. At {gbp(budget)} we'll show the closest we can and clearly mark what goes over, or you can keep some of your own furniture on a later step.
        </p>
      ) : (
        <p className="muted">
          A full set of the essentials starts at about {gbp(floor)} in our sample catalogue, so {gbp(budget)} leaves room to choose.
        </p>
      )}
      <p className="muted">This prototype is built for budgets up to {gbp(BUDGET.max)}. Premium and bespoke sourcing is planned for a later version. Prices exclude delivery and tax.</p>
    </section>
  )
}
