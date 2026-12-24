// Cálculos de las entradas antiguas rehechas (#752): Pitágoras, Darboux, tres problemas y la binomial.
import { seededRandom } from "../random.ts"
import { binomialPmf } from "../tools/stats/binomial.ts"
import { standardNormalCdf } from "../tools/stats/special.ts"

export type Point = [number, number]

// --- Pitágoras ---
export const SIDE = 7
const stage = (t: number, i: number) => {
  const local = Math.min(Math.max(t * 3 - i, 0), 1)
  return local < 0.5 ? 2 * local * local : 1 - (-2 * local + 2) ** 2 / 2
}
// Los cuatro triángulos de catetos `a` y SIDE − a dentro del cuadrado de lado SIDE. Con t = 0 dejan un hueco inclinado;
// con t = 1 han resbalado, sin girar, y dejan dos cuadrados.
export function fourTriangles(a: number, t: number): Point[][] {
  const [s, b] = [SIDE, SIDE - a]
  const shift = (points: Point[], [dx, dy]: Point, k: number) => points.map(([x, y]): Point => [x + dx * k, y + dy * k])
  return [
    [[0, 0], [a, 0], [0, b]],
    shift([[s, s], [s, a], [b, s]], [-b, -a], stage(t, 0)),
    shift([[s, 0], [a, 0], [s, a]], [0, b], stage(t, 1)),
    shift([[0, s], [b, s], [0, b]], [a, 0], stage(t, 2)),
  ]
}
// Los huecos: el inclinado y los dos rectos.
export const holes = (a: number): { tilted: Point[]; straight: Point[][] } => {
  const [s, b] = [SIDE, SIDE - a]
  return { tilted: [[a, 0], [s, a], [b, s], [0, b]], straight: [[[0, b], [a, b], [a, s], [0, s]], [[a, 0], [s, 0], [s, b], [a, b]]] }
}
export const area = (points: Point[]) => Math.abs(points.reduce((sum, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]; return sum + x * v - u * y }, 0)) / 2

// Un cuadrado sobre cada lado de un triángulo con lados 3 y 4 y el ángulo que se quiera entre ellos.
export const LEGS: Point = [3, 4]
export function squaresOnSides(degrees: number) {
  const angle = (degrees * Math.PI) / 180
  const corner: Point = [0, 0]
  const right: Point = [LEGS[1], 0]
  const top: Point = [LEGS[0] * Math.cos(angle), LEGS[0] * Math.sin(angle)]
  // El cuadrado queda a la derecha de quien va de `p` a `q`.
  const square = (p: Point, q: Point): Point[] => { const [dx, dy] = [q[0] - p[0], q[1] - p[1]]; return [p, q, [q[0] + dy, q[1] - dx], [p[0] + dy, p[1] - dx]] }
  const long = square(right, top)
  return { triangle: [corner, right, top], short: [square(top, corner), square(corner, right)], long, longArea: area(long) }
}

// --- Darboux ---
export const HILL = { from: 0, to: 4, f: (x: number) => 0.35 * (x - 1.8) ** 2 + 0.25 * Math.sin(3 * x), slope: (x: number) => 0.7 * (x - 1.8) + 0.75 * Math.cos(3 * x) }
// Donde toca por primera vez una recta de pendiente L que sube desde abajo: el mínimo de f(x) − L·x.
export function firstTouch(slope: number) {
  const g = (x: number) => HILL.f(x) - slope * x
  const count = 400
  const at = (i: number) => HILL.from + ((HILL.to - HILL.from) * i) / count
  let best = 0
  for (let i = 1; i <= count; i++) if (g(at(i)) < g(at(best))) best = i
  let [low, high] = [at(Math.max(best - 1, 0)), at(Math.min(best + 1, count))]
  for (let k = 0; k < 60; k++) {
    const [p, q] = [low + (high - low) / 3, high - (high - low) / 3]
    if (g(p) < g(q)) high = q
    else low = p
  }
  const x = (low + high) / 2
  return { x, intercept: g(x) }
}

