// Cálculos de las animaciones de Topología I (#672).

import { seededRandom } from "../random.ts"

export type Vec = [number, number]
export type Vec3 = [number, number, number]

// --- Continuidad: preimagen de un intervalo abierto ---

// Un trozo de ℝ donde f es continua. `f` vale también en los extremos, como límite, aunque no sean del trozo.
export type Piece = { from: number; to: number; closedFrom: boolean; closedTo: boolean; f: (x: number) => number }
export type Run = { low: number; high: number; closedLow: boolean; closedHigh: boolean }
const EDGE = 6
const piece = (from: number, to: number, closed: string, f: (x: number) => number): Piece => ({ from, to, closedFrom: closed[0] === "[", closedTo: closed[1] === "]", f })

export const SMOOTH = [piece(-Infinity, Infinity, "()", (x) => x ** 3 / 4 - 0.9 * x)]
// En 0 hay un salto; el valor de f en 0 es el de la derecha o el de la izquierda.
export const jump = (side: "derecha" | "izquierda") => [
  piece(-Infinity, 0, side === "derecha" ? "()" : "(]", (x) => x / 2 - 0.6),
  piece(0, Infinity, side === "derecha" ? "[)" : "()", (x) => x / 2 + 0.6),
]
export const MOVED_POINT = [piece(-Infinity, 1, "()", (x) => x / 2), piece(1, 1, "[]", () => 1.6), piece(1, Infinity, "()", (x) => x / 2)]

export function preimage(pieces: Piece[], a: number, b: number): Run[] {
  const found: Run[] = []
  for (const { from, to, closedFrom, closedTo, f } of pieces) {
    const inside = (x: number) => f(x) > a && f(x) < b
    const [low, high] = [Math.max(from, -EDGE), Math.min(to, EDGE)]
    if (from === to) {
      if (inside(from)) found.push({ low, high, closedLow: true, closedHigh: true })
      continue
    }
    // Donde cambia de dentro a fuera, por bisección.
    const border = (p: number, q: number) => {
      const start = inside(p)
      for (let i = 0; i < 50; i++) {
        const middle = (p + q) / 2
        if (inside(middle) === start) p = middle
        else q = middle
      }
      return (p + q) / 2
    }
    const count = 600
    const at = (i: number) => (i === count ? high : low + ((high - low) * i) / count)
    let begin: { x: number; closed: boolean } | null = inside(low) ? { x: from, closed: closedFrom } : null
    for (let i = 1; i <= count; i++) {
      if (inside(at(i)) === (begin !== null)) continue
      const x = border(at(i - 1), at(i))
      if (begin) found.push({ low: begin.x, high: x, closedLow: begin.closed, closedHigh: false })
      begin = begin ? null : { x, closed: false }
    }
    if (begin) found.push({ low: begin.x, high: to, closedLow: begin.closed, closedHigh: closedTo })
  }
  return found.reduce<Run[]>((runs, run) => {
    const last = runs[runs.length - 1]
    if (last && last.high === run.low && (last.closedHigh || run.closedLow)) runs[runs.length - 1] = { ...last, high: run.high, closedHigh: run.closedHigh }
    else runs.push(run)
    return runs
  }, [])
}

export type SourceId = "usual" | "sorgenfrey" | "superior" | "discreta"
export const SOURCES: { id: SourceId; name: string; base: string; open: (run: Run) => boolean }[] = [
  { id: "usual", name: "Usual", base: "(a, b)", open: (run) => !run.closedLow && !run.closedHigh },
  { id: "sorgenfrey", name: "Sorgenfrey", base: "[a, b)", open: (run) => !run.closedHigh },
  { id: "superior", name: "Límite superior", base: "(a, b]", open: (run) => !run.closedLow },
  { id: "discreta", name: "Discreta", base: "{x}", open: () => true },
]
export const isOpenIn = (id: SourceId, runs: Run[]) => runs.every(SOURCES.find((source) => source.id === id)!.open)
// Con estas topologías solo puede fallar en los puntos donde se juntan dos trozos: se mira un entorno pequeño de su imagen.
export const isContinuous = (pieces: Piece[], id: SourceId) =>
  pieces.flatMap(({ from, to, f }) => [from, to].filter(Number.isFinite).map(f)).every((y) => isOpenIn(id, preimage(pieces, y - 0.05, y + 0.05)))

// --- Compacidad: recubrimientos de [0, 1] ---

export type Interval = { low: number; high: number }
// Lo que queda de [0, 1] sin tapar por intervalos abiertos. Cada hueco incluye sus extremos.
export function gaps(intervals: Interval[]): Interval[] {
  const holes: Interval[] = []
  let reached = 0
  while (reached <= 1) {
    const far = Math.max(...intervals.filter(({ low }) => low < reached).map(({ high }) => high), -Infinity)
    if (far > reached) {
      reached = far
      continue
    }
    const next = Math.min(...intervals.filter(({ low }) => low >= reached).map(({ low }) => low), Infinity)
    holes.push({ low: reached, high: Math.min(next, 1) })
    if (next >= 1) break
    reached = Math.max(...intervals.filter(({ low }) => low === next).map(({ high }) => high))
  }
  return holes
}
export const covers = (intervals: Interval[]) => gaps(intervals).length === 0

// Subrecubrimiento con el menor número posible: avanzar siempre con el que llega más lejos.
export function fewest(intervals: Interval[]): number[] {
  const chosen: number[] = []
  for (let reached = 0; reached <= 1; ) {
    let best = -1
    intervals.forEach(({ low, high }, i) => {
      if (low < reached && high > reached && (best < 0 || high > intervals[best].high)) best = i
    })
    if (best < 0) return []
    chosen.push(best)
    reached = intervals[best].high
  }
  return chosen
}

