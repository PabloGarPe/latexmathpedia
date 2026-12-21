// Integrales numéricas de Análisis III con la regla tanh-sinh (doble exponencial). Se usa en lugar de Simpson o
// Gauss porque los integrandos del curso tienen singularidades en los extremos (1/√x, log x) e intervalos
// infinitos, y la regla las aguanta sin partir a mano. También decide si la integral diverge, mirando cómo se
// comporta f junto a cada extremo.

export type F = (x: number) => number

// `diverge`: el valor es ±∞. `dudosa`: no se ha podido decidir con números (converge o diverge muy despacio).
// `indefinida`: f no está definida en parte del intervalo, o es ∞ − ∞.
export type IntegralStatus = "finita" | "diverge" | "dudosa" | "indefinida"
export type Integral = { value: number; error: number; status: IntegralStatus }

const HALF_PI = Math.PI / 2
const T_MAX = 6.1
const MAX_LEVEL = 8

const failed = (status: IntegralStatus, value = NaN): Integral => ({ value, error: Infinity, status })

// Exponente α con |f| ≈ C·δ^(−α) entre dos distancias al extremo (o x^(−α) hacia el infinito).
function slope(at: F, near: number, far: number): number {
  const [a, b] = [Math.abs(at(near)), Math.abs(at(far))]
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === 0 || b === 0) return NaN
  return Math.log(a / b) / Math.log(near / far)
}

// Un extremo: la función vista desde él. `at(δ)` es f a distancia δ (o en x = δ si es infinito).
type End = { at: F; infinite: boolean; scale: number }

type Verdict = "bien" | "diverge" | "dudosa"

function judge({ at, infinite, scale }: End): { verdict: Verdict; sign: number } {
  const probes = infinite ? [1e4, 1e7, 1e10, 1e13] : [1e-4, 1e-6, 1e-8, 1e-10].map((d) => d * scale)
  const values = probes.map(at)
  const sign = Math.sign(values.filter(Number.isFinite).at(-1) ?? 1) || 1
  // Con dos pendientes que coinciden, f se comporta como una potencia; si no, oscila y solo vale la tendencia larga.
  const wide = slope(at, probes[3], probes[0])
  const last = slope(at, probes[3], probes[2])
  if (infinite) {
    if (!Number.isFinite(last)) return { verdict: "bien", sign }
    if (Math.abs(last - wide) > 0.1) return { verdict: Math.max(last, wide) < -1.5 || wide < -1.5 ? "bien" : "dudosa", sign }
    return { verdict: last < -1.02 ? "bien" : last > -1.0005 ? "diverge" : "dudosa", sign }
  }
  if (values.some((value) => Math.abs(value) === Infinity)) return { verdict: "diverge", sign }
  if (!Number.isFinite(last)) return { verdict: "bien", sign }
  if (Math.abs(last - wide) > 0.1) return { verdict: wide > -0.6 ? "bien" : "dudosa", sign }
  return { verdict: last > -0.97 ? "bien" : last < -0.9995 ? "diverge" : "dudosa", sign }
}

// Suma de la regla con la sustitución dada: `node(t)` da el punto y el peso.
function doubleExponential(f: F, node: (t: number) => { x: number; w: number } | null, maxLevel: number, tolerance: number): Integral {
  let sum = 0
  let undefinedInside = false
  const term = (t: number): number => {
    const point = node(t)
    if (!point) return 0
    const value = f(point.x)
    // En la cola, un NaN (∞·0) o un ∞ es del redondeo; en el centro, f no está definida.
    if (!Number.isFinite(value)) {
      if (Math.abs(t) < 2.2) undefinedInside = true
      return 0
    }
    const product = value * point.w
    return Number.isFinite(product) ? product : 0
  }
  let previous = NaN
  let error = Infinity
  let value = 0
  let size = 0
  for (let level = 2; level <= maxLevel; level++) {
    const h = 1 / 2 ** level
    const count = Math.floor(T_MAX / h)
    for (let k = -count; k <= count; k++) {
      if (level > 2 && k % 2 === 0) continue
      const part = term(k * h)
      sum += part
      size += Math.abs(part)
    }
    value = sum * h
    if (undefinedInside) return failed("indefinida")
    error = Math.abs(value - previous)
    if (level >= 4 && error <= tolerance * Math.max(size * h, 1e-300)) break
    previous = value
  }
  return { value, error, status: error <= 1e-4 * Math.max(size / 2 ** maxLevel, 1e-12) || error < 1e-9 ? "finita" : "dudosa" }
}