// La derivada de x²·sen(1/x), que vale 0 en el 0.
export const wild = (x: number) => (x === 0 ? 0 : 2 * x * Math.sin(1 / x) - Math.cos(1 / x))
// Hasta dónde se puede dibujar sin que los vaivenes se amontonen: como mucho, treinta.
export const wildNear = (window: number) => Math.max(window / 12, 1 / (1 / window + 60 * Math.PI))
// Puntos con x en [near, window], repartidos por 1/x para que cada vaivén tenga los mismos.
export function wildBranch(window: number, near: number, count = 900): { x: number; y: number }[] {
  const [from, to] = [1 / window, 1 / near]
  return Array.from({ length: count + 1 }, (_, i) => { const x = 1 / (from + ((to - from) * i) / count); return { x, y: wild(x) } })
}
// Los puntos de una rama donde la derivada vale `height`.
export function wildCrossings(branch: { x: number; y: number }[], height: number): number[] {
  return branch.slice(1).flatMap((point, i) => {
    const before = branch[i]
    if ((before.y - height) * (point.y - height) > 0 || before.y === point.y) return []
    return [before.x + ((point.x - before.x) * (height - before.y)) / (point.y - before.y)]
  })
}

// --- El tablero sin dos esquinas ---
export const BOARD = 8
export const MISSING = [0, BOARD * BOARD - 1]
export const isDark = (cell: number) => (Math.floor(cell / BOARD) + (cell % BOARD)) % 2 === 0
export const CELLS = Array.from({ length: BOARD * BOARD }, (_, i) => i).filter((cell) => !MISSING.includes(cell))
export const touching = (a: number, b: number) => Math.abs(Math.floor(a / BOARD) - Math.floor(b / BOARD)) + Math.abs((a % BOARD) - (b % BOARD)) === 1
export type Domino = [number, number]
// Todas las fichas que caben, de verdad las máximas (caminos de aumento).
export function mostDominoes(): Domino[] {
  const partner = new Map<number, number>()
  const place = (dark: number, seen: Set<number>): boolean => {
    for (const light of CELLS) {
      if (!touching(dark, light) || seen.has(light)) continue
      seen.add(light)
      const other = partner.get(light)
      if (other === undefined || place(other, seen)) {
        partner.set(light, dark)
        return true
      }
    }
    return false
  }
  for (const cell of CELLS) if (isDark(cell)) place(cell, new Set())
  return [...partner].map(([light, dark]): Domino => [Math.min(light, dark), Math.max(light, dark)]).sort((a, b) => a[0] - b[0])
}

// --- Las cuatro cartas ---
// Cada carta enseña una cara; `test` dice si hay que darle la vuelta para comprobar la regla «si P, entonces Q».
export const CARD_RULES = {
  letras: { rule: "Si por un lado hay una vocal, por el otro hay un número par.", cards: ["E", "K", "4", "7"] },
  bar: { rule: "Si alguien bebe alcohol, tiene 18 años o más.", cards: ["cerveza", "zumo", "25 años", "16 años"] },
} as const
export type CardStory = keyof typeof CARD_RULES
// En las dos: cumple P, no cumple P, cumple Q, no cumple Q.
export const MUST_TURN = [true, false, false, true]
export const cardMistakes = (picked: boolean[]) => ({ missing: MUST_TURN.flatMap((must, i) => (must && !picked[i] ? [i] : [])), extra: MUST_TURN.flatMap((must, i) => (!must && picked[i] ? [i] : [])) })

// --- Tablero de Galton ---
export const PEGS = 12
export const BALLS = 400
export type Ball = { steps: number[]; end: number }
export function dropBalls(p: number, seed = 5): Ball[] {
  const random = seededRandom(seed)
  return Array.from({ length: BALLS }, () => {
    const steps = Array.from({ length: PEGS }, () => (random() < p ? 1 : 0))
    return { steps, end: steps.reduce<number>((sum, step) => sum + step, 0) }
  })
}
// Cuántas han llegado ya a cada casilla cuando han caído `landed`.
export const pile = (balls: Ball[], landed: number) => {
  const bins = Array<number>(PEGS + 1).fill(0)
  for (const { end } of balls.slice(0, landed)) bins[end]++
  return bins
}

// --- De la binomial a la normal ---
export function bellFit(n: number, p: number) {
  const mean = n * p
  const sd = Math.sqrt(n * p * (1 - p))
  const bars = Array.from({ length: n + 1 }, (_, k) => binomialPmf(n, p, k))
  let [exact, plain, corrected] = [0, 0, 0]
  bars.forEach((bar, k) => {
    exact += bar
    plain = Math.max(plain, Math.abs(exact - standardNormalCdf((k - mean) / sd)))
    corrected = Math.max(corrected, Math.abs(exact - standardNormalCdf((k + 0.5 - mean) / sd)))
  })
  return { mean, sd, plain, corrected, bars }
}
