// Cuentas de las curiosidades sobre redes neuronales (#746): bajar una cuesta paso a paso.
import { seededRandom } from "../random.ts"

// Un paisaje con dos valles: uno pequeño a la izquierda y el bueno a la derecha.
export const HILL: [number, number] = [0, 10]
const DIPS = [{ at: 2.6, depth: 2.2, width: 0.9 }, { at: 7, depth: 4.4, width: 1.5 }]
export const height = (x: number) => 5 + 0.03 * (x - 5) ** 2 - DIPS.reduce((sum, { at, depth, width }) => sum + depth * Math.exp(-(((x - at) / width) ** 2)), 0)
export const slope = (x: number) => 0.06 * (x - 5) + DIPS.reduce((sum, { at, depth, width }) => sum + ((2 * (x - at)) / width ** 2) * depth * Math.exp(-(((x - at) / width) ** 2)), 0)
export const BEST = 7

export const STEPS = 40
// Los sitios por los que pasa. Se para en los bordes del dibujo.
export function descend(start: number, rate: number, steps = STEPS): number[] {
  const path = [start]
  while (path.length <= steps) {
    const x = path[path.length - 1]
    path.push(Math.min(Math.max(x - rate * slope(x), HILL[0]), HILL[1]))
  }
  return path
}
export type Fate = "bien" | "corto" | "salta" | "valle"
export function fateOf(path: number[]): Fate {
  const [last, before] = [path[path.length - 1], path[path.length - 2]]
  if (Math.abs(last - before) > 0.05) return Math.sign(path[path.length - 1] - path[path.length - 2]) !== Math.sign(path[path.length - 2] - path[path.length - 3]) ? "salta" : "corto"
  if (Math.abs(slope(last)) > 0.05) return "corto"
  return Math.abs(last - BEST) < 0.3 ? "bien" : "valle"
}

// Puntos alrededor de una recta. Las x van centradas en 0.
export const DOTS = (() => {
  const random = seededRandom(3)
  return Array.from({ length: 14 }, (_, i) => {
    const x = -3 + (6 * i) / 13
    return { x, y: 3 + 0.8 * x + (random() - 0.5) * 2 }
  })
})()
export type Line = [from: number, tilt: number]
const mean = (f: (dot: { x: number; y: number }) => number) => DOTS.reduce((sum, dot) => sum + f(dot), 0) / DOTS.length
export const CURVE = mean(({ x }) => x * x)
export const BEST_LINE: Line = [mean(({ y }) => y), mean(({ x, y }) => x * y) / CURVE]
export const miss = ([from, tilt]: Line) => mean(({ x, y }) => (from + tilt * x - y) ** 2)
export const FIRST_LINE: Line = [0.6, -1.1]
export function learn(rate: number, steps: number, start = FIRST_LINE): Line[] {
  const path = [start]
  while (path.length <= steps) {
    const [from, tilt] = path[path.length - 1]
    path.push([from - rate * 2 * mean(({ x, y }) => from + tilt * x - y), tilt - rate * 2 * mean(({ x, y }) => (from + tilt * x - y) * x)])
  }
  return path
}
