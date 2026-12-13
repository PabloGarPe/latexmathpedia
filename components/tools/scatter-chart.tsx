import { niceTicks } from "@/lib/tools/stats/discrete-form"
import type { Point } from "@/lib/tools/stats/regression"

// Diagrama de dispersión con la recta de regresión (y, opcionalmente, el punto predicho).

const W = 480
const H = 300
const M = { left: 46, right: 14, top: 14, bottom: 30 }
const INNER_W = W - M.left - M.right
const INNER_H = H - M.top - M.bottom
const format = (value: number) => String(Number(value.toPrecision(4))).replace(".", ",")

function span(values: number[]): [number, number] {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = (max - min || Math.abs(max) || 1) * 0.06
  return [min - pad, max + pad]
}

export function ScatterChart({
  points,
  slope,
  intercept,
  prediction,
  label,
}: {
  points: Point[]
  slope: number
  intercept: number
  prediction: Point | null
  label: string
}) {
  const all = prediction ? [...points, prediction] : points
  const [minX, maxX] = span(all.map((point) => point.x))
  const [minY, maxY] = span([...all.map((point) => point.y), intercept + slope * minX, intercept + slope * maxX])
  const x = (value: number) => M.left + ((value - minX) / (maxX - minX)) * INNER_W
  const y = (value: number) => M.top + INNER_H - ((value - minY) / (maxY - minY)) * INNER_H
  return (
    <figure className="rounded-xl border bg-card p-3">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="h-auto w-full">
        <title>{label}</title>
        {niceTicks(minY, maxY, 6).map((tick) => (
          <g key={tick}>
            <line x1={M.left} x2={W - M.right} y1={y(tick)} y2={y(tick)} className="stroke-border/60" />
            <text x={M.left - 6} y={y(tick) + 4} textAnchor="end" className="fill-muted-foreground" fontSize="11">
              {format(tick)}
            </text>
          </g>
        ))}
        {niceTicks(minX, maxX, 7).map((tick) => (
          <g key={tick}>
            <line x1={x(tick)} x2={x(tick)} y1={M.top + INNER_H} y2={M.top + INNER_H + 4} className="stroke-muted-foreground/60" />
            <text x={x(tick)} y={H - 8} textAnchor="middle" className="fill-muted-foreground" fontSize="11">
              {format(tick)}
            </text>
          </g>
        ))}
        <line x1={M.left} x2={W - M.right} y1={M.top + INNER_H} y2={M.top + INNER_H} className="stroke-border" />
        <line x1={x(minX)} y1={y(intercept + slope * minX)} x2={x(maxX)} y2={y(intercept + slope * maxX)} strokeWidth="2" className="stroke-primary" />
        {points.map((point, index) => (
          <circle key={index} cx={x(point.x)} cy={y(point.y)} r={3.5} className="fill-foreground/70" />
        ))}
        {prediction && <circle cx={x(prediction.x)} cy={y(prediction.y)} r={5} strokeWidth="2" className="fill-background stroke-primary" />}
      </svg>
    </figure>
  )
}
