// Coste de los algoritmos del tema 6: un contador instrumentado que ejecuta de verdad cada algoritmo para
// n pequeño y cuenta las operaciones (sumas y restas, productos, divisiones y raíces), la fórmula exacta de
// cada uno y la recurrencia del determinante por menores.

export type Counter = { add: number; mul: number; div: number; sqrt: number }
export const newCounter = (): Counter => ({ add: 0, mul: 0, div: 0, sqrt: 0 })
export const totalOps = (c: Counter) => c.add + c.mul + c.div + c.sqrt

export type Real = number[][]

export const ALGORITHMS = ["determinante", "lu", "ldlt", "cholesky", "qr", "progresiva", "regresiva", "producto"] as const
export type Algorithm = (typeof ALGORITHMS)[number]

// Una matriz con diagonal dominante y simétrica definida positiva, determinista, para que todos los
// algoritmos funcionen sin pivoteo: a_ij = 1/(1 + |i − j|) fuera de la diagonal y n en la diagonal.
export function testMatrix(n: number): Real {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? n : 1 / (1 + Math.abs(i - j)))))
}

// Determinante por desarrollo por la primera fila: T(n) = n·T(n−1) + 2n − 1.
export function determinantByMinors(a: Real, c: Counter): number {
  const n = a.length
  if (n === 1) return a[0][0]
  let sum = 0
  for (let j = 0; j < n; j++) {
    const minor = a.slice(1).map((row) => row.filter((_, k) => k !== j))
    const term = a[0][j] * determinantByMinors(minor, c)
    c.mul++
    if (j === 0) sum = term
    else {
      sum += j % 2 ? -term : term
      c.add++
    }
  }
  return sum
}

// Eliminación gaussiana sin pivoteo: A = L·U.
export function luCounted(a: Real, c: Counter) {
  const n = a.length
  const u = a.map((row) => [...row])
  const l: Real = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
  for (let k = 0; k < n - 1; k++) {
    for (let i = k + 1; i < n; i++) {
      l[i][k] = u[i][k] / u[k][k]
      c.div++
      for (let j = k + 1; j < n; j++) {
        u[i][j] -= l[i][k] * u[k][j]
        c.mul++
        c.add++
      }
      u[i][k] = 0
    }
  }
  return { l, u }
}

// A = L·D·Lᵀ, por columnas: v_k = l_jk·d_k, d_j = a_jj − Σ l_jk·v_k, l_ij = (a_ij − Σ l_ik·v_k)/d_j.
export function ldltCounted(a: Real, c: Counter) {
  const n = a.length
  const l: Real = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
  const d = new Array<number>(n).fill(0)
  for (let j = 0; j < n; j++) {
    const v: number[] = []
    for (let k = 0; k < j; k++) {
      v.push(l[j][k] * d[k])
      c.mul++
    }
    d[j] = a[j][j]
    for (let k = 0; k < j; k++) {
      d[j] -= l[j][k] * v[k]
      c.mul++
      c.add++
    }
    for (let i = j + 1; i < n; i++) {
      let sum = a[i][j]
      for (let k = 0; k < j; k++) {
        sum -= l[i][k] * v[k]
        c.mul++
        c.add++
      }
      l[i][j] = sum / d[j]
      c.div++
    }
  }
  return { l, d }
}

// A = G·Gᵀ por columnas, con g_jj > 0.
export function choleskyCounted(a: Real, c: Counter) {
  const n = a.length
  const g: Real = Array.from({ length: n }, () => new Array<number>(n).fill(0))
  for (let j = 0; j < n; j++) {
    let pivot = a[j][j]
    for (let k = 0; k < j; k++) {
      pivot -= g[j][k] * g[j][k]
      c.mul++
      c.add++
    }
    g[j][j] = Math.sqrt(pivot)
    c.sqrt++
    for (let i = j + 1; i < n; i++) {
      let sum = a[i][j]
      for (let k = 0; k < j; k++) {
        sum -= g[i][k] * g[j][k]
        c.mul++
        c.add++
      }
      g[i][j] = sum / g[j][j]
      c.div++
    }
  }
  return { g }
}

// QR por Gram-Schmidt clásico de una matriz m×n (m ≥ n).
export function qrCounted(a: Real, c: Counter) {
  const m = a.length
  const n = a[0].length
  const q: number[][] = []
  const r: Real = Array.from({ length: n }, () => new Array<number>(n).fill(0))
  for (let j = 0; j < n; j++) {
    let v = a.map((row) => row[j])
    const original = [...v]
    for (let i = 0; i < j; i++) {
      let dot = 0
      for (let k = 0; k < m; k++) {
        dot += q[i][k] * original[k]
        c.mul++
        if (k > 0) c.add++
      }
      r[i][j] = dot
      v = v.map((value, k) => {
        c.mul++
        c.add++
        return value - dot * q[i][k]
      })
    }
    let sum = 0
    for (let k = 0; k < m; k++) {
      sum += v[k] * v[k]
      c.mul++
      if (k > 0) c.add++
    }
    r[j][j] = Math.sqrt(sum)
    c.sqrt++
    q.push(
      v.map((value) => {
        c.div++
        return value / r[j][j]
      }),
    )
  }
  return { q, r }
}

// L·y = b con L triangular inferior de diagonal 1.
export function forwardCounted(l: Real, b: number[], c: Counter): number[] {
  const y: number[] = []
  for (let i = 0; i < l.length; i++) {
    let sum = b[i]
    for (let j = 0; j < i; j++) {
      sum -= l[i][j] * y[j]
      c.mul++
      c.add++
    }
    y.push(sum)
  }
  return y
}

