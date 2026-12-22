// Códigos lineales sobre 𝔽q: matriz generatriz y de control, forma estándar, pesos, dual con la identidad de
// MacWilliams, cotas, automorfismos y descodificación por síndrome y líder.

import { codeField } from "./field.ts"
import { ballSize, correctable, distance, parseWord, weight, type Parsed, type Word } from "./words.ts"

export type Matrix = number[][]

export const MAX_CODE_LENGTH = 32
export const MAX_ENUMERATED = 60_000

export function parseCodeMatrix(text: string, q: number): Parsed<Matrix> {
  const lines = text.split(/[\n;]+/).map((l) => l.trim()).filter(Boolean)
  if (!lines.length) return { ok: false, error: "Escribe la matriz, una fila por línea." }
  const rows: Matrix = []
  for (const [i, line] of lines.entries()) {
    const row = parseWord(line, `La fila ${i + 1}`, q, rows[0]?.length)
    if (!row.ok) return row
    rows.push(row.value)
  }
  if (rows[0].length > MAX_CODE_LENGTH) return { ok: false, error: `Como mucho ${MAX_CODE_LENGTH} columnas.` }
  if (!rows.some((r) => weight(r))) return { ok: false, error: "La matriz no puede ser nula." }
  return { ok: true, value: rows }
}

// Escalonada reducida (sin filas nulas) y las columnas de los pivotes.
export function rowReduce(q: number, matrix: Matrix): { rows: Matrix; pivots: number[] } {
  const F = codeField(q)
  const rows = matrix.map((r) => [...r])
  const pivots: number[] = []
  const n = rows[0]?.length ?? 0
  for (let c = 0; c < n && pivots.length < rows.length; c++) {
    const r = pivots.length
    const found = rows.findIndex((row, i) => i >= r && row[c] !== 0)
    if (found < 0) continue
    ;[rows[r], rows[found]] = [rows[found], rows[r]]
    const pivot = rows[r][c]
    rows[r] = rows[r].map((x) => F.div(x, pivot))
    rows.forEach((row, i) => {
      if (i !== r && row[c]) rows[i] = row.map((x, j) => F.sub(x, F.mul(row[c], rows[r][j])))
    })
    pivots.push(c)
  }
  return { rows: rows.slice(0, pivots.length), pivots }
}

// Base de las palabras x con matriz·xᵗ = 0.
export function kernel(q: number, matrix: Matrix, n = matrix[0]?.length ?? 0): Matrix {
  const F = codeField(q)
  const { rows, pivots } = rowReduce(q, matrix)
  const free = Array.from({ length: n }, (_, i) => i).filter((c) => !pivots.includes(c))
  return free.map((f) => {
    const x = Array.from({ length: n }, () => 0)
    x[f] = 1
    pivots.forEach((c, r) => (x[c] = F.neg(rows[r][f])))
    return x
  })
}

export function timesVector(q: number, matrix: Matrix, x: Word): Word {
  const F = codeField(q)
  return matrix.map((row) => row.reduce((sum, a, i) => F.add(sum, F.mul(a, x[i])), 0))
}

export function encode(q: number, G: Matrix, information: Word): Word {
  const F = codeField(q)
  return G[0].map((_, c) => information.reduce((sum, a, r) => F.add(sum, F.mul(a, G[r][c])), 0))
}

export const addWords = (q: number, x: Word, y: Word) => x.map((a, i) => codeField(q).add(a, y[i]))
export const subWords = (q: number, x: Word, y: Word) => x.map((a, i) => codeField(q).sub(a, y[i]))

// Todas las palabras del código generado por G, la información en orden lexicográfico. Null si son demasiadas.
export function codewords(q: number, G: Matrix, n: number): Matrix | null {
  if (q ** G.length > MAX_ENUMERATED) return null
  const F = codeField(q)
  let words: Matrix = [Array.from({ length: n }, () => 0)]
  for (const row of G) {
    const multiples = Array.from({ length: q }, (_, a) => row.map((x) => F.mul(a, x)))
    words = words.flatMap((w) => multiples.map((m) => w.map((x, i) => F.add(x, m[i]))))
  }
  return words
}

