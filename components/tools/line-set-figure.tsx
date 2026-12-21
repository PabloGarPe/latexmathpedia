"use client"

import { ToolFigure } from "@/components/tools/tool-figure"
import { toNumber } from "@/lib/tools/algebra/fraction"
import { cutNumbers, isPointRun, runs, type LineSet } from "@/lib/tools/topology/real-line"

// Conjuntos de la recta real, uno por fila sobre el mismo eje: tramo grueso con extremo relleno si está dentro y
// hueco si no, y flecha cuando sigue hasta ±∞. La escala va por puntos de corte (a intervalos iguales) si están
// muy juntos o muy separados entre sí, para que {50} ∪ (100, ∞) se lea igual que (0, 1/100).

const ROW = 38
const M = { left: 14, right: 14, bottom: 26 }
const short = (value: number) => String(Number(value.toPrecision(4))).replace(".", ",").replace("-", "−")

export function LineSetFigure({ rows, caption }: { rows: { label: string; set: LineSet }[]; caption: string }) {
  const marks = [...new Set(rows.flatMap((row) => cutNumbers(row.set)))].sort((a, b) => a - b)
  if (marks.length === 0) marks.push(0)
  const gaps = marks.slice(1).map((mark, i) => mark - marks[i])
  const uneven = gaps.length > 0 && Math.max(...gaps) > 8 * Math.min(...gaps)
  const position = (value: number) => (uneven || marks.length === 1 ? marks.indexOf(value) : ((value - marks[0]) / (marks[marks.length - 1] - marks[0])) * (marks.length - 1))
  const height = rows.length * ROW + M.bottom
  return (
    <ToolFigure caption={uneven ? `${caption} Los puntos están a la misma distancia aunque no lo estén en la recta.` : caption}>
      {({ width }) => {
        const labelWidth = Math.max(...rows.map((row) => row.label.length * 6.6)) + 10
        const start = M.left + labelWidth
        const end = width - M.right
        const pad = (end - start) / (marks.length + 1)
        const x = (value: number) => start + pad + (marks.length === 1 ? 0 : (position(value) / (marks.length - 1)) * (end - start - 2 * pad)) + (marks.length === 1 ? (end - start) / 2 - pad : 0)
        const axis = rows.length * ROW + 4
        // Marcas que no se pisan.
        const shown = marks.reduce<number[]>((kept, mark) => (kept.length === 0 || x(mark) - x(kept[kept.length - 1]) > 30 ? [...kept, mark] : kept), [])
        return (
          <svg width={width} height={height} role="img" aria-label={caption}>
            {marks.map((mark) => (
              <line key={mark} x1={x(mark)} x2={x(mark)} y1={4} y2={axis} className="stroke-border" strokeDasharray="2 4" />
            ))}
            <line x1={start} x2={end} y1={axis} y2={axis} className="stroke-muted-foreground" />
            {shown.map((mark) => (
              <text key={mark} x={x(mark)} y={axis + 16} textAnchor="middle" className="fill-muted-foreground text-[12px] tabular-nums">
                {short(mark)}
              </text>
            ))}
            {rows.map((row, i) => {
              const y = i * ROW + ROW / 2
              const color = i === 0 ? "text-foreground" : "text-sky-600 dark:text-sky-400"
              return (
                <g key={row.label} className={color}>
                  <text x={M.left - 8} y={y + 4} className="fill-foreground text-[12px]">
                    {row.label}
                  </text>
                  <line x1={start} x2={end} y1={y} y2={y} className="stroke-border" />
                  {runs(row.set).map((run, k) => {
                    const from = run.low ? x(toNumber(run.low)) : start
                    const to = run.high ? x(toNumber(run.high)) : end
                    const dot = (at: number, inside: boolean, key: string) => <circle key={key} cx={at} cy={y} r={4.5} stroke="currentColor" strokeWidth={2} className={inside ? "fill-current" : "fill-card"} />
                    if (isPointRun(run)) return dot(from, true, `${k}`)
                    return (
                      <g key={k}>
                        <line x1={from} x2={to} y1={y} y2={y} stroke="currentColor" strokeWidth={4} />
                        {run.low ? dot(from, run.closedLow, "low") : <path d={`M${from + 8},${y - 6} L${from},${y} L${from + 8},${y + 6}`} fill="none" stroke="currentColor" strokeWidth={2} />}
                        {run.high ? dot(to, run.closedHigh, "high") : <path d={`M${to - 8},${y - 6} L${to},${y} L${to - 8},${y + 6}`} fill="none" stroke="currentColor" strokeWidth={2} />}
                      </g>
                    )
                  })}
                </g>
              )
            })}
          </svg>
        )
      }}
    </ToolFigure>
  )
}
