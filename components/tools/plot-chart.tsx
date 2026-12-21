"use client"

import { useId } from "react"
import { tickCount, ToolFigure } from "@/components/tools/tool-figure"
import { niceTicks } from "@/lib/tools/stats/discrete-form"

// Gráfico de varias series (líneas y puntos) en SVG propio, con ejes lineales o logarítmicos y zonas
// rectangulares de fondo (las regiones de estabilidad). En un eje logarítmico los valores ≤ 0 cortan la línea.

const M = { left: 52, right: 12, top: 12, bottom: 30 }

export type PlotSeries = {
  label: string
  points: { x: number; y: number }[]
  className: string
  dash?: string
  // Solo puntos, sin línea.
  dots?: boolean
  markers?: boolean
}

export type PlotRect = { x0: number; x1: number; y0: number; y1: number }

const format = (value: number) => String(Number(value.toPrecision(4))).replace(".", ",")
const SUPERSCRIPT: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" }
const power = (exponent: number) => `10${[...String(exponent)].map((c) => SUPERSCRIPT[c]).join("")}`

function logTicks(low: number, high: number, count: number): number[] {
  const step = Math.max(1, Math.ceil((high - low) / count))
  const ticks = []
  for (let e = Math.ceil(low / step) * step; e <= high; e += step) ticks.push(e)
  return ticks
}

