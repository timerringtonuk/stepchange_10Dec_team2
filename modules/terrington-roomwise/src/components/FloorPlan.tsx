import { useRef } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { COLOUR_HEX } from '../catalogue'
import { DOOR_CLEARANCE, footprint, openingRect, round, type Lookup } from '../logic'
import type { FitStatus, Opening, Placement, Room } from '../types'

const CM = 100
const PAD = 30

interface Props {
  room: Room
  placements?: Placement[]
  lookup?: Lookup
  status?: Record<string, FitStatus>
  selectedId?: string | null
  showDoorZones?: boolean
  onSelect?: (id: string | null) => void
  onMoveStart?: () => void
  onMove?: (id: string, x: number, y: number) => void
}

function openingLine(o: Opening, room: Room) {
  const r = openingRect(o, room, 0)
  return { x1: r.x0 * CM, y1: r.y0 * CM, x2: r.x1 * CM, y2: r.y1 * CM }
}

export function FloorPlan({ room, placements = [], lookup, status = {}, selectedId, showDoorZones, onSelect, onMoveStart, onMove }: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null)
  const interactive = Boolean(onMove)

  function toMetres(e: PointerEvent) {
    const svg = svgRef.current!
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse())
    return { x: p.x / CM, y: p.y / CM }
  }

  function down(e: PointerEvent, pl: Placement) {
    if (!interactive) return
    e.stopPropagation()
    const m = toMetres(e)
    drag.current = { id: pl.id, dx: pl.x - m.x, dy: pl.y - m.y }
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    onSelect?.(pl.id)
    onMoveStart?.()
  }

  function move(e: PointerEvent) {
    if (!drag.current || !onMove) return
    const m = toMetres(e)
    onMove(drag.current.id, round(m.x + drag.current.dx, 0.05), round(m.y + drag.current.dy, 0.05))
  }

  function key(e: KeyboardEvent, pl: Placement) {
    if (!onMove) return
    const step = e.shiftKey ? 0.25 : 0.05
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const d = delta[e.key]
    if (!d) return
    e.preventDefault()
    onMoveStart?.()
    onMove(pl.id, round(pl.x + d[0], 0.05), round(pl.y + d[1], 0.05))
  }

  const ordered = [...placements].sort((a, b) => {
    const rug = (pl: Placement) => (lookup?.(pl.productId)?.category === 'rug' ? 0 : 1)
    return rug(a) - rug(b)
  })

  return (
    <svg
      ref={svgRef}
      className="plan"
      viewBox={`${-PAD} ${-PAD} ${room.width * CM + PAD * 2} ${room.length * CM + PAD * 2}`}
      role="img"
      aria-label={`Floor plan of a ${room.width} by ${room.length} metre room`}
      onPointerMove={move}
      onPointerUp={() => (drag.current = null)}
      onPointerDown={() => onSelect?.(null)}
    >
      <rect x={0} y={0} width={room.width * CM} height={room.length * CM} className="plan-floor" />

      {showDoorZones &&
        room.openings
          .filter((o) => o.kind === 'door')
          .map((o) => {
            const r = openingRect(o, room, DOOR_CLEARANCE)
            return <rect key={`z-${o.id}`} x={r.x0 * CM} y={r.y0 * CM} width={(r.x1 - r.x0) * CM} height={(r.y1 - r.y0) * CM} className="plan-zone" />
          })}

      {ordered.map((pl) => {
        const prod = lookup?.(pl.productId)
        if (!prod) return null
        const f = footprint(prod, pl.rot)
        const st = status[pl.id]
        const isRug = prod.category === 'rug'
        const selected = selectedId === pl.id
        const fill = COLOUR_HEX[prod.colour] ?? '#C9B8A7'
        return (
          <g
            key={pl.id}
            tabIndex={interactive ? 0 : -1}
            role={interactive ? 'button' : undefined}
            aria-label={`${prod.title}, ${st ? st.replace('-', ' ') : ''}. Use arrow keys to move.`}
            className={`plan-item ${st ?? ''} ${selected ? 'selected' : ''} ${isRug ? 'rug' : ''}`}
            onPointerDown={(e) => down(e, pl)}
            onKeyDown={(e) => key(e, pl)}
            onFocus={() => onSelect?.(pl.id)}
          >
            <rect
              x={(pl.x - f.w / 2) * CM}
              y={(pl.y - f.d / 2) * CM}
              width={f.w * CM}
              height={f.d * CM}
              rx={6}
              fill={fill}
              fillOpacity={isRug ? 0.45 : 0.9}
            />
            <text x={pl.x * CM} y={pl.y * CM} className="plan-label" textAnchor="middle" dominantBaseline="middle">
              {prod.category.replace('-', ' ')}
            </text>
          </g>
        )
      })}

      <rect x={0} y={0} width={room.width * CM} height={room.length * CM} className="plan-walls" />
      {room.openings.map((o) => {
        const l = openingLine(o, room)
        return <line key={o.id} {...l} className={o.kind === 'door' ? 'plan-door' : 'plan-window'} />
      })}

      <text x={(room.width * CM) / 2} y={-10} textAnchor="middle" className="plan-dim">
        {room.width.toFixed(2)} m
      </text>
      <text x={-10} y={(room.length * CM) / 2} textAnchor="middle" className="plan-dim" transform={`rotate(-90 -10 ${(room.length * CM) / 2})`}>
        {room.length.toFixed(2)} m
      </text>
    </svg>
  )
}
