// Relaciones binarias en un conjunto finito pequeño: reflexiva, simétrica, antisimétrica y transitiva (con el
// primer contraejemplo de cada una), clausura de equivalencia por pasos (reflexiva → simétrica → transitiva) y
// clases de equivalencia con el conjunto cociente. La relación es una matriz booleana n×n: M[i][j] = «i R j».

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const MAX_ELEMENTS = 16

export type Matrix = boolean[][]

export type Pair = [number, number]

export function parseElements(text: string): Parsed<string[]> {
  const items = text.split(/[\s,;]+/).filter((item) => item !== "")
  if (items.length === 0) return { ok: false, error: "Escribe los elementos del conjunto, separados por espacios o comas." }
  if (items.length > MAX_ELEMENTS) return { ok: false, error: `Hay demasiados elementos (máximo ${MAX_ELEMENTS}).` }
  if (items.some((item) => /[()~→]/.test(item))) return { ok: false, error: "Los elementos no pueden llevar paréntesis, «~» ni «→»." }
  const duplicate = items.find((item, index) => items.indexOf(item) !== index)
  if (duplicate !== undefined) return { ok: false, error: `El elemento «${duplicate}» está repetido.` }
  return { ok: true, value: items }
}

export const emptyMatrix = (n: number): Matrix => Array.from({ length: n }, () => Array.from({ length: n }, () => false))

const PAIR = /\(\s*([^,;()\s]+)\s*[,;]\s*([^,;()\s]+)\s*\)|([^\s,;()~→]+)\s*[~→]\s*([^\s,;()~→]+)/g

// Pares «(a, b)» o «a ~ b» (también «a → b»), separados por espacios, comas o saltos de línea.
export function parsePairs(text: string, elements: string[]): Parsed<Matrix> {
  const matrix = emptyMatrix(elements.length)
  const index = new Map(elements.map((element, i) => [element, i]))
  let leftover = text
  for (const match of text.matchAll(PAIR)) {
    const a = match[1] ?? match[3]
    const b = match[2] ?? match[4]
    const i = index.get(a)
    const j = index.get(b)
    if (i === undefined) return { ok: false, error: `«${a}» no es un elemento del conjunto.` }
    if (j === undefined) return { ok: false, error: `«${b}» no es un elemento del conjunto.` }
    matrix[i][j] = true
    leftover = leftover.replace(match[0], " ")
  }
  const rest = leftover.replace(/[\s,;]+/g, "")
  if (rest !== "") return { ok: false, error: `No entiendo «${rest.slice(0, 20)}». Escribe los pares como (a, b) o a ~ b.` }
  return { ok: true, value: matrix }
}

// n filas de n ceros y unos (separados o no por espacios).
export function parseMatrix(text: string, n: number): Parsed<Matrix> {
  const rows = text
    .split(/\r?\n/)
    .map((row) => row.trim())
    .filter((row) => row !== "")
  if (rows.length !== n) return { ok: false, error: `La matriz tiene que tener ${n} filas (una por elemento), y tiene ${rows.length}.` }
  const matrix: Matrix = []
  for (const [i, row] of rows.entries()) {
    const cells = row.replace(/[\s,;]+/g, "").split("")
    if (cells.some((cell) => cell !== "0" && cell !== "1")) return { ok: false, error: `La fila ${i + 1} solo puede llevar ceros y unos.` }
    if (cells.length !== n) return { ok: false, error: `La fila ${i + 1} tiene ${cells.length} columnas y tiene que tener ${n}.` }
    matrix.push(cells.map((cell) => cell === "1"))
  }
  return { ok: true, value: matrix }
}

export const matrixText = (matrix: Matrix) => matrix.map((row) => row.map((cell) => (cell ? "1" : "0")).join(" ")).join("\n")

export function pairsOf(matrix: Matrix): Pair[] {
  const pairs: Pair[] = []
  matrix.forEach((row, i) => row.forEach((cell, j) => cell && pairs.push([i, j])))
  return pairs
}

export type Violation = { pair: Pair; via?: number }

