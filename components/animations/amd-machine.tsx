import { cn } from "@/lib/utils"
import type { Scale } from "./plot"

// Dibujo de una máquina de estados: círculos, flechas con su letra y las fichas que se mueven por ellas.
export type State = { name: string; at: [number, number]; accepts?: boolean; className?: string }
// `bend` en píxeles, hacia la izquierda según se avanza. `loop`: -1 lo pone debajo.
export type Edge = { from: string; to: string; label: string; bend?: number; loop?: 1 | -1 }
export type Token = { edge?: Edge; at: string; progress: number; className?: string }
type Px = [number, number]

const RADIUS = 19
const text = (name: string) => name.replace(/\d/g, (digit) => "₀₁₂₃₄₅₆₇₈₉"[Number(digit)])

// El camino de centro a centro: una curva con dos puntos de control.
function curve(edge: Edge, place: (name: string) => Px): [Px, Px, Px, Px] {
  const [a, b] = [place(edge.from), place(edge.to)]
  if (edge.from === edge.to) {
    const lift = -58 * (edge.loop ?? 1)
    return [a, [a[0] - 30, a[1] + lift], [a[0] + 30, a[1] + lift], a]
  }
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const length = Math.hypot(dx, dy) || 1
  const [nx, ny] = [(dy / length) * (edge.bend ?? 0) * 1.33, (-dx / length) * (edge.bend ?? 0) * 1.33]
  return [a, [a[0] + dx / 3 + nx, a[1] + dy / 3 + ny], [a[0] + (2 * dx) / 3 + nx, a[1] + (2 * dy) / 3 + ny], b]
}
const along = (points: [Px, Px, Px, Px], t: number): Px => {
  const weights = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3]
  return [0, 1].map((axis) => points.reduce((sum, point, i) => sum + point[axis] * weights[i], 0)) as Px
}

export function Machine({ states, edges, start, tokens = [], scale, faded }: { states: State[]; edges: Edge[]; start?: string; tokens?: Token[]; scale: Scale; faded?: boolean }) {
  const place = (name: string): Px => {
    const state = states.find((item) => item.name === name) ?? states[0]
    return [scale.px(state.at[0]), scale.py(state.at[1])]
  }
  const f = (value: number) => value.toFixed(1)
  const begin = start ? place(start) : null
  return (
    <>
      {begin && <path d={`M${f(begin[0] - RADIUS - 15)} ${f(begin[1])}h13m-6 -5l6 5l-6 5`} fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="stroke-foreground/60" />}
      {edges.map((edge) => {
        const points = curve(edge, place)
        const line = Array.from({ length: 41 }, (_, i) => along(points, i / 40)).filter((point) => [points[0], points[3]].every((end) => Math.hypot(point[0] - end[0], point[1] - end[1]) > RADIUS + 2))
        if (line.length < 4) return null
        const [tip, back] = [line[line.length - 1], line[line.length - 3]]
        const size = Math.hypot(tip[0] - back[0], tip[1] - back[1]) || 1
        const [ux, uy] = [((tip[0] - back[0]) / size) * 8, ((tip[1] - back[1]) / size) * 8]
        const middle = along(points, 0.5)
        const bend = edge.bend ?? 0
        const [dx, dy] = [points[3][0] - points[0][0], points[3][1] - points[0][1]]
        const reach = Math.hypot(dx, dy) || 1
        const out = edge.from === edge.to ? [0, -11 * (edge.loop ?? 1)] : [(dy / reach) * (bend < 0 ? -12 : 12), (-dx / reach) * (bend < 0 ? -12 : 12)]
        const active = tokens.some((token) => token.edge === edge)
        return (
          <g key={`${edge.from}${edge.label}${edge.to}`} className={cn("transition-opacity", faded && "opacity-25")}>
            <path d={`M${line.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}M${f(tip[0] - ux - uy * 0.55)} ${f(tip[1] - uy + ux * 0.55)}L${f(tip[0])} ${f(tip[1])}L${f(tip[0] - ux + uy * 0.55)} ${f(tip[1] - uy - ux * 0.55)}`} fill="none" strokeWidth={active ? 3 : 1.75} strokeLinecap="round" strokeLinejoin="round" className={active ? "stroke-orange-500" : "stroke-foreground/50"} />
            <text x={middle[0] + out[0]} y={middle[1] + out[1] + 5} textAnchor="middle" fontSize={14} className={active ? "fill-orange-700 font-bold dark:fill-orange-400" : "fill-foreground"}>{edge.label}</text>
          </g>
        )
      })}
      {states.map(({ name, accepts, className }) => {
        const [x, y] = place(name)
        const here = tokens.some((token) => token.at === name && token.progress >= 1)
        return (
          <g key={name}>
            <circle cx={x} cy={y} r={RADIUS} className="fill-background" />
            <circle cx={x} cy={y} r={RADIUS} strokeWidth={2} className={cn("fill-blue-500/10 stroke-blue-600 dark:stroke-blue-400", className, here && "fill-orange-500/30 stroke-orange-500")} />
            {accepts && <circle cx={x} cy={y} r={RADIUS - 4} fill="none" strokeWidth={1.5} className={cn("stroke-blue-600 dark:stroke-blue-400", className, here && "stroke-orange-500", "fill-none")} />}
            <text x={x} y={y + 5} textAnchor="middle" fontSize={14} className="fill-foreground font-medium">{text(name)}</text>
          </g>
        )
      })}
      {tokens.map(({ edge, at, progress, className }, i) => {
        const [x, y] = edge && progress < 1 ? along(curve(edge, place), progress) : place(at)
        // En reposo, la ficha se queda en el borde del estado para no tapar su nombre.
        const rest = progress < 1 ? Math.abs(2 * progress - 1) : 1
        return <circle key={i} cx={x + 14 * rest} cy={y + 14 * rest} r={7.5} strokeWidth={2} className={cn("fill-orange-500 stroke-background", className)} />
      })}
    </>
  )
}