export function PlotChart({
  series,
  label,
  xLog,
  yLog,
  window,
  rects,
  xLabel,
  height = 280,
  square,
}: {
  series: PlotSeries[]
  label: string
  xLog?: boolean
  yLog?: boolean
  // Límites fijos (en los datos, no en logaritmos).
  window?: { x?: [number, number]; y?: [number, number] }
  rects?: PlotRect[]
  xLabel?: string
  height?: number
  // Misma escala en los dos ejes (plano complejo).
  square?: boolean
}) {
  const clipId = useId()
  const tx = (value: number) => (xLog ? Math.log10(value) : value)
  const ty = (value: number) => (yLog ? Math.log10(value) : value)
  const valid = (point: { x: number; y: number }) => Number.isFinite(tx(point.x)) && Number.isFinite(ty(point.y))
  const all = series.flatMap((item) => item.points).filter(valid)
  if (all.length === 0 && !(window?.x && window?.y)) return null

  const range = (values: number[], fixed: [number, number] | undefined, log: boolean | undefined): [number, number] => {
    if (fixed) return log ? [Math.log10(fixed[0]), Math.log10(fixed[1])] : fixed
    let low = Math.min(...values)
    let high = Math.max(...values)
    if (high - low < 1e-12) {
      low -= 1
      high += 1
    }
    const pad = (high - low) * 0.05
    return [low - pad, high + pad]
  }
  const xRange = range(all.map((p) => tx(p.x)), window?.x, xLog)
  const yRange = range(all.map((p) => ty(p.y)), window?.y, yLog)

  return (
    <ToolFigure
      caption={
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          {series.map((item) => (
            <span key={item.label} className="flex items-center gap-1.5">
              <svg width="24" height="8" aria-hidden="true">
                {item.dots ? (
                  <circle cx="12" cy="4" r="3.5" className={item.className} />
                ) : (
                  <line x1="0" x2="24" y1="4" y2="4" strokeWidth="2" strokeDasharray={item.dash} className={item.className} />
                )}
              </svg>
              {item.label}
            </span>
          ))}
          {xLabel && <span>Eje horizontal: {xLabel}</span>}
        </span>
      }
    >
      {({ width: W, compact }) => {
        const H = compact ? Math.round(height * 0.82) : height
        const INNER_W = W - M.left - M.right
        const INNER_H = H - M.top - M.bottom
        // Copias: esta función se vuelve a llamar al cambiar el ancho y no puede ensanchar lo ya ensanchado.
        let [left, right] = xRange
        let [bottom, top] = yRange
        if (square) {
          // Se ensancha el eje que sobra para que una unidad mida lo mismo en los dos.
          const unit = Math.max((right - left) / INNER_W, (top - bottom) / INNER_H)
          const [cx, cy] = [(left + right) / 2, (bottom + top) / 2]
          ;[left, right] = [cx - (unit * INNER_W) / 2, cx + (unit * INNER_W) / 2]
          ;[bottom, top] = [cy - (unit * INNER_H) / 2, cy + (unit * INNER_H) / 2]
        }
        const x = (value: number) => M.left + ((value - left) / (right - left)) * INNER_W
        const y = (value: number) => M.top + (1 - (value - bottom) / (top - bottom)) * INNER_H
        const xTicks = xLog ? logTicks(left, right, tickCount(8, compact)) : niceTicks(left, right, tickCount(7, compact))
        const yTicks = yLog ? logTicks(bottom, top, tickCount(7, compact)) : niceTicks(bottom, top, tickCount(6, compact))

        const path = (points: PlotSeries["points"]) => {
          let text = ""
          let drawing = false
          for (const point of points) {
            const [px, py] = [tx(point.x), ty(point.y)]
            // Muy fuera del marco (una asíntota): se corta.
            if (!valid(point) || py > top + 3 * (top - bottom) || py < bottom - 3 * (top - bottom)) {
              drawing = false
              continue
            }
            text += `${drawing ? "L" : "M"}${x(px).toFixed(1)} ${y(py).toFixed(1)} `
            drawing = true
          }
          return text
        }

        return (
          <svg width={W} height={H} role="img" aria-label={label} className="block max-w-full">
            <title>{label}</title>
            <clipPath id={clipId}>
              <rect x={M.left} y={M.top} width={INNER_W} height={INNER_H} />
            </clipPath>
            {rects && (
              // Un solo trazado: con un rectángulo por tramo, los bordes solapados se verían a rayas.
              <path
                clipPath={`url(#${clipId})`}
                className="fill-primary/25"
                d={rects.map((rect) => `M${x(rect.x0).toFixed(2)} ${y(rect.y1).toFixed(2)}H${x(rect.x1).toFixed(2)}V${y(rect.y0).toFixed(2)}H${x(rect.x0).toFixed(2)}Z`).join("")}
              />
            )}
            {yTicks.map((tick) => (
              <g key={`y${tick}`}>
                <line x1={M.left} x2={W - M.right} y1={y(tick)} y2={y(tick)} className="stroke-border/60" />
                <text x={M.left - 6} y={y(tick) + 4} textAnchor="end" className="fill-muted-foreground" fontSize="12">
                  {yLog ? power(tick) : format(tick)}
                </text>
              </g>
            ))}
            {xTicks.map((tick) => (
              <g key={`x${tick}`}>
                <line x1={x(tick)} x2={x(tick)} y1={M.top} y2={M.top + INNER_H} className="stroke-border/40" />
                <text x={x(tick)} y={H - 10} textAnchor="middle" className="fill-muted-foreground" fontSize="12">
                  {xLog ? power(tick) : format(tick)}
                </text>
              </g>
            ))}
            {!xLog && left < 0 && right > 0 && <line x1={x(0)} x2={x(0)} y1={M.top} y2={M.top + INNER_H} strokeWidth="1.5" className="stroke-muted-foreground" />}
            {!yLog && bottom < 0 && top > 0 && <line x1={M.left} x2={W - M.right} y1={y(0)} y2={y(0)} strokeWidth="1.5" className="stroke-muted-foreground" />}
            <rect x={M.left} y={M.top} width={INNER_W} height={INNER_H} fill="none" className="stroke-border" />
            <g clipPath={`url(#${clipId})`}>
              {series.map((item) => (
                <g key={item.label}>
                  {!item.dots && <path d={path(item.points)} style={{ fill: "none" }} strokeWidth="2" strokeDasharray={item.dash} className={item.className} />}
                  {(item.dots || (item.markers && item.points.length <= 60)) &&
                    item.points.filter(valid).map((point, i) => <circle key={i} cx={x(tx(point.x))} cy={y(ty(point.y))} r={3.5} className={item.className} />)}
                </g>
              ))}
            </g>
          </svg>
        )
      }}
    </ToolFigure>
  )
}

// Estilos de las series, para que se distingan también sin color.
export const SERIES_STYLES = [
  { className: "stroke-primary fill-primary" },
  { className: "stroke-foreground fill-foreground", dash: "6 4" },
  { className: "stroke-emerald-600 fill-emerald-600", dash: "2 3" },
  { className: "stroke-amber-600 fill-amber-600", dash: "10 3 2 3" },
  { className: "stroke-rose-600 fill-rose-600" },
  { className: "stroke-sky-600 fill-sky-600", dash: "4 2" },
]
