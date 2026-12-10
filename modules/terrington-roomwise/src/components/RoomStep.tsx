import { useEffect, useMemo, useState } from 'react'
import { nid } from '../concepts'
import { wallLength } from '../logic'
import type { Opening, Project, Room, Wall } from '../types'
import { FloorPlan } from './FloorPlan'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']
const MAX_MB = 10
const MIN_PHOTOS = 1
const MAX_PHOTOS = 8
const WALLS: Wall[] = ['north', 'east', 'south', 'west']

const CHECKLIST = [
  'Stand in one corner so you can see as much of the room as possible',
  'Include the floor line, the ceiling line and at least two walls',
  'Switch lights on and avoid shooting into the window',
  'Hold your phone steady, landscape works best',
  'Optional: add more photos from other corners to improve the estimate',
]

interface Props {
  project: Project
  update: (fn: (p: Project) => Project) => void
}

export function RoomStep({ project, update }: Props) {
  const { room } = project
  const [photos, setPhotos] = useState<{ name: string; url: string }[]>([])
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [estimating, setEstimating] = useState(false)

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), [photos])

  function setRoom(fn: (r: Room) => Room) {
    update((p) => ({ ...p, room: fn(p.room), concepts: [], activeConceptId: null }))
  }

  function addPhotos(files: FileList | null) {
    if (!files) return
    const next = [...photos]
    const problems: string[] = []
    for (const f of Array.from(files)) {
      if (!ACCEPTED.includes(f.type)) problems.push(`${f.name}: unsupported file type (use JPG, PNG or WebP).`)
      else if (f.size > MAX_MB * 1024 * 1024) problems.push(`${f.name}: over ${MAX_MB} MB.`)
      else if (next.length >= MAX_PHOTOS) problems.push(`Only the first ${MAX_PHOTOS} photos are used.`)
      else next.push({ name: f.name, url: URL.createObjectURL(f) })
    }
    setPhotos(next)
    setPhotoError(problems.length ? problems.join(' ') : null)
  }

  function estimate() {
    const count = photos.length
    setEstimating(true)
    // SIMULATED: a real build would send the photos to a geometry-estimation service (PRD section 11).
    // The returned numbers are fixed; only the stated number of photos and the warning change.
    setTimeout(() => {
      setRoom((r) => ({
        ...r,
        width: 4.1,
        length: 3.5,
        height: 2.4,
        confidence: 'estimated',
        estimatedFrom: count,
      }))
      setEstimating(false)
    }, 1500)
  }

  const problems = useMemo(() => {
    const list: string[] = []
    for (const o of room.openings) {
      if (o.offset < 0 || o.width <= 0) list.push(`A ${o.kind} on the ${o.wall} wall has an invalid position or width.`)
      else if (o.offset + o.width > wallLength(room, o.wall) + 1e-6) list.push(`A ${o.kind} on the ${o.wall} wall runs past the end of the wall (${wallLength(room, o.wall).toFixed(2)} m).`)
    }
    return list
  }, [room])

  const num = (v: string) => (v === '' ? 0 : Number(v))
  const setDim = (key: 'width' | 'length' | 'height', v: string) =>
    setRoom((r) => ({ ...r, [key]: Math.max(0, num(v)), confidence: 'manual' }))
  const setOpening = (id: string, patch: Partial<Opening>) =>
    setRoom((r) => ({ ...r, openings: r.openings.map((o) => (o.id === id ? { ...o, ...patch } : o)), confidence: r.confidence === 'estimated' ? 'manual' : r.confidence }))

  const dimsValid = room.width >= 1 && room.width <= 20 && room.length >= 1 && room.length <= 20 && room.height >= 1.8 && room.height <= 5

  return (
    <section className="card">
      <h1>Your room</h1>
      <p className="lead">Take photos for an estimate, or just type your measurements. Your own measurements always win.</p>

      <div className="two-col">
        <div>
          <h2>1. Photos (optional)</h2>
          <ul className="checklist">
            {CHECKLIST.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <label className="btn btn-secondary file-btn">
            Add photos ({photos.length}/{MAX_PHOTOS})
            <input type="file" accept={ACCEPTED.join(',')} multiple hidden onChange={(e) => addPhotos(e.target.files)} />
          </label>
          {photoError && (
            <p className="error" role="alert">
              {photoError}
            </p>
          )}
          {photos.length > 0 && (
            <div className="thumbs">
              {photos.map((p) => (
                <img key={p.url} src={p.url} alt={p.name} />
              ))}
            </div>
          )}
          <div className="actions-inline">
            <button className="btn btn-primary" onClick={estimate} disabled={photos.length < MIN_PHOTOS || estimating}>
              {estimating ? 'Estimating…' : 'Estimate room from photos'}
            </button>
            {photos.length < MIN_PHOTOS && <span className="muted">Add a photo, or skip and type your measurements.</span>}
            {photos.length === 1 && <span className="muted">One photo works, but more photos give a better estimate.</span>}
          </div>
          <p className="muted">Photo estimates are simulated in this prototype.</p>
        </div>

        <div>
          <h2>2. Measurements</h2>
          <div className="badges">
            {room.confidence === 'estimated' && (
              <span className="badge badge-terracotta">
                Estimated from {room.estimatedFrom === 1 ? '1 photo' : `${room.estimatedFrom ?? 'your'} photos`}, please verify
              </span>
            )}
            {room.confidence === 'manual' && <span className="badge badge-blue">Entered by you</span>}
            {room.confidence === 'verified' && <span className="badge badge-sage">Verified by you</span>}
          </div>
          {room.confidence === 'estimated' && (
            <div className="note">
              {room.estimatedFrom === 1
                ? "These numbers come from a single photo, so they are a rough guess, especially for walls the photo didn't show. Please measure at least the longest wall with a tape, or add more photos. "
                : 'These numbers are a guess from photos. Measure the longest wall with a tape if you can. '}
              <button className="link" onClick={() => setRoom((r) => ({ ...r, confidence: 'verified' }))}>
                I've checked these measurements
              </button>
            </div>
          )}
          <div className="grid3">
            {(['width', 'length', 'height'] as const).map((k) => (
              <div className="field" key={k}>
                <label htmlFor={k}>{k[0].toUpperCase() + k.slice(1)} (m)</label>
                <input id={k} type="number" step="0.05" min="0" value={room[k]} onChange={(e) => setDim(k, e.target.value)} />
              </div>
            ))}
          </div>
          {!dimsValid && (
            <p className="error" role="alert">
              Enter a room between 1 and 20 m wide and long, and 1.8 to 5 m high.
            </p>
          )}

          <h3>Doors and windows</h3>
          <div className="openings">
            {room.openings.map((o) => (
              <div className="opening-row" key={o.id}>
                <select aria-label="Type" value={o.kind} onChange={(e) => setOpening(o.id, { kind: e.target.value as Opening['kind'] })}>
                  <option value="door">Door</option>
                  <option value="window">Window</option>
                </select>
                <select aria-label="Wall" value={o.wall} onChange={(e) => setOpening(o.id, { wall: e.target.value as Wall })}>
                  {WALLS.map((w) => (
                    <option key={w} value={w}>
                      {w} wall
                    </option>
                  ))}
                </select>
                <input aria-label="Distance from start of wall (m)" type="number" step="0.05" min="0" value={o.offset} onChange={(e) => setOpening(o.id, { offset: num(e.target.value) })} />
                <input aria-label="Width (m)" type="number" step="0.05" min="0.3" value={o.width} onChange={(e) => setOpening(o.id, { width: num(e.target.value) })} />
                <button className="icon-btn" aria-label="Remove opening" onClick={() => setRoom((r) => ({ ...r, openings: r.openings.filter((x) => x.id !== o.id) }))}>
                  ×
                </button>
              </div>
            ))}
          </div>
          <p className="muted">Columns: type, wall, distance from the start of the wall (m), width (m). North and south walls run west to east; east and west walls run north to south.</p>
          <button className="btn btn-secondary" onClick={() => setRoom((r) => ({ ...r, openings: [...r.openings, { id: nid('o'), kind: 'window', wall: 'east', offset: 0.5, width: 1 }] }))}>
            Add door or window
          </button>
          {problems.map((m) => (
            <p className="error" role="alert" key={m}>
              {m}
            </p>
          ))}
        </div>
      </div>

      <h2>Your room plan</h2>
      <FloorPlan room={room} />
      <p className="muted">Blue lines are windows, terracotta lines are doors. The plan updates as you type.</p>
    </section>
  )
}
