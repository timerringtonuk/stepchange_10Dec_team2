import { useEffect, useState } from 'react'
import { buildConcepts } from './concepts'
import { STORAGE_KEY, defaultProject, loadProject } from './defaults'
import type { Project } from './types'
import { BriefStep } from './components/BriefStep'
import { ConceptsStep } from './components/ConceptsStep'
import { FurnitureStep } from './components/FurnitureStep'
import { PhotoBase } from './components/PhotoBase'
import { PlanStep } from './components/PlanStep'
import { RoomStep } from './components/RoomStep'
import { StudioStep } from './components/StudioStep'

const STEPS = ['Room', 'Furniture', 'Brief', 'Concepts', 'Studio', 'Plan']

export default function App() {
  const [project, setProject] = useState<Project>(loadProject)
  const [step, setStep] = useState(0)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(project))
    } catch {
      // Storage can be full or blocked (private browsing). The project still works for this session.
    }
  }, [project])

  const update = (fn: (p: Project) => Project) => setProject(fn)

  const regenerate = () => {
    const concepts = buildConcepts(project.room, project.existing, project.brief)
    setProject((p) => ({ ...p, concepts, activeConceptId: concepts[0]?.id ?? null, excluded: [] }))
  }

  const goTo = (i: number) => {
    if (i === 3 && project.concepts.length === 0) regenerate()
    setStep(i)
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <a className="logo" href={import.meta.env.BASE_URL} aria-label="Roomwise home">
            <span className="logo-mark" aria-hidden="true" />
            Roomwise
          </a>
          <span className="badge badge-blue">Prototype · sample catalogue</span>
        </div>
      </header>

      <main className="main">
        <p className="guest-note">
          Guest project: saved in this browser only.{' '}
          <button
            className="link"
            onClick={() => {
              if (window.confirm('Clear this project and start again?')) {
                setProject(defaultProject())
                setStep(0)
              }
            }}
          >
            Start again
          </button>
        </p>

        <ol className="stepper" aria-label="Progress">
          {STEPS.map((label, i) => (
            <li key={label} className={`step ${i < step ? 'step-done' : i === step ? 'step-current' : 'step-todo'}`} aria-current={i === step ? 'step' : undefined}>
              <button className="step-btn" onClick={() => goTo(i)}>
                <span className="step-dot">{i < step ? '✓' : i + 1}</span>
                <span className="step-label">{label}</span>
              </button>
            </li>
          ))}
        </ol>

        {step > 0 && <PhotoBase project={project} />}
        {step === 0 && <RoomStep project={project} update={update} />}
        {step === 1 && <FurnitureStep project={project} update={update} />}
        {step === 2 && <BriefStep project={project} update={update} />}
        {step === 3 && (
          <ConceptsStep
            project={project}
            regenerate={regenerate}
            open={(id) => {
              setProject((p) => ({ ...p, activeConceptId: id }))
              setStep(4)
            }}
          />
        )}
        {step === 4 && <StudioStep project={project} update={update} />}
        {step === 5 && <PlanStep project={project} update={update} />}

        <div className="actions">
          <button className="btn btn-ghost" onClick={() => goTo(Math.max(0, step - 1))} disabled={step === 0}>
            Back
          </button>
          <button className="btn btn-primary" onClick={() => goTo(Math.min(STEPS.length - 1, step + 1))} disabled={step === STEPS.length - 1}>
            {step === 2 ? 'Generate concepts' : 'Next'}
          </button>
        </div>
      </main>

      <footer className="footer">Measurements and fit checks depend on what you enter. Product data is sample data in this prototype. Check key dimensions before buying.</footer>
    </div>
  )
}
