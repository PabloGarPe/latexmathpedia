// Cálculos de las animaciones de Programación Matemática: regiones del plano dadas por a·x ≤ b con x ≥ 0, la recta que se
// empuja, el paso del símplex por una arista y el espacio de requerimientos. Con los ejemplos de los apuntes.

export type Vec = [number, number]
export type Row = { a: Vec; b: number }
export type Pair = [number, number]

const EPS = 1e-9
const dot = (u: Vec, v: Vec) => u[0] * v[0] + u[1] * v[1]
const cross = (u: Vec, v: Vec) => u[0] * v[1] - u[1] * v[0]
export const plus = (p: Vec, v: Vec, size = 1): Vec => [p[0] + v[0] * size, p[1] + v[1] * size]
export const valueOf = dot

// Minimizar −x₁ − 3x₂ con x₁ + x₂ ≤ 6 y −x₁ + 2x₂ ≤ 8.
export const PUSHED: { c: Vec; rows: Row[] } = { c: [-1, -3], rows: [{ a: [1, 1], b: 6 }, { a: [-1, 2], b: 8 }] }
// Sin la primera restricción, la región no se acaba.
export const OPEN_ROWS = [PUSHED.rows[1]]
// El problema sin solución: −x₁ + 2x₂ ≤ 2, 2x₁ − x₂ ≤ 3 y x₂ ≥ 4.
export const WEDGE: Row[] = [{ a: [-1, 2], b: 2 }, { a: [2, -1], b: 3 }]
export const above = (k: number): Row => ({ a: [0, -1], b: -k })

// La parte de la región que cae en el cuadro [0, width] × [0, height].
export function regionOf(rows: Row[], [width, height]: Vec): Vec[] {
  let polygon: Vec[] = [[0, 0], [width, 0], [width, height], [0, height]]
  for (const { a, b } of rows) {
    const gap = (p: Vec) => dot(a, p) - b
    polygon = polygon.flatMap((p, i) => {
      const next = polygon[(i + 1) % polygon.length]
      const [here, there] = [gap(p), gap(next)]
      const kept = here <= EPS ? [p] : []
      return (here < -EPS && there > EPS) || (here > EPS && there < -EPS) ? [...kept, plus(p, [next[0] - p[0], next[1] - p[1]], here / (here - there))] : kept
    })
  }
  return polygon
}

// El trozo de la recta c·x = z que cae dentro del polígono: dos puntos, uno repetido si solo toca una esquina, o ninguno.
export function levelCut(polygon: Vec[], c: Vec, z: number): [Vec, Vec] | null {
  const touching = polygon.flatMap((p, i) => {
    const next = polygon[(i + 1) % polygon.length]
    const [here, there] = [dot(c, p) - z, dot(c, next) - z]
    if (Math.abs(here) < 1e-7) return [p]
    return here * there < 0 && Math.abs(there) >= 1e-7 ? [plus(p, [next[0] - p[0], next[1] - p[1]], here / (here - there))] : []
  })
  return touching.length ? [touching[0], touching[touching.length - 1]] : null
}

// Las variables del problema en forma estándar: x₁, x₂ y lo que falta para llegar a cada restricción.
export const variablesAt = (rows: Row[], p: Vec) => [p[0], p[1], ...rows.map(({ a, b }) => b - dot(a, p))]
export const isInside = (rows: Row[], p: Vec) => variablesAt(rows, p).every((value) => value >= -EPS)
// Cada variable vale 0 en una recta; `lines[j]` es la de la variable j.
const linesOf = (rows: Row[]): Row[] => [{ a: [1, 0], b: 0 }, { a: [0, 1], b: 0 }, ...rows]
// El punto en el que las dos variables valen 0.
export function crossing(rows: Row[], [i, j]: Pair): Vec | null {
  const [p, q] = [linesOf(rows)[i], linesOf(rows)[j]]
  const det = cross(p.a, q.a)
  return Math.abs(det) < EPS ? null : [(p.b * q.a[1] - q.b * p.a[1]) / det, (q.b * p.a[0] - p.b * q.a[0]) / det]
}
export function pairsOf(count: number): Pair[] {
  return Array.from({ length: count }, (_, i) => Array.from({ length: count - i - 1 }, (_, j): Pair => [i, i + j + 1])).flat()
}
export type Corner = { zeros: Pair; at: Vec }
export const cornersOf = (rows: Row[]): Corner[] =>
  pairsOf(rows.length + 2).flatMap((zeros) => {
    const at = crossing(rows, zeros)
    return at && isInside(rows, at) ? [{ zeros, at }] : []
  })
