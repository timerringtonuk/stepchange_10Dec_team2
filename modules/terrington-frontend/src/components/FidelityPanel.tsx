import type { FidelityReport } from '../types'

export function FidelityPanel({ report }: { report: FidelityReport }) {
  const pct = Math.round(report.score * 100)
  const ok = report.score >= report.threshold
  const major = report.differences.filter((d) => d.severity === 'major').length

  return (
    <aside className="fidelity" aria-label="Fidelity check">
      <div className="fidelity-head">
        <div className="score" aria-label={`Fidelity score ${pct} percent`}>
          {pct}
          <small>%</small>
        </div>
        <div>
          <strong>Fidelity to your original</strong>
          <div>
            <span className={`badge ${ok ? 'badge-sage' : 'badge-terracotta'}`}>
              {ok ? 'Faithful to your plan' : 'Check the differences'}
            </span>
          </div>
        </div>
      </div>

      <p className="muted">
        {report.attempts > 1
          ? `The first attempt scored below ${Math.round(report.threshold * 100)}%, so we re-rendered automatically (${report.attempts} attempts).`
          : 'Rendered on the first attempt.'}
      </p>

      {report.differences.length === 0 ? (
        <p>No differences detected.</p>
      ) : (
        <>
          <h3>
            {report.differences.length} difference{report.differences.length > 1 ? 's' : ''} found
            {major > 0 ? ` (${major} major)` : ''}
          </h3>
          <ol className="diff-list">
            {report.differences.map((d, i) => (
              <li key={d.id}>
                <span className="diff-num diff-num-inline">{i + 1}</span>
                <span>
                  {d.description}
                  <span className={`chip chip-${d.severity}`}>{d.severity}</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </aside>
  )
}
