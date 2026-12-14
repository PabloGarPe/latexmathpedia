import { tickCount, ToolFigure } from "@/components/tools/tool-figure"
import { GROWTH_CURVES } from "@/lib/tools/algorithms/recurrence"
import { niceTicks } from "@/lib/tools/stats/discrete-form"

// Órdenes de crecimiento en el mismo gráfico: n en el eje horizontal y, en el vertical, log₁₀ del valor (cada
// marca es una potencia de 10), para que log n y 2ⁿ quepan a la vez. La recurrencia del usuario va destacada.
const M = { left: 52, right: 12, top: 12, bottom: 30 }
const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹"
const power = (exponent: number) => `10${[...String(exponent)].map((c) => SUPERSCRIPT[Number(c)] ?? c).join("")}`

const STROKES = ["stroke-sky-500", "stroke-emerald-500", "stroke-lime-500", "stroke-amber-500", "stroke-rose-500", "stroke-violet-500"]
const SWATCHES = ["bg-sky-500", "bg-emerald-500", "bg-lime-500", "bg-amber-500", "bg-rose-500", "bg-violet-500"]

export function GrowthChart({ maxN, recurrence, recurrenceLabel }: { maxN: number; recurrence: (n: number) => number; recurrenceLabel: string }) {
  const points = Array.from({ length: 160 }, (_, i) => 2 + ((maxN - 2) * i) / 159)
  const series = [
    ...GROWTH_CURVES.map((curve, i) => ({ label: curve.label, className: STROKES[i], swatch: SWATCHES[i], values: points.map((n) => curve.fn(n)), width: 1.75, dash: undefined as string | undefined })),
    { label: recurrenceLabel, className: "stroke-foreground", swatch: "bg-foreground", values: points.map(recurrence), width: 3, dash: "7 4" as string | undefined },
  ]
  const logs = series.flatMap((item) => item.values.map((value) => Math.log10(Math.max(value, 1e-9))))
  const top = Math.max(1, Math.ceil(Math.max(...logs)))
  const label = `Órdenes de crecimiento para n de 2 a ${maxN}, en escala logarítmica`
  return (
    <ToolFigure
      caption={
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {series.map((item) => (
            <li key={item.label} className="flex items-center gap-1.5">
              <span className={`inline-block h-1 w-4 rounded ${item.swatch}`} aria-hidden="true" />
              {item.label}
            </li>
          ))}
        </ul>
      }
    >
      {({ width, compact }) => {
        const H = compact ? 220 : 280
        const innerW = width - M.left - M.right
        const innerH = H - M.top - M.bottom
        const X = (n: number) => M.left + ((n - 2) / (maxN - 2)) * innerW
        const Y = (value: number) => M.top + (1 - Math.log10(Math.max(value, 1)) / top) * innerH
        const xTicks = niceTicks(2, maxN, tickCount(6, compact))
        const yTicks = niceTicks(0, top, Math.min(top + 1, tickCount(7, compact)))
        return (
          <svg width={width} height={H} role="img" aria-label={label} className="block max-w-full">
            <title>{label}</title>
            {yTicks.map((tick) => (
              <g key={`y${tick}`}>
                <line x1={M.left} x2={width - M.right} y1={M.top + (1 - tick / top) * innerH} y2={M.top + (1 - tick / top) * innerH} className="stroke-border/60" />
                <text x={M.left - 5} y={M.top + (1 - tick / top) * innerH + 4} textAnchor="end" fontSize="12" className="fill-muted-foreground">
                  {tick === 0 ? "1" : power(tick)}
                </text>
              </g>
            ))}
            {xTicks.map((tick) => (
              <g key={`x${tick}`}>
                <line x1={X(tick)} x2={X(tick)} y1={M.top} y2={M.top + innerH} className="stroke-border/40" />
                <text x={X(tick)} y={H - 10} textAnchor="middle" fontSize="12" className="fill-muted-foreground">
                  {tick}
                </text>
              </g>
            ))}
            {series.map((item) => (
              <path
                key={item.label}
                d={points.map((n, i) => `${i === 0 ? "M" : "L"}${X(n).toFixed(1)} ${Y(item.values[i]).toFixed(1)}`).join(" ")}
                fill="none"
                strokeWidth={item.width}
                strokeDasharray={item.dash}
                className={item.className}
              />
            ))}
          </svg>
        )
      }}
    </ToolFigure>
  )
}
