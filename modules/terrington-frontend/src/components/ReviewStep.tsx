import { useState } from 'react'
import { uid } from '../api/mockApi'
import type { RoomItemKind, RoomSpec } from '../types'

const KIND_LABELS: Record<RoomItemKind, string> = {
  furniture: 'Furniture',
  window: 'Window',
  door: 'Door',
  fixture: 'Fixture',
}

const ROOM_TYPES = ['Living room', 'Bedroom', 'Kitchen', 'Dining room', 'Bathroom', 'Home office']

interface Props {
  source: string
  spec: RoomSpec
  onChange: (spec: RoomSpec) => void
  onBack: () => void
  onNext: () => void
}

export function ReviewStep({ source, spec, onChange, onBack, onNext }: Props) {
  const [newLabel, setNewLabel] = useState('')
  const [newKind, setNewKind] = useState<RoomItemKind>('furniture')

  function updateLabel(id: string, label: string) {
    onChange({ ...spec, items: spec.items.map((i) => (i.id === id ? { ...i, label } : i)) })
  }

  function remove(id: string) {
    onChange({ ...spec, items: spec.items.filter((i) => i.id !== id) })
  }

  function add() {
    const label = newLabel.trim()
    if (!label) return
    onChange({ ...spec, items: [...spec.items, { id: uid(), kind: newKind, label }] })
    setNewLabel('')
  }

  const canContinue = spec.items.length > 0

  return (
    <section className="card">
      <h1>Here's what we found</h1>
      <p className="lead">
        Correct anything the AI got wrong. These items are what we'll check the render against.
      </p>

      <div className="two-col">
        <div>
          <img className="source-img" src={source} alt="Your room" />
          <div className="field">
            <label htmlFor="roomType">Room type</label>
            <select
              id="roomType"
              value={spec.roomType}
              onChange={(e) => onChange({ ...spec, roomType: e.target.value })}
            >
              {[...new Set([spec.roomType, ...ROOM_TYPES])].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="lighting">Lighting</label>
            <input
              id="lighting"
              value={spec.lighting}
              onChange={(e) => onChange({ ...spec, lighting: e.target.value })}
            />
          </div>
        </div>

        <div>
          <h2>Detected items ({spec.items.length})</h2>
          <ul className="item-list">
            {spec.items.map((item) => (
              <li key={item.id} className="item-row">
                <span className={`chip chip-${item.kind}`}>{KIND_LABELS[item.kind]}</span>
                <input
                  aria-label={`${KIND_LABELS[item.kind]} description`}
                  value={item.label}
                  onChange={(e) => updateLabel(item.id, e.target.value)}
                />
                <button
                  className="icon-btn"
                  onClick={() => remove(item.id)}
                  aria-label={`Remove ${item.label}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          {!canContinue && (
            <p className="error" role="alert">
              Nothing detected. Add at least one item to continue.
            </p>
          )}

          <div className="add-row">
            <select
              aria-label="Item type"
              value={newKind}
              onChange={(e) => setNewKind(e.target.value as RoomItemKind)}
            >
              {Object.entries(KIND_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <input
              placeholder="Add an item, e.g. bookshelf on back wall"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && add()}
            />
            <button className="btn btn-secondary" onClick={add}>
              Add
            </button>
          </div>
        </div>
      </div>

      <div className="actions">
        <button className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <button className="btn btn-primary" onClick={onNext} disabled={!canContinue}>
          Choose a style
        </button>
      </div>
    </section>
  )
}
