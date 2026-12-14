// Iterantes de Picard (Temas 4 y 5): φ₀ = y₀, φₖ₊₁(x) = y₀ + ∫ₓ₀ˣ f(s, φₖ(s)) ds, con la cota M de |f| y la
// constante de Lipschitz L estimadas en el rectángulo R = [x₀ − a, x₀ + a] × [y₀ − b, y₀ + b], el intervalo
// de existencia del teorema local, h = mín(a, b/M), y la cota del error M·Lᵏ·hᵏ⁺¹/(k+1)!.
// Si f es un polinomio en x e y, los iterantes salen además exactos (polinomios con coeficientes
// racionales), como se hacen a mano.

import { add, fraction, fractionTex, isOne, isZero, mul, neg, ONE, parseFraction, sign, sub, ZERO, type Fraction } from "../algebra/fraction.ts"
import { multiplyPolynomials, trim, type Polynomial } from "../algebra/polynomial.ts"
import type { CompiledField, Node } from "../numeric/expression.ts"
import { rk4Through, type Point } from "./integrate.ts"

// --- Iterantes numéricos -------------------------------------------------------------------------

export const GRID = 1200

// Malla de [from, to] que contiene x₀ como nodo, para integrar desde x₀ hacia los dos lados.
export function grid(x0: number, from: number, to: number, n = GRID): number[] {
  const span = to - from
  const left = Math.max(1, Math.round((n * (x0 - from)) / span))
  const right = Math.max(1, Math.round((n * (to - x0)) / span))
  const xs: number[] = []
  if (x0 > from) for (let i = left; i >= 1; i--) xs.push(x0 - ((x0 - from) * i) / left)
  xs.push(x0)
  if (to > x0) for (let i = 1; i <= right; i++) xs.push(x0 + ((to - x0) * i) / right)
  return xs
}

// Todos los iterantes φ₀…φₖ sobre la malla (regla del trapecio acumulada desde x₀).
export function picardIterates(f: (x: number, y: number) => number, x0: number, y0: number, xs: number[], k: number): number[][] {
  const center = xs.indexOf(x0)
  const iterates: number[][] = [xs.map(() => y0)]
  for (let step = 1; step <= k; step++) {
    const previous = iterates[step - 1]
    const integrand = xs.map((x, i) => f(x, previous[i]))
    const next = xs.map(() => y0)
    for (let i = center + 1; i < xs.length; i++) next[i] = next[i - 1] + ((xs[i] - xs[i - 1]) * (integrand[i] + integrand[i - 1])) / 2
    for (let i = center - 1; i >= 0; i--) next[i] = next[i + 1] - ((xs[i + 1] - xs[i]) * (integrand[i] + integrand[i + 1])) / 2
    iterates.push(next)
  }
  return iterates
}

// M = máx |f| y L ≈ máx |∂f/∂y| en R, sobre una malla.
export function rectangleBounds(field: CompiledField, x0: number, y0: number, a: number, b: number, n = 41) {
  let M = 0
  let L = 0
  let defined = true
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = x0 - a + (2 * a * i) / (n - 1)
      const y = y0 - b + (2 * b * j) / (n - 1)
      const { value, dy } = field.partials(x, y)
      if (!Number.isFinite(value) || !Number.isFinite(dy)) {
        defined = false
        continue
      }
      M = Math.max(M, Math.abs(value))
      L = Math.max(L, Math.abs(dy))
    }
  const h = M === 0 ? a : Math.min(a, b / M)
  return { M, L, h, defined }
}

const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1))

// Cota de |φₖ − φ| en [x₀ − h, x₀ + h].
export const errorBound = (M: number, L: number, h: number, k: number) => (M * L ** k * h ** (k + 1)) / factorial(k + 1)

// Distancias (máximo en [x₀ − h, x₀ + h]) entre iterantes seguidos y a la solución de referencia.
export function distances(xs: number[], iterates: number[][], reference: number[], x0: number, h: number) {
  const inside = xs.map((x) => Math.abs(x - x0) <= h + 1e-12)
  const sup = (a: number[], b: number[]) => a.reduce((max, value, i) => (inside[i] && Number.isFinite(value) && Number.isFinite(b[i]) ? Math.max(max, Math.abs(value - b[i])) : max), 0)
  return iterates.map((iterate, k) => ({ k, step: k === 0 ? null : sup(iterate, iterates[k - 1]), error: sup(iterate, reference) }))
}

// Solución de referencia en la misma malla (RK4 con pasos más finos).
export function referenceSolution(f: (x: number, y: number) => number, x0: number, y0: number, xs: number[]): number[] {
  const from = xs[0]
  const to = xs[xs.length - 1]
  const curve: Point[] = rk4Through(f, x0, y0, from, to, 4 * (xs.length - 1))
  return xs.map((x) => {
    let best = NaN
    let distance = Infinity
    for (const point of curve) {
      const d = Math.abs(point.x - x)
      if (d < distance) {
        distance = d
        best = point.y
      }
    }
    return distance < ((to - from) / xs.length) * 0.6 ? best : NaN
  })
}

