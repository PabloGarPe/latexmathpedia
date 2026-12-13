import { useId } from "react"
import { niceTicks } from "@/lib/tools/stats/discrete-form"
import { cn } from "@/lib/utils"

// Gráfico de una función y = f(x) en SVG propio, con el eje X marcado y puntos (las aproximaciones de un
// método numérico). Los tramos donde f no está definida se cortan, y la escala vertical se recorta a lo
// razonable para que una asíntota no aplaste el resto.

const W = 480
const H = 240
const M = { left: 36, right: 12, top: 12, bottom: 28 }
const INNER_W = W - M.left - M.right
const INNER_H = H - M.top - M.bottom
const STEPS = 240
const format = (value: number) => String(Number(value.toPrecision(4))).replace(".", ",")

export type ChartPoint = { x: number; y: number; highlight?: boolean }

export function FunctionChart({
  fn,
  domain,
  points,
  label,
  className,
}: {
  fn: (x: number) => number
  domain: [number, number]
  points: ChartPoint[]
  label: string
  className?: string
}) {
  const clipId = useId()
  const [from, to] = domain
  const samples = Array.from({ length: STEPS + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / STEPS
    return { x, y: fn(x) }
  })
  const finite = samples.filter((sample) => Number.isFinite(sample.y)).map((sample) => sample.y)

  // Rango vertical: de los percentiles 5 y 95 (con holgura), incluyendo siempre el 0 y los puntos.
  const sorted = [...finite].sort((a, b) => a - b)
  const quantile = (q: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] : 0)
  let low = Math.min(quantile(0.03), 0, ...points.map((point) => point.y).filter(Number.isFinite))
  let high = Math.max(quantile(0.97), 0, ...points.map((point) => point.y).filter(Number.isFinite))
  if (high - low < 1e-12) {
    low -= 1
    high += 1
  }
  const pad = (high - low) * 0.1
  low -= pad
  high += pad

  const x = (value: number) => M.left + ((value - from) / (to - from)) * INNER_W
  const y = (value: number) => M.top + (1 - (value - low) / (high - low)) * INNER_H

  // Camino con cortes donde la función no existe o se sale de la escala.
  let path = ""
  let drawing = false
  for (const sample of samples) {
    // Se descartan los valores muy fuera de escala (asíntotas); el resto se recorta con el marco.
    const visible = Number.isFinite(sample.y) && sample.y >= low - 2 * (high - low) && sample.y <= high + 2 * (high - low)
    if (!visible) {
      drawing = false
      continue
    }
    path += `${drawing ? "L" : "M"}${x(sample.x).toFixed(1)} ${y(sample.y).toFixed(1)} `
    drawing = true
  }

  const xTicks = niceTicks(from, to, 6)
  const yTicks = niceTicks(low, high, 5)
  const axisY = y(0)

  return (
    <figure className={cn("rounded-xl border bg-card p-3", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="h-auto w-full">
        <title>{label}</title>
        {yTicks.map((tick) => (
          <g key={`y${tick}`}>
            <line x1={M.left} x2={W - M.right} y1={y(tick)} y2={y(tick)} className="stroke-border/60" />
            <text x={M.left - 4} y={y(tick) + 4} textAnchor="end" className="fill-muted-foreground" fontSize="11">
              {format(tick)}
            </text>
          </g>
        ))}
        {xTicks.map((tick) => (
          <g key={`x${tick}`}>
            <line x1={x(tick)} x2={x(tick)} y1={M.top} y2={M.top + INNER_H} className="stroke-border/40" />
            <text x={x(tick)} y={H - 8} textAnchor="middle" className="fill-muted-foreground" fontSize="11">
              {format(tick)}
            </text>
          </g>
        ))}
        <line x1={M.left} x2={W - M.right} y1={axisY} y2={axisY} strokeWidth="1.5" className="stroke-muted-foreground" />
        {from <= 0 && to >= 0 && <line x1={x(0)} x2={x(0)} y1={M.top} y2={M.top + INNER_H} strokeWidth="1.5" className="stroke-muted-foreground" />}
        <clipPath id={clipId}>
          <rect x={M.left} y={M.top} width={INNER_W} height={INNER_H} />
        </clipPath>
        <path d={path} fill="none" strokeWidth="2" className="stroke-primary" clipPath={`url(#${clipId})`} />
        {points
          .filter((point) => point.x >= from && point.x <= to && Number.isFinite(point.y))
          .map((point, index) => (
            <circle
              key={index}
              cx={x(point.x)}
              cy={y(point.y)}
              r={point.highlight ? 5.5 : 3.5}
              className={point.highlight ? "fill-foreground stroke-background" : "fill-primary/60 stroke-background"}
              strokeWidth="1.5"
            />
          ))}
      </svg>
    </figure>
  )
}
