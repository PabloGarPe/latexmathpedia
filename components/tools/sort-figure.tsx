import { ToolFigure } from "@/components/tools/tool-figure"
import type { SortStep } from "@/lib/tools/algorithms/sorting"
import { cn } from "@/lib/utils"

// Barras de un paso de la ordenación: una por elemento, con la altura proporcional al valor. El color dice qué
// pasa (se comparan, pivote, ya en su sitio) y, si caben, cada barra lleva su valor encima.
export function SortFigure({ step, label }: { step: SortStep; label: string }) {
  const values = step.array
  const low = Math.min(0, ...values)
  const high = Math.max(0, ...values, low + 1)
  return (
    <ToolFigure caption="Naranja: se comparan o se mueven · violeta: pivote · verde: ya está en su sitio · tramo gris: fuera del trabajo actual." captionHidden={false}>
      {({ width, compact }) => {
        const H = compact ? 200 : 260
        const top = 18
        const bottom = 22
        const inner = H - top - bottom
        const gap = 3
        const barWidth = Math.max(4, (width - gap * (values.length + 1)) / Math.max(values.length, 1))
        const y = (value: number) => top + (1 - (value - low) / (high - low)) * inner
        const zero = y(0)
        return (
          <svg width={width} height={H} role="img" aria-label={label} className="block max-w-full">
            <title>{label}</title>
            <line x1={0} x2={width} y1={zero} y2={zero} className="stroke-border" />
            {values.map((value, i) => {
              const x = gap + i * (barWidth + gap)
              const active = step.active.includes(i)
              const done = step.sorted.includes(i)
              const outside = step.range !== null && (i < step.range[0] || i > step.range[1])
              const klass = active ? "fill-orange-500" : step.pivot === i ? "fill-violet-500" : done ? "fill-emerald-500" : outside ? "fill-muted-foreground/25" : "fill-primary/60"
              const top0 = Math.min(y(value), zero)
              const barHeight = Math.max(Math.abs(y(value) - zero), 2)
              return (
                <g key={i}>
                  <rect x={x} y={top0} width={barWidth} height={barHeight} rx={2} className={klass} />
                  {barWidth >= 22 && (
                    <text x={x + barWidth / 2} y={value >= 0 ? top0 - 4 : top0 + barHeight + 12} textAnchor="middle" fontSize="12" className={cn("fill-foreground tabular-nums")}>
                      {value}
                    </text>
                  )}
                  {barWidth >= 22 && (
                    <text x={x + barWidth / 2} y={H - 6} textAnchor="middle" fontSize="12" className="fill-muted-foreground">
                      {i}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        )
      }}
    </ToolFigure>
  )
}
