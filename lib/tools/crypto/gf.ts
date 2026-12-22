// Cuerpos finitos 𝔽(pⁿ): polinomios sobre ℤ/pℤ codificados como enteros en base p (el dígito k es el coeficiente de
// xᵏ), irreducibilidad, orden de x, polinomios primitivos y la aritmética del cuerpo con tablas de logaritmos.

import { factorize, modN } from "../algebra/zn.ts"
import { divmodP, gcdExtP, modField, mulP, trimP, type Poly } from "../algebra/poly-ring.ts"

export const MAX_FIELD = 4096

export const digitsOf = (value: number, p: number): number[] => {
  const result: number[] = []
  for (let v = value; v > 0; v = Math.floor(v / p)) result.push(v % p)
  return result
}
export const codeOf = (poly: Poly<number>, p: number) => poly.reduceRight((acc, c) => acc * p + c, 0)

// a·b mod f y aᵉ mod f, con polinomios como listas de coeficientes de menor a mayor grado.
export const mulMod = (a: Poly<number>, b: Poly<number>, f: Poly<number>, p: number) => divmodP(modField(p), mulP(modField(p), a, b), f).remainder

export function powMod(a: Poly<number>, e: number, f: Poly<number>, p: number): Poly<number> {
  let result: Poly<number> = divmodP(modField(p), [1], f).remainder
  let base = divmodP(modField(p), a, f).remainder
  for (let k = e; k > 0; k = Math.floor(k / 2)) {
    if (k % 2) result = mulMod(result, base, f, p)
    base = mulMod(base, base, f, p)
  }
  return result
}

const isOnePoly = (a: Poly<number>) => a.length === 1 && a[0] === 1

// Test de Rabin: f de grado n es irreducible si y solo si x^(pⁿ) ≡ x (mod f) y mcd(x^(p^(n/q)) − x, f) = 1 para todo
// primo q que divide a n.
export function isIrreducible(poly: Poly<number>, p: number): boolean {
  const F = modField(p)
  const f = trimP(F, poly)
  const n = f.length - 1
  if (n < 1) return false
  if (n === 1) return true
  const frobenius = (k: number) => {
    let x: Poly<number> = [0, 1]
    for (let i = 0; i < k; i++) x = powMod(x, p, f, p)
    return trimP(F, [0, 1].map((c, i) => F.sub(x[i] ?? 0, c)).concat(x.slice(2)))
  }
  if (frobenius(n).length) return false
  return factorize(n).every(({ p: q }) => gcdExtP(F, frobenius(n / q), f).gcd.length === 1)
}

export type OrderCheck = { exponent: number; prime: number; value: Poly<number> }

// Orden de x módulo f irreducible: se parte de pⁿ − 1 y se quitan factores primos mientras x^(m/q) siga siendo 1.
export function orderOfX(f: Poly<number>, p: number): number {
  let order = p ** (f.length - 1) - 1
  for (const { p: q } of factorize(order)) while (order % q === 0 && isOnePoly(powMod([0, 1], order / q, f, p))) order /= q
  return order
}

// Las comprobaciones de primitividad: x^((pⁿ−1)/q) ≠ 1 para cada primo q de pⁿ − 1.
export const primitiveChecks = (f: Poly<number>, p: number): OrderCheck[] => {
  const total = p ** (f.length - 1) - 1
  return factorize(total).map(({ p: q }) => ({ prime: q, exponent: total / q, value: powMod([0, 1], total / q, f, p) }))
}

export type Classified = { poly: Poly<number>; order: number; primitive: boolean }

// Los polinomios mónicos irreducibles de grado n sobre ℤ/pℤ, en orden, con el orden de x en cada uno.
export function irreducibles(p: number, n: number): Classified[] {
  const total = p ** n
  const result: Classified[] = []
  for (let low = 0; low < total; low++) {
    const digits = digitsOf(low, p)
    const poly = [...Array.from({ length: n }, (_, i) => digits[i] ?? 0), 1]
    if ((n > 1 && poly[0] === 0) || !isIrreducible(poly, p)) continue
    // Con f = x el orden de x no tiene sentido (x = 0).
    const order = poly[0] === 0 ? 0 : orderOfX(poly, p)
    result.push({ poly, order, primitive: order === total - 1 })
  }
  return result
}

