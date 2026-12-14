"use client"

import { useId } from "react"
import { tickCount, ToolFigure } from "@/components/tools/tool-figure"
import { niceTicks } from "@/lib/tools/stats/discrete-form"

// Campo de direcciones de y′ = f(x, y) con las soluciones aproximadas encima. Sin `window`, el rango sale de
// las curvas; con él, es fijo y lo que se sale se recorta. `overlay` dibuja encima con las escalas del
// gráfico (un rectángulo, rectas verticales…).

const M = { left: 46, right: 12, top: 12, bottom: 28 }
const format = (value: number) => String(Number(value.toPrecision(4))).replace(".", ",")

// `legend: false`: no sale en la leyenda (las curvas de una familia, que comparten una entrada).
export type Curve = { label: string; points: { x: number; y: number }[]; dash?: string; className: string; markers?: boolean; legend?: boolean }

export type FieldScale = { x: (value: number) => number; y: (value: number) => number }

export function DirectionField({
  field,
  curves,
  label,
  window,
  overlay,
}: {
  field: (x: number, y: number) => number
  curves: Curve[]
  label: string
  window?: { x: [number, number]; y: [number, number] }
  overlay?: (scale: FieldScale) => React.ReactNode
}) {
  const clipId = useId()
  const xs = curves.flatMap((curve) => curve.points.map((point) => point.x))
  if (xs.length === 0 && !window) return null
  const from = window ? window.x[0] : Math.min(...xs)
  const to = window ? window.x[1] : Math.max(...xs)
  // Una solución que se dispara se corta: si no, aplastaría el resto del dibujo.
  const start = curves[0]?.points[0]?.y ?? 0
  const limit = window ? Infinity : 50 * Math.max(1, Math.abs(start), to - from)
  const shown = curves.map((curve) => {
    const cut = curve.points.findIndex((point) => !(Math.abs(point.y - start) <= limit))
    return { ...curve, points: cut < 0 ? curve.points : curve.points.slice(0, cut) }
  })
  const all = shown.flatMap((curve) => curve.points)
  if (all.length === 0 && !window) return null
  let low = window ? window.y[0] : Math.min(...all.map((point) => point.y))
  let high = window ? window.y[1] : Math.max(...all.map((point) => point.y))
  if (!window) {
    const pad = (high - low || Math.abs(high) || 1) * 0.2
    low -= pad
    high += pad
  }
  return (
    <ToolFigure
      caption={
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          {curves.filter((curve) => curve.legend !== false).map((curve) => (
            <span key={curve.label} className="flex items-center gap-1.5">
              <svg width="24" height="6" aria-hidden="true">
                <line x1="0" x2="24" y1="3" y2="3" strokeWidth="2" strokeDasharray={curve.dash} className={curve.className} />
              </svg>
              {curve.label}
            </span>
          ))}
        </span>
      }
    >
      {({ width: W, compact }) => {
        const H = compact ? 240 : 300
        const INNER_W = W - M.left - M.right
        const INNER_H = H - M.top - M.bottom
        const x = (value: number) => M.left + ((value - from) / (to - from || 1)) * INNER_W
        const y = (value: number) => M.top + (1 - (value - low) / (high - low)) * INNER_H

        // Cada segmento tiene la misma longitud en pantalla, con la pendiente pasada a píxeles.
        const COLUMNS = compact ? 14 : 22
        const ROWS = compact ? 10 : 14
        const length = Math.min(INNER_W / COLUMNS, INNER_H / ROWS) * 0.7
        const segments = []
        for (let i = 0; i < COLUMNS; i++) {
        for (let j = 0; j < ROWS; j++) {
          const at = from + ((i + 0.5) / COLUMNS) * (to - from)
          const height = low + ((j + 0.5) / ROWS) * (high - low)
          const slope = field(at, height)
          if (!Number.isFinite(slope)) continue
          const dx = INNER_W / (to - from || 1)
          const dy = -slope * (INNER_H / (high - low))
          const norm = Math.hypot(dx, dy)
          const [ux, uy] = [((dx / norm) * length) / 2, ((dy / norm) * length) / 2]
          segments.push(<line key={`${i}-${j}`} x1={x(at) - ux} y1={y(height) - uy} x2={x(at) + ux} y2={y(height) + uy} />)
        }
        }
        return (
          <svg width={W} height={H} role="img" aria-label={label} className="block max-w-full">
            <title>{label}</title>
            {niceTicks(low, high, tickCount(6, compact)).map((tick) => (
              <text key={`y${tick}`} x={M.left - 6} y={y(tick) + 4} textAnchor="end" className="fill-muted-foreground" fontSize="12">
                {format(tick)}
              </text>
            ))}
            {niceTicks(from, to, tickCount(7, compact)).map((tick) => (
              <text key={`x${tick}`} x={x(tick)} y={H - 8} textAnchor="middle" className="fill-muted-foreground" fontSize="12">
                {format(tick)}
              </text>
            ))}
            <rect x={M.left} y={M.top} width={INNER_W} height={INNER_H} fill="none" className="stroke-border" />
            <clipPath id={clipId}>
              <rect x={M.left} y={M.top} width={INNER_W} height={INNER_H} />
            </clipPath>
            <g className="stroke-muted-foreground/45">{segments}</g>
            <g clipPath={`url(#${clipId})`}>
            {overlay?.({ x, y })}
            {shown.map((curve, index) => (
              <g key={index}>
                <polyline
                  points={curve.points.map((point) => `${x(point.x).toFixed(1)},${y(point.y).toFixed(1)}`).join(" ")}
                  fill="none"
                  strokeWidth="2"
                  strokeDasharray={curve.dash}
                  className={curve.className}
                />
                {curve.markers && curve.points.length <= 60 && curve.points.map((point, index) => <circle key={index} cx={x(point.x)} cy={y(point.y)} r={2.5} className="fill-foreground" />)}
              </g>
            ))}
            </g>
          </svg>
        )
      }}
    </ToolFigure>
  )
}
