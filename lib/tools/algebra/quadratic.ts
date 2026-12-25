// Los anillos ℤ[√n] = {r + s√n : r, s ∈ ℤ} ≤ ℂ (con n entero no cuadrado perfecto; n = −1 da los enteros
// gaussianos ℤ[i]). Aritmética exacta con BigInt: producto, conjugado, norma N(r + s√n) = r² − n·s², unidades
// (N = ±1) y su inverso, divisibilidad (el cociente en ℚ(√n) y si cae en ℤ[√n]), división con resto y mcd por
// Euclides en los casos euclídeos (n = −2, −1, 2, 3) y la unidad fundamental de n > 0 por fracciones continuas
// (ecuación de Pell). (El `target` es ES2017, por eso `BigInt(…)` y no literales `0n`.)

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

const B0 = BigInt(0)
const B1 = BigInt(1)
const B2 = BigInt(2)

// [r, s] = r + s√n.
export type Quad = { r: bigint; s: bigint }

export const quad = (r: bigint | number, s: bigint | number = 0): Quad => ({ r: BigInt(r), s: BigInt(s) })

export const MAX_N = 100000

export const abs = (a: bigint) => (a < B0 ? -a : a)

export function isSquare(n: number): boolean {
  if (n < 0) return false
  const root = Math.round(Math.sqrt(n))
  return root * root === n
}

export function checkN(n: number): string | null {
  if (!Number.isInteger(n)) return "n tiene que ser un número entero."
  if (Math.abs(n) > MAX_N) return `n no puede pasar de ${MAX_N} en valor absoluto.`
  if (n === 0 || n === 1) return `Con n = ${n} no hay anillo: √${n} = ${n} es entero y ℤ[√n] = ℤ.`
  if (isSquare(n)) return `n = ${n} es un cuadrado perfecto: √n es entero y ℤ[√n] = ℤ. Prueba con un n que no lo sea.`
  return null
}

export const qEquals = (a: Quad, b: Quad) => a.r === b.r && a.s === b.s
export const qAdd = (a: Quad, b: Quad): Quad => ({ r: a.r + b.r, s: a.s + b.s })
export const qSub = (a: Quad, b: Quad): Quad => ({ r: a.r - b.r, s: a.s - b.s })
export const qNeg = (a: Quad): Quad => ({ r: -a.r, s: -a.s })
// (r + s√n)(r' + s'√n) = (rr' + ss'n) + (rs' + r's)√n
export const qMul = (a: Quad, b: Quad, n: number): Quad => ({ r: a.r * b.r + a.s * b.s * BigInt(n), s: a.r * b.s + b.r * a.s })
export const qConjugate = (a: Quad): Quad => ({ r: a.r, s: -a.s })
export const isQZero = (a: Quad) => a.r === B0 && a.s === B0

// N(α) = α·ᾱ = r² − n s²
export const qNorm = (a: Quad, n: number): bigint => a.r * a.r - BigInt(n) * a.s * a.s

export function qPow(a: Quad, exponent: number, n: number): Quad {
  let result = quad(1)
  let base = a
  let e = exponent
  while (e > 0) {
    if (e & 1) result = qMul(result, base, n)
    base = qMul(base, base, n)
    e = Math.floor(e / 2)
  }
  return result
}

// Una unidad tiene norma ±1; su inverso es ᾱ/N(α) = ±ᾱ.
export function unitInverse(a: Quad, n: number): Quad | null {
  const norm = qNorm(a, n)
  if (norm !== B1 && norm !== -B1) return null
  return norm === B1 ? qConjugate(a) : qNeg(qConjugate(a))
}

export type Division = {
  // β/α = (x + y√n)/N con N = N(α), sin simplificar: (x + y√n)/N.
  x: bigint
  y: bigint
  norm: bigint
  // α | β en ℤ[√n]: N divide a x y a y.
  divides: boolean
  // Si divide, el cociente.
  quotient: Quad | null
}

// β/α = β·ᾱ/N(α).
export function divide(beta: Quad, alpha: Quad, n: number): Division | null {
  if (isQZero(alpha)) return null
  const product = qMul(beta, qConjugate(alpha), n)
  const norm = qNorm(alpha, n)
  const divides = product.r % norm === B0 && product.s % norm === B0
  return { x: product.r, y: product.s, norm, divides, quotient: divides ? { r: product.r / norm, s: product.s / norm } : null }
}

// Entero más cercano a a/b (b ≠ 0), con redondeo hacia arriba en los empates: floor((2a + b) / 2b).
function roundDiv(a: bigint, b: bigint): bigint {
  if (b < B0) {
    a = -a
    b = -b
  }
  const numerator = B2 * a + b
  const denominator = B2 * b
  let q = numerator / denominator
  if (numerator % denominator !== B0 && numerator < B0) q -= B1
  return q
}

// Con estos n el entero más cercano a cada coordenada de β/α da un resto de norma menor que la de α, así que ℤ[√n]
// es euclídeo con |N|. Con otros n (−3, 5, 6, …) el método no se puede asegurar.
export const EUCLIDEAN_N = [-2, -1, 2, 3]

export type EuclidStep = { dividend: Quad; divisor: Quad; quotient: Quad; remainder: Quad; remainderNorm: bigint }

export function euclideanDivision(beta: Quad, alpha: Quad, n: number): { quotient: Quad; remainder: Quad } | null {
  if (!EUCLIDEAN_N.includes(n) || isQZero(alpha)) return null
  const product = qMul(beta, qConjugate(alpha), n)
  const norm = qNorm(alpha, n)
  const quotient: Quad = { r: roundDiv(product.r, norm), s: roundDiv(product.s, norm) }
  return { quotient, remainder: qSub(beta, qMul(quotient, alpha, n)) }
}

