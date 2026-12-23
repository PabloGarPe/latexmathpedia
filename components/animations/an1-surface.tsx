"use client"

import type { Field, Vec } from "@/lib/animations/analysis1"
import { light, project, type Vec3 } from "@/lib/animations/topology"
import { pathOf, Plot } from "./plot"

// Una superficie sobre el disco unidad, en perspectiva. Si hay dos, la segunda se parte por donde corta a la primera.
// `paint` da el color según la altura y la luz.
export type Sheet = { f: Field; paint: (height: number, shade: number) => string; opacity?: number }
export type Curve = { points: [number, number, number][]; className: string; width?: number; dash?: string }

export const blue = (_: number, shade: number) => `hsl(213 72% ${(42 + 34 * shade).toFixed(0)}%)`
export const orange = (_: number, shade: number) => `hsl(25 95% ${(48 + 14 * shade).toFixed(0)}%)`
// Azul por encima del punto y naranja por debajo.
export const bySign = (height: number, shade: number) => (height >= 0 ? blue : orange)(height, shade)

const TILT = 0.48
// La parte de una cara que queda por encima (`side` = 1) o por debajo (−1) de otra superficie.
function part(corners: Vec3[], other: Field, side: number): Vec3[] {
  const gap = corners.map(([a, b, c]) => side * (c - other(a, b)))
  return corners.flatMap((corner, i) => {
    const j = (i + 1) % corners.length
    const cut = gap[i] / (gap[i] - gap[j])
    const kept = gap[i] >= 0 ? [corner] : []
    return gap[i] * gap[j] < 0 ? [...kept, corner.map((value, k) => value + (corners[j][k] - value) * cut) as Vec3] : kept
  })
}

export function Scene({ sheets, curves = [], dots = [], tall = 1, yaw = 0.55, y = [-0.95, 0.95], label }: { sheets: Sheet[]; curves?: Curve[]; dots?: Vec3[]; tall?: number; yaw?: number; y?: Vec; label: string }) {
  const see = ([a, b, c]: Vec3) => project([a, b, c * tall], yaw, TILT)
  return (
    <div className="mx-auto w-full min-w-0 max-w-lg">
      <Plot x={[-1.12, 1.12]} y={y} axes={false} ratio={(y[1] - y[0]) / 2.24} min={100} max={999} label={label}>
        {(scale) => {
          const draw = (points: Vec3[]) => pathOf(points.map(([a, b]) => ({ x: a, y: b })), scale)
          // Vista desde arriba, basta con pintar de atrás hacia delante por su sitio en el suelo y, en el mismo sitio,
          // de abajo arriba.
          const depth = (points: Vec3[]) => points.reduce((sum, [a, b, c]) => sum + project([a, b, 0], yaw, TILT)[2] + 1e-4 * c, 0) / points.length
          const items: { depth: number; d: string; fill?: string; opacity?: number; curve?: Curve }[] = []
          const [slices, rings] = scale.width < 420 ? [28, 9] : [36, 12]
          for (const [index, { f, paint, opacity = 1 }] of sheets.entries()) {
            const at = (r: number, k: number): Vec3 => {
              const [a, b] = [(r / rings) * Math.cos((2 * Math.PI * k) / slices), (r / rings) * Math.sin((2 * Math.PI * k) / slices)]
              return [a, b, f(a, b)]
            }
            for (let r = 0; r < rings; r++)
              for (let k = 0; k < slices; k++) {
                const corners = [at(r, k), at(r + 1, k), at(r + 1, k + 1), at(r, k + 1)]
                const fill = paint(corners.reduce((sum, corner) => sum + corner[2], 0) / 4, light(corners.map(see)))
                if (index === 0) items.push({ depth: depth(corners), d: `${draw(corners.map(see))}Z`, fill, opacity })
                else
                  for (const side of [1, -1]) {
                    const piece = part(corners, sheets[0].f, side)
                    if (piece.length > 2) items.push({ depth: depth(corners) + side * 1e-3, d: `${draw(piece.map(see))}Z`, fill, opacity })
                  }
              }
          }
          // Las curvas van por trozos, para que la superficie tape lo que queda detrás.
          for (const curve of curves)
            for (let i = 1; i < curve.points.length; i++) {
              const ends = [curve.points[i - 1], curve.points[i]]
              items.push({ depth: depth(ends) + 0.12, d: draw(ends.map(see)), curve })
            }
          items.sort((p, q) => p.depth - q.depth)
          return (
            <>
              {items.map(({ d, fill, opacity, curve }, i) =>
                curve ? (
                  <path key={i} d={d} fill="none" strokeWidth={curve.width ?? 3} strokeLinecap="round" strokeDasharray={curve.dash} className={curve.className} />
                ) : (
                  <path key={i} d={d} fill={fill} fillOpacity={opacity} stroke={fill} strokeOpacity={opacity} strokeWidth={opacity === 1 ? 0.7 : 0} />
                ),
              )}
              {dots.map((dot, i) => {
                const [a, b] = see(dot)
                return <circle key={i} cx={scale.px(a).toFixed(1)} cy={scale.py(b).toFixed(1)} r={5} strokeWidth={2} className="fill-foreground stroke-background" />
              })}
            </>
          )
        }}
      </Plot>
    </div>
  )
}