// El mínimo de c·x en las esquinas y todas las que lo alcanzan.
export function lowest(c: Vec, corners: Corner[]) {
  const value = Math.min(...corners.map(({ at }) => dot(c, at)))
  return { value, corners: corners.filter(({ at }) => dot(c, at) < value + 1e-7) }
}

// Un paso del símplex desde la esquina `zeros`: se suelta `entering` y la otra sigue a 0. `rate` es lo que cambia z por
// unidad (el coste reducido); `reach`, hasta dónde sube antes de que otra variable, `leaving`, llegue a 0.
export function edgeStep(rows: Row[], c: Vec, zeros: Pair, entering: number) {
  const kept = zeros[0] === entering ? zeros[1] : zeros[0]
  const start = crossing(rows, zeros) as Vec
  const wall = linesOf(rows)[kept].a
  const along: Vec = [wall[1], -wall[0]]
  const speed = (d: Vec) => variablesAt(rows, plus(start, d)).map((value, j) => value - variablesAt(rows, start)[j])
  const size = speed(along)[entering]
  const direction: Vec = [along[0] / size, along[1] / size]
  const now = variablesAt(rows, start)
  const change = speed(direction)
  let [reach, leaving] = [Infinity, -1]
  change.forEach((slope, j) => {
    if (j === entering || j === kept || slope > -EPS) return
    const limit = now[j] / -slope
    if (limit < reach) [reach, leaving] = [limit, j]
  })
  return { start, direction, reach, leaving, rate: dot(c, direction), zeros: [kept, leaving].sort((a, b) => a - b) as Pair }
}

// Espacio de requerimientos: 2x₁ + x₂ + x₃ = b₁ y −x₁ + 3x₂ + x₄ = b₂.
export const COLUMNS: Vec[] = [[2, -1], [1, 3], [1, 0], [0, 1]]
export const SYSTEMS: Record<"uno" | "dos", Vec> = { uno: [2, 3], dos: [-1, 2] }
export const rowsFor = (b: Vec): Row[] => [{ a: [2, 1], b: b[0] }, { a: [-1, 3], b: b[1] }]
export const mixOf = (columns: Vec[], amounts: number[]): Vec => columns.reduce((sum: Vec, column, j) => plus(sum, column, amounts[j]), [0, 0])
// Cuánto hace falta de cada una de las dos columnas para formar b.
export function amountsFor(u: Vec, v: Vec, b: Vec): Vec | null {
  const det = cross(u, v)
  return Math.abs(det) < EPS ? null : [cross(b, v) / det, cross(u, b) / det]
}
// Las parejas de columnas que forman b sin cantidades negativas.
export const holding = (columns: Vec[], b: Vec): Pair[] =>
  pairsOf(columns.length).filter(([i, j]) => amountsFor(columns[i], columns[j], b)?.every((value) => value >= -EPS))
export const inCone = (columns: Vec[], b: Vec) => holding(columns, b).length > 0

// Optimalidad: cada columna lleva delante su coste. Minimizar −2x₁ − 3x₂ con x₁ + 2x₂ ≤ 2 (o ≥ 2).
export const NEED = 2
export const PRICED: Record<"menor" | "mayor", Vec[]> = { menor: [[-2, 1], [-3, 2], [0, 1]], mayor: [[-2, 1], [-3, 2], [0, -1]] }
// Los costes que se pueden conseguir cumpliendo el requerimiento: el corte del cono con la altura NEED.
export function costRange(id: keyof typeof PRICED): Vec {
  const reached = PRICED[id].filter((column) => column[1] > 0).map(([cost, need]) => (cost * NEED) / need)
  // Una columna que baja se compensa con más de las otras: el corte se alarga hacia el lado de las que suben.
  return id === "menor" ? [Math.min(...reached), Math.max(...reached)] : [-Infinity, Math.max(...reached)]
}

// Un número como fracción si lo es con denominador pequeño: 14/3 y no 4,67.
export function fractionText(value: number) {
  for (let d = 1; d <= 15; d++) {
    const n = Math.round(value * d)
    if (Math.abs(value * d - n) < 1e-7) return `${n < 0 ? "−" : ""}${Math.abs(n)}${d > 1 ? `/${d}` : ""}`
  }
  return value.toFixed(2).replace(".", ",").replace("-", "−")
}
