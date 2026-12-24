// Cuentas de «una neurona es una raya» (#746).
import { seededRandom } from "../random.ts"

export type Dot = { x: number; y: number; warm: boolean }
export const SIZE = 4
const random = seededRandom(12)
const cloud = (count: number, at: (i: number) => { x: number; y: number; warm: boolean }) => Array.from({ length: count }, (_, i) => at(i))
const jitter = (spread: number) => (random() - 0.5) * 2 * spread
export const GROUPS = {
  dos: cloud(40, (i) => { const warm = i % 2 === 0; return { x: (warm ? 1.5 : -1.5) + jitter(1.7), y: (warm ? 1.5 : -1.5) + jitter(1.5), warm } }).filter(({ x, y, warm }) => (x + y > 0.4) === warm && Math.abs(x + y) > 0.4),
  cruz: cloud(40, (i) => { const [sx, sy] = [i % 2 ? 1 : -1, i % 4 < 2 ? 1 : -1]; return { x: sx * (2 + jitter(1.4)), y: sy * (2 + jitter(1.4)), warm: sx === sy } }),
  mancha: cloud(64, (i) => { const [angle, warm] = [i * 2.39996, i % 2 === 0]; const r = warm ? 1.25 * Math.sqrt(random()) : 1.95 + 1.6 * random(); return { x: r * Math.cos(angle), y: r * Math.sin(angle), warm } }),
}
export type GroupId = keyof typeof GROUPS

// La raya: dice «naranja» a los puntos que quedan del lado al que apunta `angle`, a más de `shift` del centro.
export type Line = { angle: number; shift: number }
export const says = ({ angle, shift }: Line, { x, y }: { x: number; y: number }) => x * Math.cos(angle) + y * Math.sin(angle) > shift
export const mistakes = (dots: Dot[], answer: (dot: Dot) => boolean) => dots.filter((dot) => answer(dot) !== dot.warm).length

// Varias rayas alrededor de la mancha, puestas a mano. El conjunto dice «naranja» si lo dicen todas.
export const REACH = 1.6
export const fence = (count: number): Line[] => Array.from({ length: count }, (_, k) => ({ angle: Math.PI / 2 + (2 * Math.PI * k) / count, shift: -REACH }))
export const allSay = (lines: Line[], dot: { x: number; y: number }) => lines.every((line) => says(line, dot))
// El trozo del cuadro en el que dicen «naranja» todas.
export function region(lines: Line[], half = SIZE + 1): { x: number; y: number }[] {
  let shape = [[-half, -half], [half, -half], [half, half], [-half, half]].map(([x, y]) => ({ x, y }))
  for (const line of lines) {
    const height = ({ x, y }: { x: number; y: number }) => x * Math.cos(line.angle) + y * Math.sin(line.angle) - line.shift
    shape = shape.flatMap((from, i) => {
      const to = shape[(i + 1) % shape.length]
      const [a, b] = [height(from), height(to)]
      const cross = { x: from.x + ((to.x - from.x) * a) / (a - b), y: from.y + ((to.y - from.y) * a) / (a - b) }
      return [...(a >= 0 ? [from] : []), ...((a >= 0) !== (b >= 0) ? [cross] : [])]
    })
  }
  return shape
}

// Una curva hecha de rampas: cada neurona no hace nada hasta su punto y desde ahí sube o baja en línea recta.
export const SPAN = 10
export const target = (x: number) => 3 + 1.6 * Math.sin(0.9 * x) + 0.12 * x * Math.cos(0.45 * x)
export type Ramp = { from: number; slope: number }
export function ramps(count: number): Ramp[] {
  const at = (k: number) => (SPAN * k) / count
  const slopes = Array.from({ length: count }, (_, k) => (target(at(k + 1)) - target(at(k))) / (at(1) - at(0)))
  return slopes.map((slope, k) => ({ from: at(k), slope: slope - (k ? slopes[k - 1] : 0) }))
}
export const ramp = ({ from, slope }: Ramp, x: number) => slope * Math.max(x - from, 0)
export const sumOf = (list: Ramp[], x: number) => target(0) + list.reduce((sum, one) => sum + ramp(one, x), 0)
export const worstGap = (list: Ramp[]) => Math.max(...Array.from({ length: 401 }, (_, i) => Math.abs(sumOf(list, (SPAN * i) / 400) - target((SPAN * i) / 400))))