const MAX_STEPS = 400

// Algoritmo de Euclides en ℤ[√n] (n euclídeo): el último resto no nulo es un mcd, definido salvo asociados. Lleva la
// cuenta de cada resto como combinación de a y b, y así sale la identidad de Bézout: gcd = x·a + y·b. De los asociados
// se da el de r > 0 (y s ≥ 0 en ℤ[i]).
export function euclideanGcd(a: Quad, b: Quad, n: number): { gcd: Quad; x: Quad; y: Quad; steps: EuclidStep[] } | null {
  if (!EUCLIDEAN_N.includes(n)) return null
  const steps: EuclidStep[] = []
  let previous = { value: a, x: quad(1), y: quad(0) }
  let current = { value: b, x: quad(0), y: quad(1) }
  while (!isQZero(current.value) && steps.length < MAX_STEPS) {
    const division = euclideanDivision(previous.value, current.value, n)
    if (!division) return null
    const { quotient, remainder } = division
    steps.push({ dividend: previous.value, divisor: current.value, quotient, remainder, remainderNorm: qNorm(remainder, n) })
    const next = { value: remainder, x: qSub(previous.x, qMul(quotient, current.x, n)), y: qSub(previous.y, qMul(quotient, current.y, n)) }
    previous = current
    current = next
  }
  const unit = (n === -1 ? [quad(1), quad(0, 1), quad(-1), quad(0, -1)] : [quad(1), quad(-1)]).find((u) => {
    const g = qMul(previous.value, u, n)
    return n === -1 ? g.r > B0 && g.s >= B0 : g.r > B0 || (g.r === B0 && g.s > B0)
  })
  const [gcd, x, y] = [previous.value, previous.x, previous.y].map((v) => (unit ? qMul(v, unit, n) : v))
  return { gcd, x, y, steps }
}

// x·a + y·b en TeX, sin coeficientes 1 ni sumandos nulos.
export function combinationTex(terms: [Quad, string][], n: number): string {
  const parts = terms.flatMap(([c, symbol]) => {
    if (isQZero(c)) return []
    if (c.r !== B0 && c.s !== B0) return [`\\left(${quadTex(c, n)}\\right)${symbol}`]
    const text = quadTex(c, n)
    return [(text === "1" ? "" : text === "-1" ? "-" : text) + symbol]
  })
  return parts.map((part, i) => (i > 0 && !part.startsWith("-") ? `+${part}` : part)).join("") || "0"
}

// Los asociados de un elemento en ℤ[i]: α·{1, i, −1, −i}.
export function gaussianAssociates(a: Quad): Quad[] {
  return [a, { r: -a.s, s: a.r }, { r: -a.r, s: -a.s }, { r: a.s, s: -a.r }]
}

// ---------------------------------------------------------------------------------------------------------------
// Unidad fundamental de ℤ[√n] con n > 0 no cuadrado

export type FundamentalUnit = {
  unit: Quad
  // N(ε) = ±1
  norm: bigint
  // Fracciones continuas de √n recorridas hasta dar con ella.
  iterations: number
}

function isqrt(n: number): number {
  return Math.floor(Math.sqrt(n))
}

// Las soluciones de r² − n s² = ±1 son convergentes de la fracción continua de √n: la primera que lo cumple es
// la unidad fundamental ε = r + s√n > 1, el generador de todas las unidades (±εᵏ).
export function fundamentalUnit(n: number): FundamentalUnit | null {
  if (n < 2 || isSquare(n)) return null
  const a0 = isqrt(n)
  let m = 0
  let d = 1
  let a = a0
  let h1 = B1
  let h0 = BigInt(a0)
  let k1 = B0
  let k0 = B1
  const target = (h: bigint, k: bigint) => h * h - BigInt(n) * k * k
  let iterations = 0
  // La primera es a₀/1: N = a₀² − n < 0; solo es ±1 si n = a₀² + 1.
  for (;;) {
    const norm = target(h0, k0)
    if (k0 !== B0 && (norm === B1 || norm === -B1)) return { unit: { r: h0, s: k0 }, norm, iterations }
    if (iterations > 20000) return null
    m = d * a - m
    d = Math.floor((n - m * m) / d)
    a = Math.floor((a0 + m) / d)
    const h = BigInt(a) * h0 + h1
    const k = BigInt(a) * k0 + k1
    h1 = h0
    h0 = h
    k1 = k0
    k0 = k
    iterations++
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Texto

export function quadText(a: Quad, n: number): string {
  const root = n === -1 ? "i" : `√${Math.abs(n) === n ? n : `(${n})`}`
  return quadFormat(a, root)
}

export function quadTex(a: Quad, n: number): string {
  const root = n === -1 ? "i" : `\\sqrt{${n}}`
  return quadFormat(a, root)
}

function quadFormat(a: Quad, root: string): string {
  if (a.s === B0) return String(a.r)
  const magnitude = abs(a.s)
  const imaginary = magnitude === B1 ? root : `${magnitude}${root}`
  if (a.r === B0) return a.s < B0 ? `-${imaginary}` : imaginary
  return `${a.r} ${a.s < B0 ? "-" : "+"} ${imaginary}`
}

export const ringTex = (n: number) => (n === -1 ? "\\mathbb{Z}[i]" : `\\mathbb{Z}[\\sqrt{${n}}]`)
export const ringText = (n: number) => (n === -1 ? "ℤ[i]" : `ℤ[√${n}]`)
