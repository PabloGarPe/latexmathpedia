import type { ReactNode } from "react"
import { plus, type Vec } from "@/lib/animations/linear-programs"
import { cn } from "@/lib/utils"
import { Arrow, type Range, type Scale } from "./plot"

// Piezas para dibujar regiones factibles y conos en el plano, con la misma unidad en los dos ejes: así una flecha
// perpendicular a una recta se ve perpendicular.
export const BLUE = "stroke-blue-600 dark:stroke-blue-400"
export const GREEN = "stroke-emerald-600 dark:stroke-emerald-400"
export const ORANGE = "stroke-orange-500"
export const RED = "stroke-red-500"
export const NAMES = ["x₁", "x₂", "x₃", "x₄"]

// Mete el cuadro x × y entero y centrado en el dibujo.
export function squared({ width, height }: Scale, x: Range, y: Range): Scale {
  const unit = Math.min(width / (x[1] - x[0]), height / (y[1] - y[0]))
  const [left, bottom] = [(width - unit * (x[1] - x[0])) / 2, (height - unit * (y[1] - y[0])) / 2]
  return { width, height, px: (value) => left + (value - x[0]) * unit, py: (value) => height - bottom - (value - y[0]) * unit }
}

export function Axes({ scale, names = ["x₁", "x₂"], ticks = true }: { scale: Scale; names?: [string, string]; ticks?: boolean }) {
  const { width, height, px, py } = scale
  const unit = px(1) - px(0)
  const step = [1, 2, 5, 10, 20, 50, 100].find((size) => size * unit >= 34) ?? 100
  const marks = (room: number) => (ticks ? Array.from({ length: Math.floor(room / (step * unit)) }, (_, i) => (i + 1) * step) : [])
  return (
    <g fontSize={12} className="fill-muted-foreground tabular-nums">
      <path d={`M0 ${py(0)}H${width}M${px(0)} 0V${height}`} className="stroke-foreground/30" />
      {marks(width - px(0) - 34).map((value) => <text key={value} x={px(value)} y={py(0) + 15} textAnchor="middle">{value}</text>)}
      {marks(py(0) - 24).map((value) => <text key={value} x={px(0) - 6} y={py(value) + 4} textAnchor="end">{value}</text>)}
      <text x={width - 6} y={py(0) + 16} textAnchor="end" fontSize={13} className="italic">{names[0]}</text>
      <text x={px(0) + 7} y={14} fontSize={13} className="italic">{names[1]}</text>
    </g>
  )
}

export const Area = ({ scale, points, className }: { scale: Scale; points: Vec[]; className: string }) =>
  points.length > 0 && <path d={`M${points.map(([x, y]) => `${scale.px(x).toFixed(1)} ${scale.py(y).toFixed(1)}`).join("L")}Z`} strokeLinejoin="round" className={className} />

export const Segment = ({ scale, from, to, width = 2.5, dash, className }: { scale: Scale; from: Vec; to: Vec; width?: number; dash?: string; className: string }) => (
  <line x1={scale.px(from[0])} y1={scale.py(from[1])} x2={scale.px(to[0])} y2={scale.py(to[1])} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" className={className} />
)

// La recta a·x = b entera; lo que se sale lo recorta el dibujo.
export function Line({ scale, a, b, width = 2, dash, className }: { scale: Scale; a: Vec; b: number; width?: number; dash?: string; className: string }) {
  const size = a[0] ** 2 + a[1] ** 2
  const far = (4 * (scale.width + scale.height)) / (scale.px(1) - scale.px(0)) / Math.sqrt(size)
  const middle: Vec = [(a[0] * b) / size, (a[1] * b) / size]
  return <Segment scale={scale} from={plus(middle, [a[1], -a[0]], far)} to={plus(middle, [a[1], -a[0]], -far)} width={width} dash={dash} className={className} />
}

export const Dot = ({ scale, at, r = 5, className }: { scale: Scale; at: Vec; r?: number; className: string }) => <circle cx={scale.px(at[0])} cy={scale.py(at[1])} r={r} strokeWidth={2} className={cn("stroke-background", className)} />

// Un texto junto a un punto, con halo para que se lea encima de las líneas. `shift`, en píxeles.
export const Tag = ({ scale, at, shift = [0, 0], anchor = "middle", className = "fill-foreground", children }: { scale: Scale; at: Vec; shift?: Vec; anchor?: "start" | "middle" | "end"; className?: string; children: ReactNode }) => (
  <text x={scale.px(at[0]) + shift[0]} y={scale.py(at[1]) + shift[1] + 4.5} textAnchor={anchor} fontSize={13} paintOrder="stroke" strokeWidth={4} strokeLinejoin="round" className={cn("stroke-background font-medium tabular-nums", className)}>
    {children}
  </text>
)

// Las columnas como flechas desde el origen, con su nombre más allá de la punta.
export function Columns({ scale, columns, names, strong, shifts }: { scale: Scale; columns: Vec[]; names: string[]; strong?: number[]; shifts?: Vec[] }) {
  return columns.map((column, j) => {
    const on = !strong || strong.includes(j)
    const [dx, dy] = [scale.px(column[0]) - scale.px(0), scale.py(column[1]) - scale.py(0)]
    const length = Math.hypot(dx, dy) || 1
    return (
      <g key={j} className={cn("transition-opacity duration-300 motion-reduce:transition-none", !on && "opacity-35")}>
        <Arrow scale={scale} from={[0, 0]} to={column} className={BLUE} width={on && strong ? 3.5 : 2.5} />
        <Tag scale={scale} at={column} shift={shifts?.[j] ?? [(dx / length) * (8 + names[j].length * 3), (dy / length) * 13]} className="fill-blue-700 dark:fill-blue-400">{names[j]}</Tag>
      </g>
    )
  })
}

// El cono entre dos rayos, hasta más allá del borde del dibujo.
export function Cone({ scale, from, to, className }: { scale: Scale; from: Vec; to: Vec; className: string }) {
  const far = (2 * (scale.width + scale.height)) / (scale.px(1) - scale.px(0))
  const [u, v] = [from, to].map((ray): Vec => plus([0, 0], ray, far / Math.hypot(...ray)))
  return <Area scale={scale} points={[[0, 0], u, plus(u, v), v]} className={className} />
}
