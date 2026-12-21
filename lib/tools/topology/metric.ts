import { add, equals, fraction, mul, parseFraction, sign, sub, toNumber, type Fraction } from "../algebra/fraction.ts"

// Espacios métricos: los cuatro axiomas en una matriz de distancias y las bolas, discos y esferas, tanto en un
// conjunto finito como en ℝ² con las métricas del curso. Se compara con fracciones exactas (la usual, elevada al
// cuadrado), porque lo que distingue la bola del disco es justo la igualdad.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

const abs = (x: Fraction): Fraction => (sign(x) < 0 ? sub(fraction(0), x) : x)
const compare = (a: Fraction, b: Fraction) => sign(sub(a, b))
const max = (a: Fraction, b: Fraction) => (compare(a, b) >= 0 ? a : b)

export type MetricCheck = {
  holds: boolean
  // D.1: d(x, y) < 0.
  negative: [number, number] | null
  // D.2: d(x, x) ≠ 0, o d(x, y) = 0 con x ≠ y.
  identity: [number, number] | null
  // D.3: d(x, y) ≠ d(y, x).
  symmetry: [number, number] | null
  // D.4: d(x, z) > d(x, y) + d(y, z), en la forma [x, y, z].
  triangle: [number, number, number] | null
  triangleFailures: number
}

export function checkMetric(d: Fraction[][]): MetricCheck {
  const n = d.length
  const indices = Array.from({ length: n }, (_, i) => i)
  const pairs = indices.flatMap((x) => indices.map((y): [number, number] => [x, y]))
  const negative = pairs.find(([x, y]) => sign(d[x][y]) < 0) ?? null
  const identity = pairs.find(([x, y]) => (x === y) !== (sign(d[x][y]) === 0)) ?? null
  const symmetry = pairs.find(([x, y]) => !equals(d[x][y], d[y][x])) ?? null
  const triangles = pairs.flatMap(([x, y]) => indices.filter((z) => compare(d[x][z], add(d[x][y], d[y][z])) > 0).map((z): [number, number, number] => [x, y, z]))
  return { holds: !negative && !identity && !symmetry && triangles.length === 0, negative, identity, symmetry, triangle: triangles[0] ?? null, triangleFailures: triangles.length }
}

export type Position = "ball" | "sphere" | "outside"

// Dónde está un punto a distancia d del centro: en la bola (d < ε), en la esfera (d = ε) o fuera del disco.
export const position = (distance: Fraction, radius: Fraction): Position => (compare(distance, radius) < 0 ? "ball" : equals(distance, radius) ? "sphere" : "outside")

// --- El plano ---

export type PlaneMetric = "usual" | "suma" | "maximo" | "discreta"
export const PLANE_METRICS: { id: PlaneMetric; label: string }[] = [
  { id: "usual", label: "Usual (euclídea)" },
  { id: "suma", label: "De la suma |x₁−y₁| + |x₂−y₂|" },
  { id: "maximo", label: "Del máximo" },
  { id: "discreta", label: "Discreta" },
]

export type Point = [Fraction, Fraction]

// La distancia o, en la usual, su cuadrado: sirve para comparar sin raíces.
export function comparable(metric: PlaneMetric, p: Point, q: Point): Fraction {
  const [dx, dy] = [abs(sub(p[0], q[0])), abs(sub(p[1], q[1]))]
  switch (metric) {
    case "usual":
      return add(mul(dx, dx), mul(dy, dy))
    case "suma":
      return add(dx, dy)
    case "maximo":
      return max(dx, dy)
    case "discreta":
      return fraction(sign(dx) === 0 && sign(dy) === 0 ? 0 : 1)
  }
}
export const comparableRadius = (metric: PlaneMetric, radius: Fraction) => (metric === "usual" ? mul(radius, radius) : radius)
export const realDistance = (metric: PlaneMetric, value: Fraction) => (metric === "usual" ? Math.sqrt(toNumber(value)) : toNumber(value))

export const planePosition = (metric: PlaneMetric, center: Point, p: Point, radius: Fraction): Position => position(comparable(metric, center, p), comparableRadius(metric, radius))

// d(x, A) y diam(A) en un conjunto finito, con los puntos que los alcanzan.
export function distanceToSet(metric: PlaneMetric, x: Point, set: Point[]) {
  let best = 0
  set.forEach((p, i) => {
    if (compare(comparable(metric, x, p), comparable(metric, x, set[best])) < 0) best = i
  })
  return { value: comparable(metric, x, set[best]), index: best }
}

export function diameter(metric: PlaneMetric, set: Point[]) {
  let result = { value: fraction(0), pair: [0, 0] as [number, number] }
  set.forEach((p, i) => set.forEach((q, j) => {
    const value = comparable(metric, p, q)
    if (i < j && compare(value, result.value) > 0) result = { value, pair: [i, j] }
  }))
  return result
}

export const MAX_PLANE_POINTS = 12

// «(1, 2) (3; 0,5)»: con coma decimal, las coordenadas se separan con «;».
export function parsePlanePoints(text: string, limit = MAX_PLANE_POINTS): Parsed<Point[]> {
  const points: Point[] = []
  let rest = text
  for (const match of text.matchAll(/\(([^()]*)\)/g)) {
    const parts = match[1].split(match[1].includes(";") ? ";" : ",").map(parseFraction)
    if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false, error: `No entiendo «${match[0].slice(0, 20)}». Escribe (1, 2); con coma decimal, (0,5; 2).` }
    points.push([parts[0], parts[1]])
    rest = rest.replace(match[0], " ")
  }
  const leftover = rest.replace(/[\s,;{}]+/g, "")
  if (leftover !== "") return { ok: false, error: `No entiendo «${leftover.slice(0, 16)}». Escribe los puntos como (1, 2).` }
  if (points.length === 0) return { ok: false, error: "Escribe al menos un punto, como (1, 2)." }
  if (points.length > limit) return { ok: false, error: limit === 1 ? "Escribe un solo punto." : `Como mucho ${limit} puntos.` }
  return { ok: true, value: points }
}