export function weightCounts(words: Matrix, n: number): bigint[] {
  const counts = Array.from({ length: n + 1 }, () => 0)
  for (const w of words) counts[weight(w)]++
  return counts.map(BigInt)
}

// Identidad de MacWilliams: W⊥(X, Y) = q⁻ᵏ·W(Y − X, Y + (q − 1)X), con W(X, Y) = Σ Aᵢ XⁱYⁿ⁻ⁱ.
export function macWilliams(q: number, counts: bigint[]): bigint[] {
  const n = counts.length - 1
  const size = counts.reduce((a, b) => a + b, BigInt(0))
  const times = (a: bigint[], b: bigint[]) => {
    const result = Array.from({ length: a.length + b.length - 1 }, () => BigInt(0))
    a.forEach((x, i) => b.forEach((y, j) => (result[i + j] += x * y)))
    return result
  }
  const powers = (base: bigint[]) => {
    const list = [[BigInt(1)]]
    for (let i = 0; i < n; i++) list.push(times(list[i], base))
    return list
  }
  const [minus, plus] = [powers([BigInt(1), BigInt(-1)]), powers([BigInt(1), BigInt(q - 1)])]
  const total = Array.from({ length: n + 1 }, () => BigInt(0))
  counts.forEach((a, i) => a && times(minus[i], plus[n - i]).forEach((c, j) => (total[j] += a * c)))
  return total.map((c) => c / size)
}

export const minimumWeight = (counts: bigint[]) => {
  const d = counts.findIndex((c, i) => i > 0 && c > BigInt(0))
  return d < 0 ? null : d
}

export type LinearCode = {
  q: number
  n: number
  k: number
  // G y H escalonadas reducidas, y las columnas de información.
  G: Matrix
  H: Matrix
  information: number[]
  // G = (I | A) sin mover columnas.
  systematic: boolean
  // Permutación de columnas (desde 0) que lleva G a (I | A), y esas matrices.
  order: number[]
  standardG: Matrix
  standardH: Matrix
  weights: bigint[] | null
  dualWeights: bigint[] | null
  d: number | null
  dualD: number | null
  selfOrthogonal: boolean
  selfDual: boolean
}

export function linearCode(q: number, n: number, matrix: Matrix, kind: "G" | "H"): LinearCode {
  const F = codeField(q)
  const { rows: G, pivots } = rowReduce(q, kind === "G" ? matrix : kernel(q, matrix, n))
  const k = G.length
  const H = rowReduce(q, k ? kernel(q, G, n) : Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))).rows
  const rest = Array.from({ length: n }, (_, i) => i).filter((c) => !pivots.includes(c))
  const order = [...pivots, ...rest]
  const standardG = G.map((row) => order.map((c) => row[c]))
  // H = (−Aᵗ | I).
  const standardH = rest.map((_, r) => [...G.map((_, i) => F.neg(standardG[i][k + r])), ...rest.map((_, j) => (j === r ? 1 : 0))])
  // Se enumera el código o su dual, el que sea más pequeño, y el otro sale por MacWilliams.
  let weights: bigint[] | null = null
  let dualWeights: bigint[] | null = null
  const direct = k <= n - k
  const words = codewords(q, direct ? G : H, n)
  if (words) {
    const counts = weightCounts(words, n)
    const other = macWilliams(q, counts)
    ;[weights, dualWeights] = direct ? [counts, other] : [other, counts]
  }
  const selfOrthogonal = G.every((row) => timesVector(q, G, row).every((c) => c === 0))
  return {
    q, n, k, G, H,
    information: pivots,
    systematic: pivots.every((c, i) => c === i),
    order, standardG, standardH, weights, dualWeights,
    d: weights && minimumWeight(weights),
    dualD: dualWeights && minimumWeight(dualWeights),
    selfOrthogonal,
    selfDual: selfOrthogonal && 2 * k === n,
  }
}

// Modificaciones: añadir un dígito de control, quitar una coordenada o quedarse con las palabras que tienen un 0 en ella.
export function extendCode(q: number, G: Matrix): Matrix {
  const F = codeField(q)
  return G.map((row) => [...row, F.neg(row.reduce((a, b) => F.add(a, b), 0))])
}
export const punctureCode = (G: Matrix, position: number): Matrix => G.map((row) => row.filter((_, c) => c !== position))
export function shortenCode(q: number, H: Matrix, position: number): Matrix {
  // Recortar el código es perforar su matriz de control.
  return kernel(q, H.map((row) => row.filter((_, c) => c !== position)))
}

