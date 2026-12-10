import { COLOUR_HEX } from '../catalogue'
import type { Project } from '../types'

// Reminds people (on every step after the photo) what their choices are based on.
export function PhotoBase({ project }: { project: Project }) {
  const photo = project.photo
  if (!photo) return null
  return (
    <aside className="photo-base" aria-label="Based on your photo">
      <img src={photo.overlay} alt="Your photo with detected furniture highlighted" />
      <div>
        <strong>Based on your photo</strong>
        <p className="muted">
          {photo.roomType}
          {photo.found.length > 0 && ` · found ${photo.found.join(', ').toLowerCase()}`}
          {project.room.openings.some((o) => o.fromPhoto) && ' · windows/doors guessed from the photo'}
        </p>
        <div className="palette" aria-label="Colours from your photo">
          {photo.colours.map((c) => (
            <span key={c.colour} title={c.colour} style={{ background: COLOUR_HEX[c.colour] }} />
          ))}
        </div>
      </div>
    </aside>
  )
}
