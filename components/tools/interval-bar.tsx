import { niceTicks } from "@/lib/tools/stats/discrete-form"
import { cn } from "@/lib/utils"

// Un intervalo sobre una recta (SVG propio): el tramo [lower, upper] y el valor estimado. El dominio
// es el de la recta dibujada.

const W = 480
const H = 96
const M = { left: 16, right: 16, top: 14, bottom: 30 }
const INNER_W = W - M.left - M.right
const format = (value: number) => String(Number(value.toPrecision(4))).replace(".", ",")

export function IntervalBar({
  domain,
  lower,
  upper,
  estimate,
  label,
  className,
}: {
  domain: [number, number]
  lower: number
  upper: number
  estimate: number
  label: string
  className?: string
}) {
  const [min, max] = domain
  const x = (value: number) => M.left + ((Math.min(Math.max(value, min), max) - min) / (max - min)) * INNER_W
  const axisY = M.top + 36
  const ticks = niceTicks(min, max, 6)
  return (
    <figure className={cn("rounded-xl border bg-card p-3", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="h-auto w-full">
        <title>{label}</title>
        <line x1={M.left} x2={W - M.right} y1={axisY} y2={axisY} className="stroke-border" />
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={x(tick)} x2={x(tick)} y1={axisY} y2={axisY + 4} className="stroke-muted-foreground/60" />
            <text x={x(tick)} y={H - 10} textAnchor="middle" className="fill-muted-foreground" fontSize="12">
              {format(tick)}
            </text>
          </g>
        ))}
        <rect x={x(lower)} y={axisY - 10} width={Math.max(x(upper) - x(lower), 1)} height={20} rx={4} className="fill-primary/35" />
        <line x1={x(lower)} x2={x(lower)} y1={axisY - 14} y2={axisY + 14} strokeWidth="2" className="stroke-primary" />
        <line x1={x(upper)} x2={x(upper)} y1={axisY - 14} y2={axisY + 14} strokeWidth="2" className="stroke-primary" />
        <circle cx={x(estimate)} cy={axisY} r={5} className="fill-foreground" />
      </svg>
    </figure>
  )
}
