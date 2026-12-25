import { factorize, gcdN, isPrime, modN } from "./zn.ts"

// Irreducibles, primos y factorizaciones en ℤ[√n] con n < 0 (#771). La norma r² + |n|s² es multiplicativa y ≥ 0, y vale 1 solo en
// las unidades, así que un elemento tiene un número finito de divisores y todo se decide recorriéndolos. Con n > 0
// hay infinitas unidades y la ecuación de la norma no se puede agotar así. Con enteros normales: N ≤ MAX_NORM.

export type Elem = { r: number; s: number }

export const MIN_N = -10000
export const MAX_NORM = 1e7
export const MAX_FACTORIZATIONS = 40

export const elem = (r: number, s = 0): Elem => ({ r, s })
export const norm = (a: Elem, n: number) => a.r * a.r - n * a.s * a.s
export const mul = (a: Elem, b: Elem, n: number): Elem => ({ r: a.r * b.r + n * a.s * b.s, s: a.r * b.s + a.s * b.r })
export const conjugate = (a: Elem): Elem => ({ r: a.r, s: a.s === 0 ? 0 : -a.s })
export const isZero = (a: Elem) => a.r === 0 && a.s === 0
export const same = (a: Elem, b: Elem) => a.r === b.r && a.s === b.s
export const isUnit = (a: Elem, n: number) => norm(a, n) === 1

// a/b si está en el anillo; si no, null. `+ 0` quita el −0.
export function quotient(a: Elem, b: Elem, n: number): Elem | null {
  if (isZero(b)) return null
  const top = mul(a, conjugate(b), n)
  const m = norm(b, n)
  return top.r % m === 0 && top.s % m === 0 ? { r: top.r / m + 0, s: top.s / m + 0 } : null
}

export const divides = (d: Elem, a: Elem, n: number) => quotient(a, d, n) !== null

export const units = (n: number): Elem[] => (n === -1 ? [elem(1), elem(0, 1), elem(-1), elem(0, -1)] : [elem(1), elem(-1)])

// El representante de una clase de asociados: r > 0 y s ≥ 0 en ℤ[i]; en los demás, r > 0, o r = 0 y s > 0.
export function canonical(a: Elem, n: number): Elem {
  for (const u of units(n)) {
    const b = mul(a, u, n)
    if (n === -1 ? b.r > 0 && b.s >= 0 : b.r > 0 || (b.r === 0 && b.s > 0)) return { r: b.r + 0, s: b.s + 0 }
  }
  return a
}

// Los elementos de norma m, uno por clase de asociados.
export function elementsOfNorm(m: number, n: number): Elem[] {
  const found: Elem[] = []
  for (let s = 0; -n * s * s <= m; s++) {
    const square = m + n * s * s
    const r = Math.round(Math.sqrt(square))
    if (r * r !== square) continue
    for (const candidate of s === 0 || r === 0 ? [elem(r, s)] : [elem(r, s), elem(r, -s)]) {
      const c = canonical(candidate, n)
      if (!found.some((other) => same(other, c))) found.push(c)
    }
  }
  return found
}

export function divisorsOf(m: number): number[] {
  let list = [1]
  for (const { p, e } of factorize(m)) list = list.flatMap((d) => Array.from({ length: e + 1 }, (_, k) => d * p ** k))
  return list.sort((a, b) => a - b)
}

// Los divisores de x salvo asociados, por norma creciente (incluye la unidad 1 y el propio x).
export function divisors(x: Elem, n: number): Elem[] {
  return divisorsOf(norm(x, n)).flatMap((m) => elementsOfNorm(m, n).filter((d) => divides(d, x, n)))
}

// Un reparto N(x) = m · m' de la norma entre dos factores: qué elementos tienen norma m y cuáles dividen a x.
export type NormSplit = { m: number; other: number; elements: Elem[]; dividing: Elem[] }

export function normSplits(x: Elem, n: number): NormSplit[] {
  const total = norm(x, n)
  return divisorsOf(total)
    .filter((m) => m > 1 && m * m <= total)
    .map((m) => {
      const elements = elementsOfNorm(m, n)
      return { m, other: total / m, elements, dividing: elements.filter((d) => divides(d, x, n)) }
    })
}

export type Kind = "zero" | "unit" | "irreducible" | "reducible"

export function kindOf(x: Elem, n: number): Kind {
  if (isZero(x)) return "zero"
  if (isUnit(x, n)) return "unit"
  return normSplits(x, n).some((split) => split.dividing.length > 0) ? "reducible" : "irreducible"
}

// t con t² ≡ n (mod p), o null si no hay.
export function squareRootMod(n: number, p: number): number | null {
  for (let t = 0; t <= p / 2; t++) if (modN(t * t - n, p) === 0) return t
  return null
}

// Por qué un elemento es primo, o dos factores cuyo producto divide sin dividir a ninguno.
export type Primality = { prime: true; reason: "norm" | "inert"; p: number } | { prime: false; a: Elem; b: Elem }