export type Properties = {
  // Los (i, i) que faltan.
  reflexive: { holds: boolean; missing: Pair[] }
  // i R j sin j R i.
  symmetric: { holds: boolean; missing: Pair[] }
  // i R j y j R i con i ≠ j.
  antisymmetric: { holds: boolean; violations: Pair[] }
  // i R j y j R k sin i R k (el par que falta es (i, k), y `via` es j).
  transitive: { holds: boolean; missing: Violation[] }
  isEquivalence: boolean
}

export function properties(matrix: Matrix): Properties {
  const n = matrix.length
  const reflexiveMissing: Pair[] = []
  const symmetricMissing: Pair[] = []
  const antisymmetricViolations: Pair[] = []
  const transitiveMissing: Violation[] = []
  const seen = new Set<string>()
  for (let i = 0; i < n; i++) {
    if (!matrix[i][i]) reflexiveMissing.push([i, i])
    for (let j = 0; j < n; j++) {
      if (matrix[i][j] && !matrix[j][i]) symmetricMissing.push([j, i])
      if (i < j && matrix[i][j] && matrix[j][i]) antisymmetricViolations.push([i, j])
      if (!matrix[i][j]) continue
      for (let k = 0; k < n; k++) {
        if (matrix[j][k] && !matrix[i][k] && !seen.has(`${i},${k}`)) {
          seen.add(`${i},${k}`)
          transitiveMissing.push({ pair: [i, k], via: j })
        }
      }
    }
  }
  const reflexive = { holds: reflexiveMissing.length === 0, missing: reflexiveMissing }
  const symmetric = { holds: symmetricMissing.length === 0, missing: symmetricMissing }
  const transitive = { holds: transitiveMissing.length === 0, missing: transitiveMissing }
  return {
    reflexive,
    symmetric,
    antisymmetric: { holds: antisymmetricViolations.length === 0, violations: antisymmetricViolations },
    transitive,
    isEquivalence: reflexive.holds && symmetric.holds && transitive.holds,
  }
}

export type ClosureStep = { name: "reflexiva" | "simétrica" | "transitiva"; added: Pair[]; matrix: Matrix }

export type EquivalenceClosure = { steps: ClosureStep[]; matrix: Matrix }

const copy = (matrix: Matrix): Matrix => matrix.map((row) => [...row])

function added(before: Matrix, after: Matrix): Pair[] {
  return pairsOf(after).filter(([i, j]) => !before[i][j])
}

// Clausura de equivalencia: la menor relación de equivalencia que contiene a R. Añadir los (i, i), después los
// simétricos y, al final, la clausura transitiva (Warshall): Warshall conserva la simetría, así que no hay que
// repetir ningún paso.
export function equivalenceClosure(matrix: Matrix): EquivalenceClosure {
  const n = matrix.length
  const reflexive = copy(matrix)
  for (let i = 0; i < n; i++) reflexive[i][i] = true
  const symmetric = copy(reflexive)
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (reflexive[i][j]) symmetric[j][i] = true
  const transitive = copy(symmetric)
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (transitive[i][k]) for (let j = 0; j < n; j++) if (transitive[k][j]) transitive[i][j] = true
  return {
    steps: [
      { name: "reflexiva", added: added(matrix, reflexive), matrix: reflexive },
      { name: "simétrica", added: added(reflexive, symmetric), matrix: symmetric },
      { name: "transitiva", added: added(symmetric, transitive), matrix: transitive },
    ],
    matrix: transitive,
  }
}

// Clases de una relación de equivalencia (en el orden en que aparece su primer elemento).
export function classesOf(matrix: Matrix): number[][] {
  const n = matrix.length
  const assigned = Array.from({ length: n }, () => false)
  const classes: number[][] = []
  for (let i = 0; i < n; i++) {
    if (assigned[i]) continue
    const members = Array.from({ length: n }, (_, j) => j).filter((j) => matrix[i][j])
    for (const j of members) assigned[j] = true
    classes.push(members)
  }
  return classes
}
