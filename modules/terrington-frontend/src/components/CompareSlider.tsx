import { useState } from 'react'
import type { FidelityDifference } from '../types'

interface Props {
  sourceUrl: string
  renderUrl: string
  renderFilter?: string
  differences: FidelityDifference[]
  showDifferences: boolean
}

export function CompareSlider({
  sourceUrl,
  renderUrl,
  renderFilter,
  differences,
  showDifferences,
}: Props) {
  const [pos, setPos] = useState(55)

  return (
    <div className="compare">
      <img className="compare-img" src={sourceUrl} alt="Original room" />
      <img
        className="compare-img compare-top"
        src={renderUrl}
        alt="Rendered room"
        style={{ filter: renderFilter, clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      />

      {showDifferences &&
        differences.map(
          (d, i) =>
            d.box && (
              <div
                key={d.id}
                className="diff-box"
                style={{
                  left: `${d.box.x}%`,
                  top: `${d.box.y}%`,
                  width: `${d.box.w}%`,
                  height: `${d.box.h}%`,
                }}
              >
                <span className="diff-num">{i + 1}</span>
              </div>
            ),
        )}

      <div className="compare-line" style={{ left: `${pos}%` }} aria-hidden="true">
        <span className="compare-knob">⇆</span>
      </div>
      <span className="compare-tag compare-tag-left">Render</span>
      <span className="compare-tag compare-tag-right">Original</span>

      <input
        className="compare-range"
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Slide to compare the render with the original"
      />
    </div>
  )
}