// El cociente ℤ[√n]/(x) tiene N(x) elementos y, si es dominio, es un cuerpo finito que contiene a ℤ/p: N(x) es p o p².
// Con p lo es siempre; con p², (p) ⊆ (x) tienen el mismo índice, así que x es asociado a p, y p es primo si y solo si
// X² − n no tiene raíces módulo p. Vale en ℤ[√n] aunque no sea el anillo de enteros.
export function primality(x: Elem, n: number): Primality | null {
  const kind = kindOf(x, n)
  if (kind === "zero" || kind === "unit") return null
  const total = norm(x, n)
  if (isPrime(total)) return { prime: true, reason: "norm", p: total }
  if (kind === "reducible") {
    const a = normSplits(x, n).find((split) => split.dividing.length > 0)!.dividing[0]
    return { prime: false, a, b: quotient(x, a, n)! }
  }
  const rational = canonical(x, n)
  if (rational.s === 0 && isPrime(rational.r)) {
    const p = rational.r
    const t = squareRootMod(n, p)
    return t === null ? { prime: true, reason: "inert", p } : { prime: false, a: elem(t, 1), b: elem(t, -1) }
  }
  // x | x·x̄ = p₁⋯p_k y no divide a ningún p_i: el primer producto parcial al que divide da el contraejemplo.
  let a = 1
  for (const p of factorize(total).flatMap(({ p, e }) => Array<number>(e).fill(p))) {
    if (divides(x, elem(a * p), n)) return { prime: false, a: elem(a), b: elem(p) }
    a *= p
  }
  return null
}

export type Factor = { element: Elem; exponent: number }
export type Factorization = { unit: Elem; factors: Factor[] }

// Todas las factorizaciones en irreducibles, salvo orden y asociados. `complete` es false si se ha parado en el tope.
export function factorizations(x: Elem, n: number, limit = MAX_FACTORIZATIONS): { list: Factorization[]; complete: boolean } {
  if (isZero(x) || isUnit(x, n)) return { list: [], complete: true }
  const irreducibles = divisors(x, n).filter((d) => kindOf(d, n) === "irreducible")
  const list: Factorization[] = []
  const dead = new Set<string>()
  let complete = true
  // Los índices no decrecen, así que cada factorización sale una sola vez.
  const walk = (rest: Elem, from: number, chosen: number[]): boolean => {
    if (isUnit(rest, n)) {
      if (list.length >= limit) {
        complete = false
        return true
      }
      const factors: Factor[] = []
      for (const index of chosen) {
        const last = factors[factors.length - 1]
        if (last && last.element === irreducibles[index]) last.exponent++
        else factors.push({ element: irreducibles[index], exponent: 1 })
      }
      list.push({ unit: rest, factors })
      return true
    }
    const key = `${rest.r},${rest.s},${from}`
    if (dead.has(key)) return false
    let any = false
    for (let i = from; i < irreducibles.length && complete; i++) {
      const next = quotient(rest, irreducibles[i], n)
      if (next && walk(next, i, [...chosen, i])) any = true
    }
    if (!any && complete) dead.add(key)
    return any
  }
  walk(x, 0, [])
  return { list, complete }
}

export const factorCount = (f: Factorization) => f.factors.reduce((total, { exponent }) => total + exponent, 0)

// Con n = −1 y −2 el anillo es euclídeo. Con n ≤ −3 nunca es DFU: ningún elemento tiene norma 2, así que 2 es
// irreducible, y divide a (n + √n)(n − √n) = n² − n sin dividir a los factores.
export const isUfd = (n: number) => n === -1 || n === -2

export type GcdResult = {
  // Divisores comunes, salvo asociados, por norma creciente.
  common: Elem[]
  // El mcd de la definición: un divisor común al que dividen todos los demás. null si no existe.
  gcd: Elem | null
  // Divisores comunes maximales: si no hay mcd, los que impiden que lo haya.
  maximal: Elem[]
  // Cardinal de ℤ[√n]/(α, β). Hay identidad de Bézout si y solo si es N(mcd).
  index: number
  bezout: boolean
}

export function gcdByDefinition(a: Elem, b: Elem, n: number): GcdResult | null {
  if (isZero(a) || isZero(b)) return null
  const common = divisors(a, n).filter((d) => divides(d, b, n))
  const gcd = common.find((d) => common.every((c) => divides(c, d, n))) ?? null
  const maximal = common.filter((d) => !common.some((c) => c !== d && divides(d, c, n)))
  const index = idealIndex(a, b, n)
  return { common, gcd, maximal, index, bezout: gcd !== null && norm(gcd, n) === index }
}

// (α, β) está generado como grupo por α, α√n, β y β√n: su índice en ℤ² es el mcd de los menores 2×2.
export function idealIndex(a: Elem, b: Elem, n: number): number {
  const root = elem(0, 1)
  const rows = [a, mul(a, root, n), b, mul(b, root, n)]
  let index = 0
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) index = gcdN(index, rows[i].r * rows[j].s - rows[i].s * rows[j].r)
  return index
}

