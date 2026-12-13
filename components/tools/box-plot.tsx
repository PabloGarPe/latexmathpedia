import { tickCount, ToolFigure } from "@/components/tools/tool-figure"
import { niceTicks } from "@/lib/tools/stats/discrete-form"
import type { boxPlot } from "@/lib/tools/stats/descriptive"

// Diagrama de caja horizontal: caja de Q₁ a Q₃ con la mediana, bigotes y atípicos como puntos.

const H = 100
const M = { left: 16, right: 16, bottom: 26 }
const MID = 34
const format = (value: number) => String(Number(value.toPrecision(4))).replace(".", ",")

export function BoxPlot({ box, label }: { box: ReturnType<typeof boxPlot>; label: string }) {
  const pad = (box.max - box.min || 1) * 0.04
  const from = box.min - pad
  const to = box.max + pad
  return (
    <ToolFigure caption={label} captionHidden>
      {({ width: W, compact }) => {
        const x = (value: number) => M.left + ((value - from) / (to - from)) * (W - M.left - M.right)
        return (
      <svg width={W} height={H} role="img" aria-label={label} className="block max-w-full">
        <title>{label}</title>
        <line x1={x(box.low)} x2={x(box.q1)} y1={MID} y2={MID} className="stroke-foreground/70" />
        <line x1={x(box.q3)} x2={x(box.high)} y1={MID} y2={MID} className="stroke-foreground/70" />
        {[box.low, box.high].map((value, index) => (
          <line key={index} x1={x(value)} x2={x(value)} y1={MID - 10} y2={MID + 10} className="stroke-foreground/70" />
        ))}
        <rect x={x(box.q1)} y={MID - 18} width={Math.max(x(box.q3) - x(box.q1), 1)} height={36} strokeWidth="1.5" className="fill-primary/35 stroke-primary" />
        <line x1={x(box.median)} x2={x(box.median)} y1={MID - 18} y2={MID + 18} strokeWidth="3" className="stroke-primary" />
        {box.outliers.map((value, index) => (
          <circle key={index} cx={x(value)} cy={MID} r={3.5} fill="none" strokeWidth="1.5" className="stroke-foreground/80" />
        ))}
        {niceTicks(from, to, tickCount(7, compact)).map((tick) => (
          <g key={tick}>
            <line x1={x(tick)} x2={x(tick)} y1={H - M.bottom} y2={H - M.bottom + 4} className="stroke-muted-foreground/60" />
            <text x={x(tick)} y={H - 8} textAnchor="middle" className="fill-muted-foreground" fontSize="12">
              {format(tick)}
            </text>
          </g>
        ))}
        <line x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} className="stroke-border" />
      </svg>
        )
      }}
    </ToolFigure>
  )
}
