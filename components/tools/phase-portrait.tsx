"use client"

import { useId } from "react"
import { tickCount, ToolFigure } from "@/components/tools/tool-figure"
import { niceTicks } from "@/lib/tools/stats/discrete-form"
import type { Point, Window } from "@/lib/tools/ode/integrate"
import type { Segment } from "@/lib/tools/ode/phase"

// Retrato de fases de x′ = F(x, y), y′ = G(x, y): flechas del campo, órbitas (con una flecha que indica el
// sentido), rectas propias, nulclinas y puntos de equilibrio. Al pulsar el dibujo se llama a `onPick` con
// el punto, para trazar la órbita que pasa por él. Se dibuja al ancho real (`ToolFigure`), con la misma
// escala en los dos ejes si `equalAspect`.

const M = { left: 40, right: 12, top: 12, bottom: 28 }
const format = (value: number) => String(Number(value.toPrecision(4))).replace(".", ",")

// `className` pinta la línea (stroke-…) y `fillClassName`, la flecha y el punto de partida (fill-…).
export type PortraitOrbit = { points: Point[]; start: number; className: string; fillClassName: string; dash?: string; width?: number; marker?: boolean }
export type PortraitLine = { direction: [number, number]; through?: Point; className: string; dash?: string }
export type PortraitEquilibrium = Point & { filled: boolean; label?: string }

