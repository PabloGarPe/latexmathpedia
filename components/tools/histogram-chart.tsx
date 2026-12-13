import { tickCount, ToolFigure } from "@/components/tools/tool-figure"
import { niceTicks } from "@/lib/tools/stats/discrete-form"
import type { Bin } from "@/lib/tools/stats/descriptive"

// Histograma en SVG propio: clases de igual anchura, así que la altura es la frecuencia.

const M = { left: 34, right: 12, top: 14, bottom: 30 }
const format = (value: number) => String(Number(value.toPrecision(4))).replace(".", ",")

export function HistogramChart({ bins, label }: { bins: Bin[]; label: string }) {
  if (bins.length === 0) return null
  const from = bins[0].from
  const to = bins[bins.length - 1].to
  const top = Math.max(...bins.map((bin) => bin.count))
  return (
    <ToolFigure caption={label} captionHidden>
      {({ width: W, compact }) => {
        const H = compact ? 180 : 220
        const INNER_W = W - M.left - M.right
        const INNER_H = H - M.top - M.bottom
        const x = (value: number) => M.left + ((value - from) / (to - from)) * INNER_W
        const y = (count: number) => M.top + INNER_H - (count / top) * INNER_H
        const counts = niceTicks(0, top, tickCount(5, compact)).filter(Number.isInteger)
        return (
      <svg width={W} height={H} role="img" aria-label={label} className="block max-w-full">
        <title>{label}</title>
        {counts.map((count) => (
          <g key={count}>
            <line x1={M.left} x2={W - M.right} y1={y(count)} y2={y(count)} className="stroke-border/60" />
            <text x={M.left - 6} y={y(count) + 4} textAnchor="end" className="fill-muted-foreground" fontSize="12">
              {count}
            </text>
          </g>
        ))}
        {bins.map((bin) => (
          <rect key={bin.from} x={x(bin.from)} y={y(bin.count)} width={x(bin.to) - x(bin.from)} height={M.top + INNER_H - y(bin.count)} strokeWidth="1" className="fill-primary/35 stroke-primary" />
        ))}
        {niceTicks(from, to, tickCount(7, compact)).map((tick) => (
          <g key={tick}>
            <line x1={x(tick)} x2={x(tick)} y1={M.top + INNER_H} y2={M.top + INNER_H + 4} className="stroke-muted-foreground/60" />
            <text x={x(tick)} y={H - 8} textAnchor="middle" className="fill-muted-foreground" fontSize="12">
              {format(tick)}
            </text>
          </g>
        ))}
      </svg>
        )
      }}
    </ToolFigure>
  )
}
