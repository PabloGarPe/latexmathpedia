// Códigos cíclicos sobre 𝔽q de longitud n prima con q: factorización de Xⁿ − 1 por clases ciclotómicas, polinomio
// generador y de control, matrices, ceros y cota BCH. Los polinomios van de menor a mayor grado, como las palabras.

import { divmodP, evalP, mulP, trimP, type Poly } from "../algebra/poly-ring.ts"
import { gcdN, isPrime } from "../algebra/zn.ts"
import { MAX_FIELD } from "../crypto/gf.ts"
import { codeField, type CodeField } from "./field.ts"
import type { Matrix } from "./linear.ts"
import type { Parsed, Word } from "./words.ts"

export type Factor = { coset: number[]; poly: Poly<number> }

export type CyclicAmbient = {
  q: number
  n: number
  // Cuerpo ciclotómico 𝔽(qᵉ), donde Xⁿ − 1 se descompone, y ξ, una raíz n-ésima primitiva de la unidad.
  e: number
  big: CodeField
  root: number
  // ξʲ.
  power(j: number): number
  factors: Factor[]
}

// Clases ciclotómicas de q módulo n: {j, jq, jq²…}.
export function cyclotomicCosets(q: number, n: number): number[][] {
  const seen = new Set<number>()
  const cosets: number[][] = []
  for (let j = 0; j < n; j++) {
    if (seen.has(j)) continue
    const coset: number[] = []
    for (let i = j; !seen.has(i); i = (i * q) % n) {
      seen.add(i)
      coset.push(i)
    }
    cosets.push(coset.sort((a, b) => a - b))
  }
  return cosets
}

export const MAX_CYCLIC_LENGTH = 63

export function cyclicAmbient(q: number, n: number): Parsed<CyclicAmbient> {
  if (n < 2 || n > MAX_CYCLIC_LENGTH) return { ok: false, error: `La longitud va de 2 a ${MAX_CYCLIC_LENGTH}.` }
  if (gcdN(q, n) !== 1) return { ok: false, error: `La longitud tiene que ser prima con ${q}.` }
  let e = 1
  for (let power = q % n; power !== 1 % n; power = (power * q) % n) e++
  // Con q primo los elementos de 𝔽q son los números de 0 a q − 1 de cualquier extensión; con q = pᵐ solo si e = 1.
  if (!isPrime(q) && e > 1) return { ok: false, error: `Con q = ${q}, la longitud tiene que dividir a ${q - 1}.` }
  if (q ** e > MAX_FIELD) return { ok: false, error: `Xⁿ − 1 se descompone en un cuerpo de ${q}^${e} elementos, demasiado grande para esta página.` }
  const big = codeField(q ** e)
  const root = big.gf.exp[(big.q - 1) / n % (big.q - 1)] ?? 1
  const power = (j: number) => big.gf.pow(root, ((j % n) + n) % n)
  const factors = cyclotomicCosets(q, n).map((coset) => ({ coset, poly: coset.reduce<Poly<number>>((f, j) => mulP(big, f, [big.neg(power(j)), 1]), [1]) }))
  return { ok: true, value: { q, n, e, big, root, power, factors } }
}

export const generatorOf = ({ big, factors }: CyclicAmbient, chosen: number[]) => chosen.reduce<Poly<number>>((g, i) => mulP(big, g, factors[i].poly), [1])

export type CyclicCode = { g: Poly<number>; h: Poly<number>; k: number; G: Matrix; H: Matrix; dual: Poly<number>; zeros: number[]; designed: number; run: number[] }

const shifts = (poly: Poly<number>, count: number, n: number): Matrix =>
  Array.from({ length: count }, (_, s) => Array.from({ length: n }, (_, i) => poly[i - s] ?? 0))

// La mayor ristra b, b + s, …, b + (δ − 2)s de ceros con s primo con n: d ≥ δ. Prefiere s = 1.
export function bchRun(zeros: number[], n: number): number[] {
  const set = new Set(zeros)
  let best: number[] = []
  for (let step = 1; step < n; step++) {
    if (gcdN(step, n) !== 1) continue
    for (const start of zeros) {
      const run: number[] = []
      for (let j = start; set.has(j) && run.length < n - 1; j = (j + step) % n) run.push(j)
      if (run.length > best.length) best = run
    }
  }
  return best
}

export function cyclicCode(ambient: CyclicAmbient, generator: Poly<number>): Parsed<CyclicCode> {
  const { q, n, big, power } = ambient
  const F = codeField(q)
  const g0 = trimP(F, generator)
  if (!g0.length) return { ok: false, error: "g no puede ser 0." }
  const g = g0.map((c) => F.div(c, g0[g0.length - 1]))
  const modulus = Array.from({ length: n + 1 }, (_, i) => (i === 0 ? F.neg(1) : i === n ? 1 : 0))
  const { quotient: h, remainder } = divmodP(F, modulus, g)
  if (remainder.length) return { ok: false, error: "g no divide a Xⁿ − 1, así que no genera un código cíclico de esa longitud." }
  const k = n - (g.length - 1)
  const zeros = Array.from({ length: n }, (_, j) => j).filter((j) => evalP(big, g, power(j)) === 0)
  const reciprocal = [...h].reverse()
  const run = bchRun(zeros, n)
  return { ok: true, value: { g, h, k, G: shifts(g, k, n), H: shifts(reciprocal, n - k, n), dual: reciprocal.map((c) => F.div(c, reciprocal[reciprocal.length - 1])), zeros, designed: run.length + 1, run } }
}

export const toWord = (poly: Poly<number>, n: number): Word => Array.from({ length: n }, (_, i) => poly[i] ?? 0)

export type CyclicEncoding = { shifted: Poly<number>; remainder: Poly<number>; word: Word }

// Sistemática: c = Xⁿ⁻ᵏ·i(X) − (Xⁿ⁻ᵏ·i(X) mod g), con la información en las últimas k posiciones.
export function encodeSystematic(q: number, n: number, g: Poly<number>, information: Word): CyclicEncoding {
  const F = codeField(q)
  const redundancy = g.length - 1
  const shifted = trimP(F, [...Array.from({ length: redundancy }, () => 0), ...information])
  const { remainder } = divmodP(F, shifted, g)
  return { shifted, remainder, word: toWord(shifted, n).map((c, i) => F.sub(c, remainder[i] ?? 0)) }
}

export const encodeProduct = (q: number, n: number, g: Poly<number>, information: Word): Word => toWord(mulP(codeField(q), trimP(codeField(q), information), g), n)