export type Options = { maxLevel?: number; tolerance?: number }

// Una cola que es justo C·x^s con s poco menor que −1 (x^(−1−1/n)): converge, pero tan despacio que ni con x = 10³⁰⁸
// se ha sumado. Se integra por décadas hasta X y el resto es exacto, f(X)·X/(−s − 1).
function slowTail(f: F, a: number, options: Options): Integral | null {
  const s = slope(f, 1e13, 1e4)
  const pure = [slope(f, 1e13, 1e10), slope(f, 1e10, 1e6)].every((other) => Math.abs(other - s) < 1e-9)
  if (!pure || s < -1.06 || s > -1 - 1e-6) return null
  const cuts = [a, ...Array.from({ length: 13 }, (_, k) => a + 10 ** k)]
  const X = cuts[cuts.length - 1]
  const body = addIntegrals(cuts.slice(1).map((cut, i) => single(f, cuts[i], cut, options)))
  return body.status === "finita" ? { ...body, value: body.value + (f(X) * X) / (-s - 1) } : body
}

function single(f: F, a: number, b: number, { maxLevel = MAX_LEVEL, tolerance = 1e-13 }: Options): Integral {
  const ends: End[] = []
  let node: (t: number) => { x: number; w: number } | null
  if (Number.isFinite(a) && Number.isFinite(b)) {
    const length = b - a
    ends.push({ at: (d) => f(a + d), infinite: false, scale: length }, { at: (d) => f(b - d), infinite: false, scale: length })
    node = (t) => {
      const u = HALF_PI * Math.sinh(t)
      const distance = length / (1 + Math.exp(2 * Math.abs(u)))
      const x = t < 0 ? a + distance : b - distance
      if (x <= a || x >= b) return null
      const w = (length * HALF_PI * Math.cosh(t)) / (2 * Math.cosh(u) ** 2)
      return { x, w }
    }
  } else if (Number.isFinite(a)) {
    ends.push({ at: (d) => f(a + d), infinite: false, scale: 1 }, { at: f, infinite: true, scale: 1 })
    node = (t) => {
      const distance = Math.exp(HALF_PI * Math.sinh(t))
      const x = a + distance
      return x <= a || !Number.isFinite(x) ? null : { x, w: HALF_PI * Math.cosh(t) * distance }
    }
    const slow = slowTail(f, a, { maxLevel, tolerance })
    if (slow) return slow
  } else return single((x) => f(-x), -b, Infinity, { maxLevel, tolerance })
  const verdicts = ends.map(judge)
  const diverging = verdicts.filter((item) => item.verdict === "diverge")
  if (diverging.length > 0) {
    if (diverging.some((item) => item.sign !== diverging[0].sign)) return failed("indefinida")
    return failed("diverge", diverging[0].sign * Infinity)
  }
  const result = doubleExponential(f, node, maxLevel, tolerance)
  return verdicts.some((item) => item.verdict === "dudosa") && result.status === "finita" ? { ...result, status: "dudosa" } : result
}

