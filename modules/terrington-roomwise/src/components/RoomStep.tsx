import { useMemo, useState } from 'react'
import { COLOUR_HEX } from '../catalogue'
import { nid } from '../concepts'
import { wallLength } from '../logic'
import type { Opening, Project, Room, Wall } from '../types'
import { FloorPlan } from './FloorPlan'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']
const MAX_MB = 10
const WALLS: Wall[] = ['north', 'east', 'south', 'west']

const TIPS = [
  'Stand in one corner so you can see as much of the room as possible',
  'Include the floor, the ceiling line and at least two walls',
  'Switch lights on and avoid shooting into the window',
  'Landscape works best',
]

interface Props {
  project: Project
  update: (fn: (p: Project) => Project) => void
}

export function RoomStep({ project, update }: Props) {
  const { room } = project
  const photo = project.photo
  const [busy, setBusy] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [showOriginal, setShowOriginal] = useState(false)

  function setRoom(fn: (r: Room) => Room) {
    update((p) => ({ ...p, room: fn(p.room), concepts: [], activeConceptId: null }))
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return
    setPhotoError(null)
    if (!ACCEPTED.includes(file.type)) {
      setPhotoError('Please choose a JPG, PNG or WebP photo.')
      return
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setPhotoError(`That photo is over ${MAX_MB} MB.`)
      return
    }
    setBusy('Starting…')
    try {
      const { analysePhotoFile } = await import('../analysis/segmenter')
      const { analysis, photoUrl, overlayUrl } = await analysePhotoFile(file, setBusy)
      update((p) => ({
        ...p,
        room: {
          width: analysis.size.width,
          length: analysis.size.length,
          height: analysis.size.height,
          openings: analysis.openings,
          confidence: 'estimated',
          estimatedFrom: 1,
        },
        existing: analysis.existing,
        brief: analysis.colours.length > 0 ? { ...p.brief, colours: analysis.colours.map((c) => c.colour) } : p.brief,
        concepts: [],
        activeConceptId: null,
        excluded: [],
        photo: {
          thumb: photoUrl,
          overlay: overlayUrl,
          roomType: analysis.roomType,
          sizeBasis: analysis.size.basis,
          found: analysis.existing.map((e) => e.name),
          noticed: analysis.noticed,
          colours: analysis.colours,
          analysedAt: new Date().toISOString(),
        },
      }))
    } catch (e) {
      console.error(e)
      const detail = e instanceof Error ? e.message : String(e)
      setPhotoError(`We could not analyse that photo in this browser (${detail}). You can still type your measurements below.`)
    } finally {
      setBusy(null)
    }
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
    setRoom((r) => ({
      ...r,
      openings: r.openings.map((o) => (o.id === id ? { ...o, ...patch, fromPhoto: false } : o)),
      confidence: r.confidence === 'estimated' ? 'manual' : r.confidence,
    }))

  const dimsValid = room.width >= 1 && room.width <= 20 && room.length >= 1 && room.length <= 20 && room.height >= 1.8 && room.height <= 5

  return (
    <section className="card">
      <h1>Show us your room</h1>
      <p className="lead">Measure the room and tell us where the doors and windows are. That's what keeps the fit checks honest. A photo is an optional extra.</p>

      {!photo && !busy && <p className="note">These are sample measurements. Replace them with your own, or add a photo for a rough starting point.</p>}

      <div className="two-col room-cols">
        <div>
          <h2>Optional extra: add a photo</h2>
          <ul className="checklist">
            {TIPS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <label className="btn btn-primary file-btn">
            {photo ? 'Analyse a different photo' : 'Add a photo'}
            <input type="file" accept={ACCEPTED.join(',')} hidden disabled={Boolean(busy)} onChange={(e) => onPhoto(e.target.files?.[0])} />
          </label>
          <p className="muted">Analysis runs in your browser. Your photo isn't uploaded anywhere.</p>
          {busy && (
            <div className="progress" role="status" aria-live="polite">
              <div className="spinner" aria-hidden="true" />
              <span>{busy}</span>
            </div>
          )}
          {photoError && (
            <p className="error" role="alert">
              {photoError}
            </p>
          )}

          {photo && !busy && (
            <div className="found">
              <img src={showOriginal ? photo.thumb : photo.overlay} alt={showOriginal ? 'Your photo' : 'Your photo with detected furniture highlighted'} />
              <button className="link" onClick={() => setShowOriginal((s) => !s)}>
                {showOriginal ? 'Show what we found' : 'Show original photo'}
              </button>
              <h3>What we found</h3>
              <ul className="found-list">
                <li>
                  <strong>Room:</strong> {photo.roomType}
                  {photo.roomType !== 'Living room' && <span className="muted"> (Roomwise's prototype is designed for living rooms, so results may be off)</span>}
                </li>
                <li>
                  <strong>Furniture:</strong> {photo.found.length > 0 ? photo.found.join(', ') : 'nothing clear enough to list'}
                </li>
                <li>
                  <strong>Windows and doors:</strong> {room.openings.filter((o) => o.fromPhoto).length > 0 ? `${room.openings.filter((o) => o.fromPhoto).length} found` : 'none found (add them below if you have any)'}
                </li>
                {photo.noticed.length > 0 && (
                  <li>
                    <strong>Also noticed:</strong> {photo.noticed.join(', ')}
                  </li>
                )}
                <li>
                  <strong>Colours:</strong>{' '}
                  {photo.colours.map((c) => (
                    <span key={c.colour} className="colour-inline">
                      <span className="swatch" style={{ background: COLOUR_HEX[c.colour] }} aria-hidden="true" />
                      {c.colour} {Math.round(c.share * 100)}%
                    </span>
                  ))}
                </li>
              </ul>
              <p className="muted">These are best guesses and will miss or mislabel some things. The next steps start from them, and you can correct anything.</p>
            </div>
          )}
        </div>

        <div>
          <h2>Measure your room</h2>
          <details className="guide" open={!photo}>
            <summary>How to measure (about 5 minutes)</summary>
            <ol>
              <li>Use a tape measure, or a phone measuring app. Measure at floor level, wall to wall, not over furniture.</li>
              <li>
                <strong>Width:</strong> the wall you'd look at from the doorway, side to side.
              </li>
              <li>
                <strong>Length:</strong> the other direction, doorway to the far wall.
              </li>
              <li>
                <strong>Height:</strong> floor to ceiling. Most rooms are about 2.4 m.
              </li>
              <li>
                For each door and window, measure its <strong>width</strong> and its <strong>distance from the start of the wall</strong> (west end for north and south walls, north end for east and west walls).
              </li>
              <li>Note anything that sticks out (radiators, chimney breasts, alcoves). You can add them as furniture later.</li>
              <li>Round to the nearest 5 cm. If you're unsure, measure twice.</li>
            </ol>
          </details>
          <div className="badges">
            {room.confidence === 'estimated' && <span className="badge badge-terracotta">Estimated from your photo, please verify</span>}
            {room.confidence === 'manual' && <span className="badge badge-blue">Entered by you</span>}
            {room.confidence === 'verified' && <span className="badge badge-sage">Verified by you</span>}
          </div>
          {room.confidence === 'estimated' && (
            <div className="note">
              {photo?.sizeBasis} This is a rough guess from a single photo. Please measure at least the longest wall with a tape.{' '}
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
          {room.openings.some((o) => o.fromPhoto) && <p className="note">Found in your photo. The wall and position are guesses, so please check them against the plan.</p>}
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
