// Códigos BCH en sentido estricto (y Reed-Solomon, con n = q − 1): construcción y descodificación con la ecuación clave
// (Sugiyama), la búsqueda de Chien y la fórmula de Forney.

import { divmodP, evalP, mulP, subP, trimP, type Poly } from "../algebra/poly-ring.ts"
import { cyclicAmbient, cyclicCode, generatorOf, type CyclicAmbient, type CyclicCode } from "./cyclic.ts"
import { subWords } from "./linear.ts"
import type { Parsed, Word } from "./words.ts"

export type BchCode = CyclicCode & { ambient: CyclicAmbient; delta: number; t: number; chosen: number[]; reedSolomon: boolean }

export function bchCode(q: number, n: number, delta: number): Parsed<BchCode> {
  const ambient = cyclicAmbient(q, n)
  if (!ambient.ok) return ambient
  if (delta < 2 || delta > n) return { ok: false, error: `La distancia de diseño va de 2 a ${n}.` }
  const wanted = Array.from({ length: delta - 1 }, (_, i) => i + 1)
  const chosen = ambient.value.factors.flatMap((f, i) => (f.coset.some((j) => wanted.includes(j)) ? [i] : []))
  const code = cyclicCode(ambient.value, generatorOf(ambient.value, chosen))
  if (!code.ok) return code
  return { ok: true, value: { ...code.value, ambient: ambient.value, delta, t: Math.floor((delta - 1) / 2), chosen, reedSolomon: n === q - 1 } }
}

export type EuclidStep = { dividend: Poly<number>; divisor: Poly<number>; quotient: Poly<number>; remainder: Poly<number>; n: Poly<number> }
export type ChienStep = { i: number; value: number; zero: boolean; position: number }
export type ForneyStep = { position: number; locator: number; omega: number; derivative: number; value: number }

export type BchDecoding = {
  syndromes: number[]
  S: Poly<number>
  euclid: EuclidStep[]
  lambda: Poly<number>
  omega: Poly<number>
  chien: ChienStep[]
  forney: ForneyStep[]
  error: Word | null
  word: Word | null
  failure: string | null
}

export function decodeBch({ ambient, delta, t }: BchCode, received: Word): BchDecoding {
  const { big, power, n, q } = ambient
  const y = trimP(big, received)
  const syndromes = Array.from({ length: delta - 1 }, (_, i) => evalP(big, y, power(i + 1)))
  const S = trimP(big, syndromes)
  const base: BchDecoding = { syndromes, S, euclid: [], lambda: [1], omega: [], chien: [], forney: [], error: null, word: null, failure: null }
  if (!S.length) return { ...base, error: received.map(() => 0), word: received }
  if (t === 0) return { ...base, failure: "Con δ = 2 el código solo detecta: no corrige ningún error." }

  // Euclides con (X^(δ−1), S) hasta un resto de grado < t; n(X) es el coeficiente que acompaña a S.
  let [a, b]: [Poly<number>, Poly<number>] = [[...Array.from({ length: delta - 1 }, () => 0), 1], S]
  let [na, nb]: [Poly<number>, Poly<number>] = [[], [1]]
  const euclid: EuclidStep[] = []
  while (b.length > t) {
    const { quotient, remainder } = divmodP(big, a, b)
    const next = subP(big, na, mulP(big, quotient, nb))
    euclid.push({ dividend: a, divisor: b, quotient, remainder, n: next })
    ;[a, b, na, nb] = [b, remainder, nb, next]
  }
  const constant = nb[0] ?? 0
  if (!constant) return { ...base, euclid, failure: "El término independiente del localizador es 0: ha habido más errores de los que el código corrige." }
  const lambda = nb.map((c) => big.div(c, constant))
  const omega = trimP(big, b.map((c) => big.div(c, constant)))
  const degree = lambda.length - 1

  // Chien: Λ(ξⁱ) = 0 quiere decir que ξ⁻ⁱ es un localizador, es decir, que hay un error en la posición n − i.
  const chien = Array.from({ length: n }, (_, k) => {
    const value = evalP(big, lambda, power(k + 1))
    return { i: k + 1, value, zero: value === 0, position: (n - k - 1) % n }
  })
  const positions = chien.filter((c) => c.zero).map((c) => c.position)
  const partial = { ...base, euclid, lambda, omega, chien }
  if (!degree || positions.length !== degree) return { ...partial, failure: `El localizador tiene grado ${degree} y ${positions.length} ceros entre las potencias de ξ: ha habido más errores de los que el código corrige.` }

  if (omega.length > degree) return { ...partial, failure: "El evaluador tiene tanto grado como el localizador: ha habido más errores de los que el código corrige." }

  const p = big.p
  // Derivada formal: el coeficiente k·Λₖ es sumar Λₖ consigo mismo k veces (módulo p).
  const derivative = lambda.slice(1).map((c, i) => Array.from({ length: (i + 1) % p }).reduce<number>((sum) => big.add(sum, c), 0))
  const forney = positions
    .sort((x, z) => x - z)
    .map((position) => {
      const inverse = power(-position)
      const [o, d] = [evalP(big, omega, inverse), evalP(big, derivative, inverse)]
      return { position, locator: power(position), omega: o, derivative: d, value: big.neg(big.div(o, d)) }
    })
  const outside = forney.some((f) => f.value >= q || f.value === 0)
  if (outside) return { ...partial, forney, failure: "Los valores de error no están en 𝔽q: ha habido más errores de los que el código corrige." }
  const error = received.map((_, i) => forney.find((f) => f.position === i)?.value ?? 0)
  return { ...partial, forney, error, word: subWords(q, received, error) }
}