// El primer polinomio primitivo de grado n (el de menor código): x³ + x + 1 en 𝔽₈, x⁴ + x + 1 en 𝔽₁₆…
export function firstPrimitive(p: number, n: number): Poly<number> {
  for (let low = 1; low < p ** n; low++) {
    const digits = digitsOf(low, p)
    const poly = [...Array.from({ length: n }, (_, i) => digits[i] ?? 0), 1]
    if (poly[0] !== 0 && isIrreducible(poly, p) && orderOfX(poly, p) === p ** n - 1) return poly
  }
  throw new RangeError("Todo cuerpo finito tiene un polinomio primitivo")
}

export type GaloisField = {
  p: number
  n: number
  q: number
  modulus: Poly<number>
  // exp[k] = ξᵏ como entero en base p; log[a] = k con ξᵏ = a (log[0] no se usa).
  exp: number[]
  log: number[]
  add(a: number, b: number): number
  sub(a: number, b: number): number
  neg(a: number): number
  mul(a: number, b: number): number
  div(a: number, b: number): number
  pow(a: number, e: number): number
}

const cache = new Map<string, GaloisField>()

// 𝔽(pⁿ) con el polinomio dado (primitivo) o el primer primitivo de su grado: ξ = x genera las unidades.
export function galoisField(p: number, n: number, modulus?: Poly<number>): GaloisField {
  const f = modulus ?? (n === 1 ? undefined : firstPrimitive(p, n)) ?? primeModulus(p)
  const id = `${p}|${f.join(",")}`
  const known = cache.get(id)
  if (known) return known
  const q = p ** n
  const exp: number[] = []
  const log: number[] = Array.from({ length: q }, () => 0)
  let element: Poly<number> = [1]
  for (let k = 0; k < q - 1; k++) {
    const code = codeOf(element, p)
    exp.push(code)
    log[code] = k
    element = mulMod(element, [0, 1], f, p)
  }
  const combine = (sign: 1 | -1) => (a: number, b: number) => {
    let result = 0
    for (let place = 1, x = a, y = b; x > 0 || y > 0; place *= p, x = Math.floor(x / p), y = Math.floor(y / p)) result += modN((x % p) + sign * (y % p), p) * place
    return result
  }
  const add = combine(1)
  const sub = combine(-1)
  const field: GaloisField = {
    p, n, q, modulus: f, exp, log, add, sub,
    neg: (a) => sub(0, a),
    mul: (a, b) => (a && b ? exp[(log[a] + log[b]) % (q - 1)] : 0),
    div: (a, b) => (a ? exp[modN(log[a] - log[b], q - 1)] : 0),
    pow: (a, e) => (a ? exp[modN(log[a] * e, q - 1)] : e === 0 ? 1 : 0),
  }
  cache.set(id, field)
  return field
}

// En 𝔽ₚ (n = 1) el generador es una raíz primitiva g: el módulo es x − g.
function primeModulus(p: number): Poly<number> {
  const primes = factorize(p - 1).map((f) => f.p)
  const power = (a: number, e: number) => {
    let r = 1
    for (let i = 0; i < e; i++) r = (r * a) % p
    return r
  }
  for (let g = 1; g < p; g++) if (primes.every((q) => power(g, (p - 1) / q) !== 1)) return [modN(-g, p), 1]
  return [1, 1]
}

// Un elemento como polinomio en `variable` («ξ^2 + 1»).
export function elementText(code: number, p: number, variable = "ξ"): string {
  const digits = digitsOf(code, p)
  const terms = digits.flatMap((c, k) => (c ? [k === 0 ? String(c) : `${c === 1 ? "" : c}${variable}${k === 1 ? "" : superscript(k)}`] : []))
  return terms.reverse().join(" + ") || "0"
}

export const superscript = (k: number) => [...String(k)].map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)]).join("")
