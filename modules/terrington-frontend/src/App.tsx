import { useState } from 'react'
import type { RoomSpec, StyleChoice } from './types'
import { Stepper } from './components/Stepper'
import { UploadStep } from './components/UploadStep'
import { ReviewStep } from './components/ReviewStep'
import { StyleStep } from './components/StyleStep'
import { RenderStep } from './components/RenderStep'

export default function App() {
  const [step, setStep] = useState(0)
  const [source, setSource] = useState<string | null>(null)
  const [spec, setSpec] = useState<RoomSpec | null>(null)
  const [style, setStyle] = useState<StyleChoice>({ presetId: 'scandinavian', notes: '' })
  const [runKey, setRunKey] = useState(0)

  function restart() {
    setStep(0)
    setSource(null)
    setSpec(null)
    setStyle({ presetId: 'scandinavian', notes: '' })
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <a className="logo" href={import.meta.env.BASE_URL} aria-label="RoomRender home">
            <span className="logo-mark" aria-hidden="true" />
            RoomRender
          </a>
          <span className="badge badge-blue">Prototype: renders are mocked</span>
        </div>
      </header>

      <main className="main">
        <Stepper current={step} />

        {step === 0 && (
          <UploadStep
            onAnalyzed={(url, s) => {
              setSource(url)
              setSpec(s)
              setStep(1)
            }}
          />
        )}

        {step === 1 && source && spec && (
          <ReviewStep
            source={source}
            spec={spec}
            onChange={setSpec}
            onBack={() => setStep(0)}
            onNext={() => setStep(2)}
          />
        )}

        {step === 2 && (
          <StyleStep
            style={style}
            onChange={setStyle}
            onBack={() => setStep(1)}
            onNext={() => {
              setRunKey((k) => k + 1)
              setStep(3)
            }}
          />
        )}

        {step === 3 && source && spec && (
          <RenderStep
            key={runKey}
            source={source}
            spec={spec}
            style={style}
            onBack={() => setStep(2)}
            onRestart={restart}
          />
        )}
      </main>

      <footer className="footer">
        Always check renders against your measured plan before buying or building.
      </footer>
    </div>
  )
}
