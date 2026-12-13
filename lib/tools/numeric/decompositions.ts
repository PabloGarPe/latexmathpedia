// Descomposiciones LU (con pivoteo parcial), Cholesky y QR (Householder), normas matriciales y número
// de condición. Aritmética en coma flotante.

export type Real = number[][]

const zeros = (rows: number, columns: number): Real => Array.from({ length: rows }, () => new Array<number>(columns).fill(0))
export const transposeReal = (a: Real): Real => a[0].map((_, j) => a.map((row) => row[j]))
export const multiplyReal = (a: Real, b: Real): Real => a.map((row) => b[0].map((_, j) => row.reduce((sum, value, k) => sum + value * b[k][j], 0)))

// Lo que es ruido de redondeo se enseña como 0.
const tiny = (a: Real) => 1e-12 * Math.max(1e-300, ...a.flat().map(Math.abs))
const clean = (m: Real, tolerance: number): Real => m.map((row) => row.map((value) => (Math.abs(value) <= tolerance ? 0 : value)))

// P·A = L·U. `permutation[i]` es la fila de A que acaba en la posición i.
export function luDecomposition(a: Real) {
  const n = a.length
  const u = a.map((row) => [...row])
  const l = zeros(n, n)
  const permutation = a.map((_, i) => i)
  const tolerance = tiny(a)
  let swaps = 0
  let singular = false
  for (let k = 0; k < n; k++) {
    let p = k
    for (let i = k + 1; i < n; i++) if (Math.abs(u[i][k]) > Math.abs(u[p][k])) p = i
    if (Math.abs(u[p][k]) <= tolerance) {
      singular = true
      for (let i = k; i < n; i++) u[i][k] = 0
      continue
    }
    if (p !== k) {
      ;[u[k], u[p]] = [u[p], u[k]]
      ;[l[k], l[p]] = [l[p], l[k]]
      ;[permutation[k], permutation[p]] = [permutation[p], permutation[k]]
      swaps++
    }
    for (let i = k + 1; i < n; i++) {
      const factor = u[i][k] / u[k][k]
      l[i][k] = factor
      u[i] = u[i].map((value, j) => (j === k ? 0 : value - factor * u[k][j]))
    }
  }
  for (let i = 0; i < n; i++) l[i][i] = 1
  return { l: clean(l, 1e-14), u: clean(u, tolerance), permutation, swaps, singular }
}

// A = L·Lᵀ, solo para matrices simétricas definidas positivas.
export function cholesky(a: Real): { ok: true; l: Real } | { ok: false; error: string } {
  const n = a.length
  if (a.some((row) => row.length !== n)) return { ok: false, error: "Cholesky necesita una matriz cuadrada." }
  if (a.some((row, i) => row.some((value, j) => value !== a[j][i]))) return { ok: false, error: "A no es simétrica: no tiene factorización de Cholesky." }
  const l = zeros(n, n)
  const tolerance = tiny(a)
  for (let j = 0; j < n; j++) {
    const pivot = a[j][j] - l[j].slice(0, j).reduce((sum, value) => sum + value * value, 0)
    if (pivot <= tolerance) return { ok: false, error: `A no es definida positiva: el pivote ${j + 1} sale ${pivot <= -tolerance ? "negativo" : "nulo"}.` }
    l[j][j] = Math.sqrt(pivot)
    for (let i = j + 1; i < n; i++) l[i][j] = (a[i][j] - l[i].slice(0, j).reduce((sum, value, k) => sum + value * l[j][k], 0)) / l[j][j]
  }
  return { ok: true, l }
}

// A = Q·R (m ≥ n) con reflexiones de Householder: Q de m×n con columnas ortonormales y R triangular
// superior de n×n con la diagonal no negativa.
export function qrDecomposition(a: Real) {
  const m = a.length
  const n = a[0].length
  const r = a.map((row) => [...row])
  const q: Real = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => (i === j ? 1 : 0)))
  const tolerance = tiny(a)
  for (let k = 0; k < Math.min(n, m - 1); k++) {
    const column = r.slice(k).map((row) => row[k])
    const norm = Math.hypot(...column)
    if (norm <= tolerance) continue
    const v = [...column]
    v[0] += column[0] >= 0 ? norm : -norm
    const beta = 2 / v.reduce((sum, value) => sum + value * value, 0)
    for (let j = 0; j < n; j++) {
      const dot = beta * v.reduce((sum, value, i) => sum + value * r[k + i][j], 0)
      v.forEach((value, i) => (r[k + i][j] -= dot * value))
    }
    for (let i = 0; i < m; i++) {
      const dot = beta * v.reduce((sum, value, t) => sum + value * q[i][k + t], 0)
      v.forEach((value, t) => (q[i][k + t] -= dot * value))
    }
  }
  for (let k = 0; k < n; k++) {
    if (r[k][k] >= 0) continue
    r[k] = r[k].map((value) => -value)
    for (let i = 0; i < m; i++) q[i][k] = -q[i][k]
  }
  return {
    q: clean(q.map((row) => row.slice(0, n)), 1e-14),
    r: clean(r.slice(0, n), tolerance),
    rankDeficient: r.slice(0, n).some((row, k) => Math.abs(row[k]) <= tolerance),
  }
}

// Autovalores de una matriz simétrica por rotaciones de Jacobi, de mayor a menor.
export function symmetricEigenvalues(input: Real): number[] {
  const a = input.map((row) => [...row])
  const n = a.length
  const scale = Math.max(1e-300, ...a.flat().map(Math.abs))
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off = Math.max(off, Math.abs(a[p][q]))
    if (off <= 1e-15 * scale) break
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (a[p][q] === 0) continue
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q])
        const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1))
        const c = 1 / Math.sqrt(t * t + 1)
        const s = t * c
        for (let k = 0; k < n; k++) {
          const [akp, akq] = [a[k][p], a[k][q]]
          a[k][p] = c * akp - s * akq
          a[k][q] = s * akp + c * akq
        }
        for (let k = 0; k < n; k++) {
          const [apk, aqk] = [a[p][k], a[q][k]]
          a[p][k] = c * apk - s * aqk
          a[q][k] = s * apk + c * aqk
        }
      }
    }
  }
  return a.map((row, i) => row[i]).sort((x, y) => y - x)
}

const sum = (values: number[]) => values.reduce((total, value) => total + Math.abs(value), 0)

export function norms(a: Real) {
  return {
    one: Math.max(...transposeReal(a).map(sum)),
    infinity: Math.max(...a.map(sum)),
    frobenius: Math.hypot(...a.flat()),
    // Norma espectral: el mayor valor singular.
    two: Math.sqrt(Math.max(0, symmetricEigenvalues(multiplyReal(transposeReal(a), a))[0])),
  }
}

// κ(A) = ‖A‖·‖A⁻¹‖. La inversa se pasa ya calculada (de forma exacta) para no arrastrar redondeos.
export function conditionNumbers(a: Real, inverse: Real) {
  const x = norms(a)
  const y = norms(inverse)
  return { one: x.one * y.one, infinity: x.infinity * y.infinity, frobenius: x.frobenius * y.frobenius, two: x.two * y.two }
}