// Cotas para un [n, k, d]q: Singleton (se alcanza en los MDS) y Hamming (en los perfectos).
export function bounds({ q, n, k, d }: { q: number; n: number; k: number; d: number }): { singleton: number; mds: boolean; ball: bigint; perfect: boolean; room: bigint } {
  const t = correctable(d)
  const ball = ballSize(q, n, t)
  return { singleton: n - k + 1, mds: d === n - k + 1, ball, perfect: ball === BigInt(q) ** BigInt(n - k), room: BigInt(q) ** BigInt(n - k) }
}

export const MAX_AUTOMORPHISM_LENGTH = 8

// Permutaciones de coordenadas que dejan el código igual, por búsqueda con poda por las columnas de la matriz de control.
export function automorphisms(code: LinearCode): number[][] | null {
  const { n, q, G, H } = code
  if (n > MAX_AUTOMORPHISM_LENGTH) return null
  const result: number[][] = []
  const permutation: number[] = []
  const used = new Set<number>()
  const visit = () => {
    if (permutation.length === n) {
      // permutation[i] es la posición a la que va la coordenada i.
      const moved = G.map((row) => {
        const image = Array.from({ length: n }, () => 0)
        row.forEach((x, i) => (image[permutation[i]] = x))
        return image
      })
      if (moved.every((row) => timesVector(q, H, row).every((c) => c === 0))) result.push([...permutation])
      return
    }
    for (let i = 0; i < n; i++) {
      if (used.has(i)) continue
      used.add(i)
      permutation.push(i)
      visit()
      permutation.pop()
      used.delete(i)
    }
  }
  visit()
  return result
}

export function cycleText(permutation: number[]): string {
  const seen = new Set<number>()
  const cycles: string[] = []
  permutation.forEach((_, start) => {
    if (seen.has(start)) return
    const cycle: number[] = []
    for (let i = start; !seen.has(i); i = permutation[i]) {
      seen.add(i)
      cycle.push(i + 1)
    }
    if (cycle.length > 1) cycles.push(`(${cycle.join(" ")})`)
  })
  return cycles.join("") || "id"
}

// ---------------------------------------------------------------------------------------------------------------
// Síndromes

export const MAX_SYNDROMES = 4096

export type Coset = { syndrome: Word; leader: Word; weight: number; leaders: number }

// Un líder (error de peso mínimo) por síndrome: se recorren los errores por peso hasta que no falta ningún síndrome.
export function cosetLeaders(q: number, H: Matrix, n: number): Coset[] | null {
  const total = q ** H.length
  if (total > MAX_SYNDROMES) return null
  const F = codeField(q)
  const table = new Map<string, Coset>()
  const columns = Array.from({ length: n }, (_, c) => H.map((row) => row[c]))
  const visit = (start: number, left: number, error: Word, syndrome: Word, size: number) => {
    if (left === 0) {
      const id = syndrome.join()
      const known = table.get(id)
      if (!known) table.set(id, { syndrome, leader: [...error], weight: size, leaders: 1 })
      else if (known.weight === size) known.leaders++
      return
    }
    for (let i = start; i <= n - left; i++) {
      for (let a = 1; a < q; a++) {
        error[i] = a
        visit(i + 1, left - 1, error, syndrome.map((s, r) => F.add(s, F.mul(a, columns[i][r]))), size)
      }
      error[i] = 0
    }
  }
  for (let size = 0; size <= n && table.size < total; size++) visit(0, size, Array.from({ length: n }, () => 0), H.map(() => 0), size)
  return [...table.values()]
}

export function leaderDecode(q: number, H: Matrix, cosets: Coset[], received: Word): { syndrome: Word; coset: Coset; word: Word } {
  const syndrome = timesVector(q, H, received)
  const coset = cosets.find((c) => distance(c.syndrome, syndrome) === 0)!
  return { syndrome, coset, word: subWords(q, received, coset.leader) }
}
