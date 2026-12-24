"use client"

import type { ReactNode } from "react"
import type { Labels, Net } from "@/lib/animations/networks"
import { cn } from "@/lib/utils"
import { Plot, type Scale } from "./plot"

// Piezas para dibujar redes: arcos rectos o curvos que acaban en el borde del vértice, pesos y vértices que se pulsan.
export const RADIUS = 14
const HEAD = 9
export const BLUE = "stroke-blue-600 dark:stroke-blue-400"
export const QUIET = "stroke-foreground/35"

type Pixel = [number, number]
// Los puntos de un arco, de borde a borde de sus vértices; `head` deja sitio para la punta. `radii`, si no miden igual.
export function trackOf(scale: Scale, { at, links }: Net, index: number, head = HEAD, radii?: number[]): Pixel[] {
  const { from, to, bend = 0 } = links[index]
  const [x1, y1, x2, y2] = [scale.px(at[from][0]), scale.py(at[from][1]), scale.px(at[to][0]), scale.py(at[to][1])]
  const [cx, cy] = [(x1 + x2) / 2 + (y2 - y1) * bend * 2, (y1 + y2) / 2 - (x2 - x1) * bend * 2]
  const point = (t: number): Pixel => [(1 - t) ** 2 * x1 + 2 * t * (1 - t) * cx + t * t * x2, (1 - t) ** 2 * y1 + 2 * t * (1 - t) * cy + t * t * y2]
  const ts = Array.from({ length: 101 }, (_, i) => i / 100)
  const first = ts.find((t) => Math.hypot(point(t)[0] - x1, point(t)[1] - y1) >= (radii?.[from] ?? RADIUS)) ?? 0
  const last = [...ts].reverse().find((t) => Math.hypot(point(t)[0] - x2, point(t)[1] - y2) >= (radii?.[to] ?? RADIUS) + head) ?? 1
  return Array.from({ length: 25 }, (_, i) => point(first + ((last - first) * i) / 24))
}
const drawn = (points: Pixel[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("")
// El trozo inicial, con la parte `part` del total.
export function partOf(points: Pixel[], part: number): Pixel[] {
  const place = part * (points.length - 1)
  const whole = Math.floor(place)
  if (whole >= points.length - 1) return points
  const [a, b] = [points[whole], points[whole + 1]]
  return [...points.slice(0, whole + 1), [a[0] + (b[0] - a[0]) * (place - whole), a[1] + (b[1] - a[1]) * (place - whole)]]
}
export const Track = ({ points, width = 2.5, className, dash }: { points: Pixel[]; width?: number; className: string; dash?: string }) => (
  <path d={drawn(points)} fill="none" strokeLinejoin="round" strokeDasharray={dash} style={{ strokeWidth: width }} className={cn("transition-[stroke,stroke-width] duration-300 motion-reduce:transition-none", className)} />
)
// La punta de la flecha, al final del trazo. El color, con `fill-…`.
export function Head({ points, wide = 5, className }: { points: Pixel[]; wide?: number; className: string }) {
  const [[ax, ay], [x, y]] = [points[points.length - 3], points[points.length - 1]]
  const length = Math.hypot(x - ax, y - ay) || 1
  const [ux, uy] = [(x - ax) / length, (y - ay) / length]
  return <path d={`M${(x - uy * wide).toFixed(1)} ${(y + ux * wide).toFixed(1)}L${(x + ux * HEAD).toFixed(1)} ${(y + uy * HEAD).toFixed(1)}L${(x + uy * wide).toFixed(1)} ${(y - ux * wide).toFixed(1)}Z`} className={cn("transition-[fill] duration-300 motion-reduce:transition-none", className)} />
}
// El peso, en medio del arco; con `aside`, a un lado para no taparlo: por fuera si es curvo.
export function Weight({ points, text, aside = 0, className = "fill-foreground" }: { points: Pixel[]; text: string; aside?: number; className?: string }) {
  const [[ax, ay], [x, y], [bx, by]] = [points[10], points[12], points[14]]
  const length = Math.hypot(bx - ax, by - ay) || 1
  const last = points[points.length - 1]
  const bulge = (x - (points[0][0] + last[0]) / 2) * (by - ay) - (y - (points[0][1] + last[1]) / 2) * (bx - ax)
  const side = Math.abs(bulge) > 3 * length ? Math.sign(bulge) : by - ay < 0 || (Math.abs(by - ay) < 1 && bx > ax) ? 1 : -1
  const [nx, ny] = [((ay - by) / length) * -side, ((bx - ax) / length) * -side]
  const far = aside ? aside + Math.abs(nx) * 10 : 0
  return (
    <text x={x + nx * far} y={y + ny * far + 4.5} textAnchor="middle" fontSize={13} paintOrder="stroke" strokeWidth={5} strokeLinejoin="round" className={cn("stroke-background font-semibold tabular-nums", className)}>
      {text}
    </text>
  )
}

export function Vertex({ scale, at, text, className, badge, label, onPress }: { scale: Scale; at: [number, number]; text: string; className: string; badge?: string; label?: string; onPress?: () => void }) {
  const [x, y] = [scale.px(at[0]), scale.py(at[1])]
  return (
    <g
      {...(onPress && {
        role: "button",
        tabIndex: 0,
        "aria-label": label,
        onClick: onPress,
        onKeyDown: (event) => {
          if (event.key !== "Enter" && event.key !== " ") return
          event.preventDefault()
          onPress()
        },
      })}
      className={onPress && "group cursor-pointer outline-none"}
    >
      {onPress && <circle cx={x} cy={y} r={RADIUS + 8} fill="transparent" />}
      {onPress && <circle cx={x} cy={y} r={RADIUS + 4} fill="none" strokeWidth={2} className="stroke-transparent group-focus-visible:stroke-ring" />}
      <circle cx={x} cy={y} r={RADIUS} className="fill-background" />
      <circle cx={x} cy={y} r={RADIUS} strokeWidth={2} className={cn("transition-[fill,stroke] duration-300 motion-reduce:transition-none", className)} />
      <text x={x} y={y + 5} textAnchor="middle" fontSize={14} className="fill-foreground font-medium">{text}</text>
      {badge && <text x={x} y={y - RADIUS - 6} textAnchor="middle" fontSize={13} paintOrder="stroke" strokeWidth={4} strokeLinejoin="round" className="fill-foreground stroke-background font-semibold tabular-nums">{badge}</text>}
    </g>
  )
}

export const NetPlot = ({ label, ratio = 0.5, min = 210, max = 330, children }: { label: string; ratio?: number; min?: number; max?: number; children: (scale: Scale) => ReactNode }) => (
  <Plot x={[-0.3, 10.3]} y={[-0.4, 6.6]} axes={false} ratio={ratio} min={min} max={max} label={label}>
    {children}
  </Plot>
)

export const signed = (value: number) => (value === Infinity ? "∞" : String(value).replace("-", "−"))
// La tabla de los apuntes: d(i) e I(i) de cada vértice.
export function LabelTable({ names, labels, tone }: { names: string[]; labels: Labels; tone: (vertex: number) => string }) {
  const rows = [
    { head: "i", cells: names },
    { head: "d(i)", cells: labels.d.map(signed) },
    { head: "I(i)", cells: labels.from.map((v) => (v === null ? "0" : names[v])) },
  ]
  return (
    <div role="table" aria-label="Etiquetas de cada vértice" className="mx-auto w-full max-w-md text-center text-sm tabular-nums">
      {rows.map(({ head, cells }, r) => (
        <div key={head} role="row" className={cn("grid auto-cols-fr grid-flow-col", r === 0 && "border-b text-muted-foreground")}>
          <span role="rowheader" className="border-r py-0.5 text-muted-foreground">{head}</span>
          {cells.map((cell, v) => <span key={v} role="cell" className={cn("py-0.5", r === 1 && "font-semibold", r > 0 && tone(v))}>{cell}</span>)}
        </div>
      ))}
    </div>
  )
}