// --- Iterantes exactos ---------------------------------------------------------------------------

// Polinomio en x e y: coeficientes por potencia de y, cada uno un polinomio en x.
type Bivariate = Polynomial[]

const MAX_DEGREE = 40

function toFraction(value: number): Fraction | null {
  return Number.isFinite(value) ? parseFraction(String(value)) : null
}

const addPoly = (a: Polynomial, b: Polynomial): Polynomial => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => add(a[i] ?? ZERO, b[i] ?? ZERO)))
const scalePoly = (a: Polynomial, c: Fraction): Polynomial => trim(a.map((value) => mul(value, c)))

const addBi = (a: Bivariate, b: Bivariate): Bivariate => Array.from({ length: Math.max(a.length, b.length) }, (_, j) => addPoly(a[j] ?? [], b[j] ?? []))
function mulBi(a: Bivariate, b: Bivariate): Bivariate {
  const result: Bivariate = Array.from({ length: a.length + b.length - 1 }, () => [])
  a.forEach((p, i) => b.forEach((q, j) => (result[i + j] = addPoly(result[i + j], p.length && q.length ? multiplyPolynomials(p, q) : []))))
  return result
}

// El árbol como polinomio en x e y, o `null` si no lo es (funciones, divisiones por algo no constante…).
export function toBivariate(node: Node): Bivariate | null {
  switch (node.type) {
    case "num": {
      const value = toFraction(node.value)
      return value ? [[value]] : null
    }
    case "var":
      return node.name === "x" ? [[ZERO, ONE]] : node.name === "y" ? [[], [ONE]] : null
    case "const":
    case "call":
      return null
    case "neg": {
      const inner = toBivariate(node.arg)
      return inner && inner.map((p) => scalePoly(p, fraction(-1)))
    }
    case "bin": {
      const left = toBivariate(node.left)
      const right = toBivariate(node.right)
      if (!left || !right) return null
      if (node.op === "+") return addBi(left, right)
      if (node.op === "-") return addBi(left, right.map((p) => scalePoly(p, fraction(-1))))
      if (node.op === "*") return mulBi(left, right)
      const constant = right.length === 1 && right[0].length <= 1 ? (right[0][0] ?? ZERO) : null
      if (node.op === "/") return constant && !isZero(constant) ? left.map((p) => scalePoly(p, fraction(constant.d, constant.n))) : null
      // Potencia con exponente entero no negativo y pequeño.
      if (!constant || constant.d !== BigInt(1) || constant.n < BigInt(0) || constant.n > BigInt(12)) return null
      let result: Bivariate = [[ONE]]
      for (let i = 0; i < Number(constant.n); i++) result = mulBi(result, left)
      return result
    }
  }
}

// ∫ₓ₀ˣ p(s) ds
function integrate(p: Polynomial, x0: Fraction): Polynomial {
  const primitive: Polynomial = [ZERO, ...p.map((c, i) => mul(c, fraction(1, i + 1)))]
  const atX0 = primitive.reduceRight((value, c) => add(mul(value, x0), c), ZERO)
  return trim([sub(primitive[0], atX0), ...primitive.slice(1)])
}

// φ₀…φₖ exactos mientras el grado no se dispare; `null` si f no es un polinomio.
export function exactIterates(node: Node, x0: number, y0: number, k: number): Polynomial[] | null {
  const f = toBivariate(node)
  const start = toFraction(x0)
  const initial = toFraction(y0)
  if (!f || !start || !initial) return null
  const iterates: Polynomial[] = [trim([initial])]
  for (let step = 1; step <= k; step++) {
    const phi = iterates[step - 1]
    // f(s, φ(s)) = Σ_j f_j(s)·φ(s)ʲ
    let composed: Polynomial = []
    let power: Polynomial = [ONE]
    for (let j = 0; j < f.length; j++) {
      if (j > 0) power = multiplyPolynomials(power, phi.length ? phi : [ZERO])
      if (f[j].length) composed = addPoly(composed, multiplyPolynomials(f[j], power))
    }
    const next = addPoly([initial], integrate(composed, start))
    if (next.length - 1 > MAX_DEGREE) break
    iterates.push(next)
  }
  return iterates
}

// «\frac{1}{3}x^{3}+\frac{1}{63}x^{7}»: en potencias crecientes, como se escriben los iterantes.
export function ascendingTex(p: Polynomial, variable = "x"): string {
  const terms: string[] = []
  p.forEach((c, k) => {
    if (isZero(c)) return
    const negative = sign(c) < 0
    const magnitude = negative ? neg(c) : c
    const power = k === 0 ? "" : k === 1 ? variable : `${variable}^{${k}}`
    terms.push(`${negative ? "-" : terms.length ? "+" : ""}${k > 0 && isOne(magnitude) ? "" : fractionTex(magnitude)}${power}`)
  })
  return terms.join("") || "0"
}