export function PhasePortrait({
  window,
  equalAspect,
  field,
  orbits,
  lines = [],
  nullclines = [],
  equilibria = [],
  onPick,
  label,
  caption,
}: {
  window: Window
  equalAspect?: boolean
  field: (x: number, y: number) => [number, number]
  orbits: PortraitOrbit[]
  lines?: PortraitLine[]
  nullclines?: { segments: Segment[]; className: string }[]
  equilibria?: PortraitEquilibrium[]
  onPick?: (point: Point) => void
  label: string
  caption: React.ReactNode
}) {
  const clipId = useId()
  const arrowId = useId()
  return (
    <ToolFigure caption={caption}>
      {({ width: W, compact }) => {
        const H = Math.min(compact ? 320 : 440, Math.max(260, W * 0.8))
        const innerW = W - M.left - M.right
        const innerH = H - M.top - M.bottom
        let [xa, xb] = window.x
        let [ya, yb] = window.y
        if (equalAspect) {
          // Misma escala en los dos ejes: se amplía el rango corto alrededor de su centro.
          const unit = Math.max((xb - xa) / innerW, (yb - ya) / innerH)
          const cx = (xa + xb) / 2
          const cy = (ya + yb) / 2
          ;[xa, xb] = [cx - (unit * innerW) / 2, cx + (unit * innerW) / 2]
          ;[ya, yb] = [cy - (unit * innerH) / 2, cy + (unit * innerH) / 2]
        }
        const x = (value: number) => M.left + ((value - xa) / (xb - xa)) * innerW
        const y = (value: number) => M.top + (1 - (value - ya) / (yb - ya)) * innerH

        // Flechas del campo, todas de la misma longitud en pantalla.
        const columns = compact ? 13 : 19
        const cell = innerW / columns
        const rows = Math.max(4, Math.round(innerH / cell))
        const arrows: React.ReactNode[] = []
        for (let i = 0; i < columns; i++)
          for (let j = 0; j < rows; j++) {
            const px = xa + ((i + 0.5) / columns) * (xb - xa)
            const py = ya + ((j + 0.5) / rows) * (yb - ya)
            const [u, v] = field(px, py)
            const dx = (u / (xb - xa)) * innerW
            const dy = (-v / (yb - ya)) * innerH
            const norm = Math.hypot(dx, dy)
            if (!Number.isFinite(norm) || norm === 0) continue
            const length = cell * 0.32
            const [ux, uy] = [(dx / norm) * length, (dy / norm) * length]
            arrows.push(<line key={`${i}-${j}`} x1={x(px) - ux} y1={y(py) - uy} x2={x(px) + ux} y2={y(py) + uy} markerEnd={`url(#${arrowId})`} />)
          }

        const path = (points: Point[]) => points.map((point, i) => `${i ? "L" : "M"}${x(point.x).toFixed(1)} ${y(point.y).toFixed(1)}`).join(" ")

        // Flecha de sentido sobre la órbita, un poco después del punto de partida.
        const heading = (orbit: PortraitOrbit) => {
          const from = orbit.points[Math.min(orbit.points.length - 2, orbit.start + 6)]
          const to = orbit.points[Math.min(orbit.points.length - 1, orbit.start + 7)]
          if (!from || !to) return null
          const angle = (Math.atan2(y(to.y) - y(from.y), x(to.x) - x(from.x)) * 180) / Math.PI
          if (!Number.isFinite(angle) || (from.x === to.x && from.y === to.y)) return null
          return <path d="M-5 -4 L4 0 L-5 4 Z" transform={`translate(${x(to.x).toFixed(1)} ${y(to.y).toFixed(1)}) rotate(${angle.toFixed(1)})`} className={orbit.fillClassName} />
        }

        const pick = (event: React.MouseEvent<SVGSVGElement>) => {
          if (!onPick) return
          const box = event.currentTarget.getBoundingClientRect()
          const px = event.clientX - box.left
          const py = event.clientY - box.top
          if (px < M.left || px > M.left + innerW || py < M.top || py > M.top + innerH) return
          onPick({ x: xa + ((px - M.left) / innerW) * (xb - xa), y: ya + (1 - (py - M.top) / innerH) * (yb - ya) })
        }

        const far = 4 * Math.max(xb - xa, yb - ya)
        return (
          <svg width={W} height={H} role="img" aria-label={label} onClick={pick} className={onPick ? "block max-w-full cursor-crosshair" : "block max-w-full"}>
            <title>{label}</title>
            <defs>
              <marker id={arrowId} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 Z" className="fill-muted-foreground/60" />
              </marker>
              <clipPath id={clipId}>
                <rect x={M.left} y={M.top} width={innerW} height={innerH} />
              </clipPath>
            </defs>
            {niceTicks(ya, yb, tickCount(6, compact)).map((tick) => (
              <text key={`y${tick}`} x={M.left - 5} y={y(tick) + 4} textAnchor="end" className="fill-muted-foreground" fontSize="12">
                {format(tick)}
              </text>
            ))}
            {niceTicks(xa, xb, tickCount(7, compact)).map((tick) => (
              <text key={`x${tick}`} x={x(tick)} y={H - 8} textAnchor="middle" className="fill-muted-foreground" fontSize="12">
                {format(tick)}
              </text>
            ))}
            <rect x={M.left} y={M.top} width={innerW} height={innerH} fill="none" className="stroke-border" />
            <g clipPath={`url(#${clipId})`}>
              {xa <= 0 && xb >= 0 && <line x1={x(0)} x2={x(0)} y1={M.top} y2={M.top + innerH} className="stroke-border" />}
              {ya <= 0 && yb >= 0 && <line x1={M.left} x2={M.left + innerW} y1={y(0)} y2={y(0)} className="stroke-border" />}
              <g className="stroke-muted-foreground/40" strokeWidth="1.2">
                {arrows}
              </g>
              {nullclines.map((set, k) => (
                <g key={k} className={set.className} strokeWidth="1.5" strokeDasharray="5 4">
                  {set.segments.map(([x1, y1, x2, y2], i) => (
                    <line key={i} x1={x(x1)} y1={y(y1)} x2={x(x2)} y2={y(y2)} />
                  ))}
                </g>
              ))}
              {lines.map((line, i) => {
                const through = line.through ?? { x: 0, y: 0 }
                const norm = Math.hypot(...line.direction) || 1
                const [dx, dy] = [(line.direction[0] / norm) * far, (line.direction[1] / norm) * far]
                return <line key={i} x1={x(through.x - dx)} y1={y(through.y - dy)} x2={x(through.x + dx)} y2={y(through.y + dy)} strokeWidth="2" strokeDasharray={line.dash} className={line.className} />
              })}
              {orbits.map((orbit, i) => (
                <g key={i}>
                  <path d={path(orbit.points)} fill="none" strokeWidth={orbit.width ?? 1.6} strokeDasharray={orbit.dash} className={orbit.className} />
                  {heading(orbit)}
                  {orbit.marker && <circle cx={x(orbit.points[orbit.start].x)} cy={y(orbit.points[orbit.start].y)} r={3} className={orbit.fillClassName} />}
                </g>
              ))}
              {equilibria.map((point, i) => (
                <circle key={i} cx={x(point.x)} cy={y(point.y)} r={4.5} strokeWidth="1.8" className={point.filled ? "fill-foreground stroke-background" : "fill-background stroke-foreground"} />
              ))}
            </g>
          </svg>
        )
      }}
    </ToolFigure>
  )
}
