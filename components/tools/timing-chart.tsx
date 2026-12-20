"use client"

import { ToolFigure } from "@/components/tools/tool-figure"

export type TimingSignal = { label: string; values: (0 | 1 | "X")[] }

const ROW = 34
const TOP = 10
const LEFT = 56
const RIGHT = 8
const HIGH = 6
const LOW = 22

// Cronograma digital (como los de los apuntes): una fila por señal, un ciclo por columna, con el reloj arriba.
// `clock` pinta una señal más con un pulso por ciclo. Se dibuja al ancho real y la etiqueta de ciclo se omite si no cabe.
export function TimingChart({ signals, cycles, clock = true, label, caption }: { signals: TimingSignal[]; cycles: number; clock?: boolean; label: string; caption?: React.ReactNode }) {
  return (
    <ToolFigure caption={caption} captionHidden={false}>
      {({ width }) => <TimingSvg signals={signals} cycles={cycles} clock={clock} width={width} label={label} />}
    </ToolFigure>
  )
}

function TimingSvg({ signals, cycles, clock, width, label }: { signals: TimingSignal[]; cycles: number; clock: boolean; width: number; label: string }) {
  const rows = clock ? [{ label: "CLK", values: [] as (0 | 1 | "X")[] }, ...signals] : signals
  const unit = Math.max(14, (width - LEFT - RIGHT) / Math.max(cycles, 1))
  const height = TOP + rows.length * ROW + 22
  const x = (cycle: number) => LEFT + cycle * unit
  const showEvery = unit >= 26 ? 1 : unit >= 16 ? 2 : 4
  return (
    <svg width={Math.max(width, LEFT + RIGHT + unit * cycles)} height={height} role="img" aria-label={label} className="block max-w-full">
      <title>{label}</title>
      {Array.from({ length: cycles + 1 }, (_, i) => (
        <line key={i} x1={x(i)} x2={x(i)} y1={TOP} y2={TOP + rows.length * ROW} className="stroke-border" strokeDasharray="2 3" />
      ))}
      {rows.map((row, r) => {
        const y = TOP + r * ROW
        const hi = y + HIGH
        const lo = y + LOW
        let path = ""
        if (clock && r === 0) {
          for (let i = 0; i < cycles; i++) path += `${i === 0 ? "M" : "L"}${x(i)},${lo} L${x(i)},${hi} L${x(i + 0.5)},${hi} L${x(i + 0.5)},${lo} `
          path += `L${x(cycles)},${lo}`
        } else {
          row.values.forEach((value, i) => {
            const level = value === 1 ? hi : lo
            path += `${i === 0 ? "M" : "L"}${x(i)},${i === 0 ? level : row.values[i - 1] === 1 ? hi : lo} L${x(i)},${level} L${x(i + 1)},${level} `
          })
        }
        return (
          <g key={row.label}>
            <text x={LEFT - 8} y={y + 19} textAnchor="end" fontSize="12" className="fill-foreground font-mono">
              {row.label}
            </text>
            <path d={path} fill="none" strokeWidth="2" className={r === 0 && clock ? "stroke-muted-foreground" : "stroke-primary"} strokeLinejoin="round" />
            {row.values.map((value, i) =>
              value === "X" ? (
                <g key={i}>
                  <rect x={x(i) + 1} y={hi} width={unit - 2} height={LOW - HIGH} className="fill-destructive/15 stroke-destructive" strokeWidth="1" />
                  <text x={x(i) + unit / 2} y={y + 19} textAnchor="middle" fontSize="11" className="fill-destructive">
                    X
                  </text>
                </g>
              ) : null,
            )}
          </g>
        )
      })}
      {Array.from({ length: cycles }, (_, i) =>
        i % showEvery === 0 ? (
          <text key={i} x={x(i) + unit / 2} y={height - 6} textAnchor="middle" fontSize="11" className="fill-muted-foreground">
            {i + 1}
          </text>
        ) : null,
      )}
    </svg>
  )
}
