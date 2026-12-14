// Errores de redondeo: épsilon de máquina, error de una operación, cancelación y suma compensada.

import { add, div, fraction, isZero, mul, sub, toNumber, type Fraction } from "../algebra/fraction.ts"

export type Precision = "doble" | "simple"

export const rounder = (precision: Precision): ((x: number) => number) => (precision === "simple" ? Math.fround : (x) => x)

// El menor ε = 2⁻ᵏ con fl(1 + ε) > 1.
export function machineEpsilon(precision: Precision) {
  const fl = rounder(precision)
  let epsilon = 1
  let steps = 0
  while (fl(1 + epsilon / 2) > 1) {
    epsilon /= 2
    steps++
  }
  return { epsilon, bits: steps }
}

// El valor exacto de un double como fracción.
export function exactValue(x: number): Fraction {
  if (!Number.isFinite(x)) throw new RangeError("No es un número finito")
  let scaled = x
  let denominator = BigInt(1)
  while (!Number.isInteger(scaled)) {
    scaled *= 2
    denominator *= BigInt(2)
  }
  return fraction(BigInt(scaled), denominator)
}

export type Operation = "+" | "-" | "*" | "/"

const EXACT = { "+": add, "-": sub, "*": mul, "/": div }
const FLOAT: Record<Operation, (a: number, b: number) => number> = { "+": (a, b) => a + b, "-": (a, b) => a - b, "*": (a, b) => a * b, "/": (a, b) => a / b }

// fl(fl(a) ∘ fl(b)) frente a a ∘ b exacto, con a y b tal como se han escrito.
export function operationError(a: Fraction, b: Fraction, operation: Operation, precision: Precision) {
  if (operation === "/" && isZero(b)) return null
  const fl = rounder(precision)
  const [x, y] = [fl(toNumber(a)), fl(toNumber(b))]
  const computed = fl(FLOAT[operation](x, y))
  if (!Number.isFinite(computed)) return null
  const exact = EXACT[operation](a, b)
  const difference = sub(exactValue(computed), exact)
  const absolute = Math.abs(toNumber(difference))
  const relative = isZero(exact) ? null : Math.abs(toNumber(div(difference, exact)))
  return { x, y, computed, exact: toNumber(exact), absolute, relative }
}

export type CancellationExample = "raices" | "coseno" | "cuadratica"

// √(x+1) − √x, tal cual y multiplicada por el conjugado.
export function rootDifference(x: number, precision: Precision) {
  const fl = rounder(precision)
  const naive = fl(fl(Math.sqrt(fl(x + 1))) - fl(Math.sqrt(fl(x))))
  const stable = fl(1 / fl(fl(Math.sqrt(fl(x + 1))) + fl(Math.sqrt(fl(x)))))
  return { naive, stable, reference: 1 / (Math.sqrt(x + 1) + Math.sqrt(x)) }
}

// (1 − cos x)/x², tal cual y como 2·sin²(x/2)/x².
export function cosineQuotient(x: number, precision: Precision) {
  const fl = rounder(precision)
  const square = fl(x * x)
  const naive = fl(fl(1 - fl(Math.cos(x))) / square)
  const half = fl(Math.sin(x / 2))
  const stable = fl(fl(2 * fl(half * half)) / square)
  return { naive, stable, reference: (2 * Math.sin(x / 2) ** 2) / (x * x) }
}

// Raíces de x² + bx + c: la fórmula de siempre frente a calcular primero la de mayor módulo y sacar la otra
// de x₁·x₂ = c.
export function quadraticRoots(b: number, c: number, precision: Precision) {
  const fl = rounder(precision)
  const discriminant = fl(fl(b * b) - fl(4 * c))
  if (discriminant < 0) return null
  const root = fl(Math.sqrt(discriminant))
  const naive = [fl(fl(-b + root) / 2), fl(fl(-b - root) / 2)]
  const large = fl(-fl(b + (b < 0 ? -root : root)) / 2)
  const small = large === 0 ? 0 : fl(c / large)
  const stable = b < 0 ? [large, small] : [small, large]
  const exactRoot = Math.sqrt(b * b - 4 * c)
  const exactLarge = -(b + (b < 0 ? -exactRoot : exactRoot)) / 2
  const exactSmall = exactLarge === 0 ? 0 : c / exactLarge
  return { naive, stable, reference: b < 0 ? [exactLarge, exactSmall] : [exactSmall, exactLarge] }
}

export const relativeError = (value: number, reference: number) => (reference === 0 ? Math.abs(value) : Math.abs((value - reference) / reference))

// Suma `value` n veces, de la forma ingenua y con la compensación de Kahan.
export function compensatedSum(value: Fraction, n: number, precision: Precision) {
  const fl = rounder(precision)
  const term = fl(toNumber(value))
  let naive = 0
  let sum = 0
  let compensation = 0
  const every = Math.max(1, Math.floor(n / 100))
  const history: { n: number; naive: number; kahan: number }[] = []
  for (let i = 1; i <= n; i++) {
    naive = fl(naive + term)
    const y = fl(term - compensation)
    const t = fl(sum + y)
    compensation = fl(fl(t - sum) - y)
    sum = t
    if (i % every === 0 || i === n) {
      const exact = toNumber(mul(value, fraction(i)))
      history.push({ n: i, naive: relativeError(naive, exact), kahan: relativeError(sum, exact) })
    }
  }
  return { term, naive, kahan: sum, exact: toNumber(mul(value, fraction(n))), history }
}