// Suma de integrales, con la aritmética de ℝ ∪ {±∞}: ∞ − ∞ no está definido.
export function addIntegrals(parts: Integral[]): Integral {
  if (parts.some((part) => part.status === "indefinida")) return failed("indefinida")
  const infinite = parts.filter((part) => part.status === "diverge")
  if (infinite.length > 0) return infinite.every((part) => part.value === infinite[0].value) ? failed("diverge", infinite[0].value) : failed("indefinida")
  return {
    value: parts.reduce((sum, part) => sum + part.value, 0),
    error: parts.reduce((sum, part) => sum + part.error, 0),
    status: parts.some((part) => part.status === "dudosa") ? "dudosa" : "finita",
  }
}

// Puntos interiores donde f se hace infinita: hay que partir ahí.
function poles(f: F, a: number, b: number): number[] {
  const [from, to] = [Math.max(a, -1e3), Math.min(b, 1e3)]
  const found: number[] = []
  for (let i = 1; i < 64; i++) {
    const x = from + ((to - from) * i) / 64
    if (Math.abs(f(x)) === Infinity) found.push(x)
  }
  if (a < 0 && b > 0 && !found.includes(0) && !Number.isFinite(f(0))) found.push(0)
  return found
}

// ∫_a^b f con a y b posiblemente infinitos. `breaks`: puntos donde f salta o tiene un pico.
export function integrate(f: F, a: number, b: number, breaks: number[] = [], options: Options = {}): Integral {
  if (a === b) return { value: 0, error: 0, status: "finita" }
  if (a > b) {
    const reversed = integrate(f, b, a, breaks, options)
    return { ...reversed, value: -reversed.value }
  }
  const cuts = [...breaks, ...poles(f, a, b)].filter((x) => x > a && x < b)
  if (a === -Infinity && b === Infinity && cuts.length === 0) cuts.push(0)
  const points = [a, ...[...new Set(cuts)].sort((x, y) => x - y), b]
  return addIntegrals(points.slice(1).map((end, i) => single(f, points[i], end, options)))
}

// Abscisas para muestrear un intervalo, también infinito (más apretadas cerca de los extremos finitos).
export function sampleGrid(a: number, b: number, count: number): number[] {
  if (Number.isFinite(a) && Number.isFinite(b)) return Array.from({ length: count + 1 }, (_, i) => a + ((b - a) * i) / count)
  if (Number.isFinite(a)) return Array.from({ length: count + 1 }, (_, i) => a + Math.expm1((i / count) * 12))
  if (Number.isFinite(b)) return sampleGrid(-b, Infinity, count).map((x) => -x).reverse()
  return [...sampleGrid(-Infinity, 0, count / 2).slice(0, -1), ...sampleGrid(0, Infinity, count / 2)]
}

// Ceros con cambio de signo de f en [a, b] (también los saltos que cruzan el 0), por bisección.
export function signChanges(f: F, a: number, b: number, count = 256): number[] {
  const grid = sampleGrid(a, b, count)
  const roots: number[] = []
  let previous = f(grid[0])
  for (let i = 1; i < grid.length; i++) {
    const value = f(grid[i])
    if (value === 0 && previous !== 0) roots.push(grid[i])
    else if (previous * value < 0) {
      let [low, high] = [grid[i - 1], grid[i]]
      for (let k = 0; k < 60; k++) {
        const middle = (low + high) / 2
        if (f(middle) * previous > 0) low = middle
        else high = middle
      }
      roots.push((low + high) / 2)
    }
    previous = value
  }
  return roots.filter((x) => x > a && x < b)
}

// Integral de Lebesgue de una función con signo: f⁺ y f⁻ por separado. Es integrable si al menos una es finita y
// sumable si lo son las dos.
export function lebesgueIntegral(f: F, a: number, b: number, breaks: number[] = [], options: Options = {}) {
  const cuts = [...breaks, ...signChanges(f, a, b)]
  const plus = integrate((x) => Math.max(f(x), 0), a, b, cuts, options)
  const minus = integrate((x) => Math.max(-f(x), 0), a, b, cuts, options)
  return { plus, minus, total: addIntegrals([plus, { ...minus, value: -minus.value }]), absolute: addIntegrals([plus, minus]) }
}