export const FAMILY = 10
// Recubrimientos distintos según la semilla, con solapes que se ven y que piden entre 4 y 5 intervalos.
export function randomCovering(seed: number): Interval[] {
  const random = seededRandom(seed * 7919 + 13)
  for (;;) {
    const intervals = Array.from({ length: FAMILY }, () => {
      const [center, half] = [random(), 0.07 + random() * 0.12]
      return { low: Math.max(center - half, -0.12), high: Math.min(center + half, 1.12) }
    })
    const needed = fewest(intervals).length
    if (needed >= 4 && needed <= 5 && fewest(intervals.map(({ low, high }) => ({ low: low + 0.012, high: high - 0.012 }))).length === needed) return intervals
  }
}
// El primer n con x ∈ (1/n, 2).
export const firstCovering = (x: number) => Math.floor(1 / x + 1e-9) + 1

// --- Cociente: superficies que salen de pegar los lados de un cuadrado ---

// Un hilo de longitud `size` que se curva: con `curl` = 1 es una circunferencia centrada en el origen.
export function bend(s: number, curl: number, size: number): { along: number; toward: number; angle: number } {
  const angle = 2 * Math.PI * curl * s
  if (curl < 1e-6) return { along: s * size, toward: 0, angle }
  const radius = size / (2 * Math.PI * curl)
  return { along: radius * Math.sin(angle), toward: radius * (1 - Math.cos(angle)) - (curl * size) / (2 * Math.PI), angle }
}

export type SurfaceId = "cilindro" | "mobius" | "toro"
const part = (t: number, from: number, to: number) => Math.min(Math.max((t - from) / (to - from), 0), 1)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
// Punto (u, v) del cuadrado [−½, ½]² cuando lleva `t` de 0 (plano) a 1 (pegado). Vale también fuera del cuadrado:
// ahí la superficie da otra vuelta.
export function surface(id: SurfaceId, t: number): (u: number, v: number) => Vec3 {
  const [roll, turn] = id === "toro" ? [part(t, 0, 0.5), part(t, 0.5, 1)] : [0, t]
  const size = mix(2, { cilindro: 3.8, mobius: 5, toro: 5 }[id], turn)
  const width = mix(2, { cilindro: 1.5, mobius: 1, toro: 2.1 }[id], turn)
  return (u, v) => {
    const { along, toward, angle } = bend(u, turn, size)
    // El tubo gira sobre sí mismo mientras se cierra, para que la costura quede arriba, a la vista.
    const [open, lean] = [bend(v, roll, width), (Math.PI / 2) * roll]
    const tube = { along: open.along * Math.cos(lean) + open.toward * Math.sin(lean), toward: open.toward * Math.cos(lean) - open.along * Math.sin(lean) }
    const twist = id === "mobius" ? Math.PI * u * turn : 0
    // Perpendicular a la línea central: hacia arriba y hacia dentro de la curva.
    const [up, inward] = [tube.along * Math.cos(twist), tube.toward + tube.along * Math.sin(twist)]
    return [along - inward * Math.sin(angle), -toward - inward * Math.cos(angle), up]
  }
}
// En qué puntos del cuadrado, prolongado, se repite (u, v) al pegar los lados.
export function repeats(id: SurfaceId, [u, v]: Vec): Vec[] {
  const sides = [0, -1, 1].map((k): Vec => [u + k, id === "mobius" && k ? -v : v])
  return id === "toro" ? sides.flatMap(([x, y]) => [0, -1, 1].map((k): Vec => [x, y + k])) : sides
}
// Cuántos trozos de una mancha redonda se ven en el cuadrado.
export const patchPieces = (id: SurfaceId, at: Vec, radius: number) =>
  repeats(id, at).filter(([x, y]) => Math.hypot(Math.max(Math.abs(x) - 0.5, 0), Math.max(Math.abs(y) - 0.5, 0)) < radius).length

// Vista desde delante, girada `yaw` y algo por encima. El tercer número es lo cerca que está de quien mira.
export function project([x, y, z]: Vec3, yaw: number, pitch: number): Vec3 {
  const [side, depth] = [x * Math.cos(yaw) - y * Math.sin(yaw), x * Math.sin(yaw) + y * Math.cos(yaw)]
  return [side, z * Math.cos(pitch) + depth * Math.sin(pitch), z * Math.sin(pitch) - depth * Math.cos(pitch)]
}
// Cuánta luz recibe un cuadrilátero ya proyectado, de 0 a 1.
export function light([a, b, c, d]: Vec3[]): number {
  const [p, q] = [[0, 1, 2].map((i) => c[i] - a[i]), [0, 1, 2].map((i) => d[i] - b[i])]
  const normal = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
  const size = Math.hypot(...normal)
  return size < 1e-12 ? 0 : Math.abs(-0.35 * normal[0] + 0.5 * normal[1] + 0.79 * normal[2]) / size
}

// --- Métricas en el plano ---

export type MetricId = "euclidea" | "taxi" | "maximo" | "discreta"
export const METRICS: { id: MetricId; text: string; distance: (dx: number, dy: number) => number }[] = [
  { id: "euclidea", text: "Euclídea", distance: Math.hypot },
  { id: "taxi", text: "Del taxi", distance: (dx, dy) => Math.abs(dx) + Math.abs(dy) },
  { id: "maximo", text: "Del máximo", distance: (dx, dy) => Math.max(Math.abs(dx), Math.abs(dy)) },
  { id: "discreta", text: "Discreta", distance: (dx, dy) => (dx || dy ? 1 : 0) },
]