// U·x = y con U triangular superior.
export function backwardCounted(u: Real, y: number[], c: Counter): number[] {
  const n = u.length
  const x = new Array<number>(n).fill(0)
  for (let i = n - 1; i >= 0; i--) {
    let sum = y[i]
    for (let j = i + 1; j < n; j++) {
      sum -= u[i][j] * x[j]
      c.mul++
      c.add++
    }
    x[i] = sum / u[i][i]
    c.div++
  }
  return x
}

export function productCounted(a: Real, b: Real, c: Counter): Real {
  return a.map((row) =>
    b[0].map((_, j) => {
      let sum = 0
      for (let k = 0; k < row.length; k++) {
        sum += row[k] * b[k][j]
        c.mul++
        if (k > 0) c.add++
      }
      return sum
    }),
  )
}

export const MAX_COFACTOR_N = 9

// Cuenta de verdad las operaciones de un algoritmo para una matriz de n×n (QR: de m×n con m = n).
export function countOperations(algorithm: Algorithm, n: number): Counter {
  const c = newCounter()
  const a = testMatrix(n)
  const b = new Array<number>(n).fill(1)
  if (algorithm === "determinante") determinantByMinors(a, c)
  else if (algorithm === "lu") luCounted(a, c)
  else if (algorithm === "ldlt") ldltCounted(a, c)
  else if (algorithm === "cholesky") choleskyCounted(a, c)
  else if (algorithm === "qr") qrCounted(a, c)
  else if (algorithm === "progresiva") forwardCounted(luCounted(a, newCounter()).l, b, c)
  else if (algorithm === "regresiva") backwardCounted(luCounted(a, newCounter()).u, b, c)
  else productCounted(a, a, c)
  return c
}

// Número exacto de operaciones de cada algoritmo tal como está escrito arriba (deducido a mano).
export function exactCount(algorithm: Algorithm, n: number, m = n): number {
  switch (algorithm) {
    case "determinante":
      return recurrence(n)
    case "lu":
      return (n * (n - 1) * (4 * n + 1)) / 6
    case "ldlt":
      return (n * (n - 1) * (n + 4)) / 3
    case "cholesky":
      return n ** 3 - (n * (n - 1) * (4 * n + 1)) / 6
    case "qr":
      return ((4 * m - 1) * n * (n - 1)) / 2 + 3 * m * n
    case "progresiva":
      return n * (n - 1)
    case "regresiva":
      return n * n
    case "producto":
      return 2 * n * n * n - n * n
  }
}

// Término principal que dan los apuntes (tema 6, tabla de eficiencia).
export const LEADING_TERM: Record<Algorithm, { tex: string; value: (n: number) => number; name: string }> = {
  determinante: { name: "Determinante por menores", tex: "e\\,n!", value: (n) => Math.E * factorial(n) },
  lu: { name: "LU (Gauss)", tex: "\\tfrac{2}{3}n^3", value: (n) => (2 * n ** 3) / 3 },
  ldlt: { name: "LDLᵀ", tex: "\\tfrac{1}{3}n^3", value: (n) => n ** 3 / 3 },
  cholesky: { name: "Cholesky GGᵀ", tex: "\\tfrac{1}{3}n^3", value: (n) => n ** 3 / 3 },
  qr: { name: "QR (Gram-Schmidt)", tex: "2n^3", value: (n) => 2 * n ** 3 },
  progresiva: { name: "Sustitución progresiva", tex: "n^2", value: (n) => n * n },
  regresiva: { name: "Sustitución regresiva", tex: "n^2", value: (n) => n * n },
  producto: { name: "Producto de matrices", tex: "2n^3", value: (n) => 2 * n ** 3 },
}

export const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1))

// T(1) = 0, T(n) = n·T(n−1) + 2n − 1 (n productos con los menores, y n − 1 sumas).
export function recurrence(n: number): number {
  let t = 0
  for (let k = 2; k <= n; k++) t = k * t + 2 * k - 1
  return t
}

export type TimeEstimate = { seconds: number; text: string }

// «21 años», «3,2 minutos»: el tiempo que tarda un número de operaciones a `gflops` GFLOPS.
export function estimateTime(operations: number, gflops: number): TimeEstimate {
  const seconds = operations / (gflops * 1e9)
  const units: [number, string, string][] = [
    [31557600 * 1.38e10, "veces la edad del universo", "veces la edad del universo"],
    [31557600 * 1e6, "millones de años", "millones de años"],
    [31557600, "año", "años"],
    [86400, "día", "días"],
    [3600, "hora", "horas"],
    [60, "minuto", "minutos"],
    [1, "segundo", "segundos"],
    [1e-3, "milisegundo", "milisegundos"],
    [1e-6, "microsegundo", "microsegundos"],
  ]
  if (!Number.isFinite(seconds)) return { seconds, text: "—" }
  if (seconds < 1e-6) return { seconds, text: "menos de 1 microsegundo" }
  const [size, singular, plural] = units.find(([unit]) => seconds >= unit) ?? units[units.length - 1]
  const value = seconds / size
  const rounded = value >= 100 ? Math.round(value) : Math.round(value * 10) / 10
  return { seconds, text: `${String(rounded).replace(".", ",")} ${rounded === 1 ? singular : plural}` }
}
