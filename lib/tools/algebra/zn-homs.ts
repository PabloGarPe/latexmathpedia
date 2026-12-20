// Los homomorfismos de anillos ℤ/nℤ → ℤ/mℤ. Un homomorfismo queda determinado por e = f(1), y existe si y solo si
// e² = e (f(1·1) = f(1)²) y n·e ≡ 0 (mod m) (f(n·1) = f(0) = 0): la unitaria exige además e = 1, y entonces m | n.
// Para cada uno: núcleo = (k) con k = m/mcd(e, m), imagen = ⟨e⟩ = (mcd(e, m)) ≅ ℤ/kℤ y el primer teorema de
// isomorfía ℤ/nℤ / ker f ≅ im f ≅ ℤ/kℤ. Con la correspondencia: los ideales de ℤ/nℤ que contienen al núcleo son
// los (d) con d | k, y se corresponden con los de ℤ/kℤ. Hay 2^r homomorfismos, con r el número de potencias de primo
// p^a que dividen exactamente a m y dividen a n.

import { divisors, factorize, gcdN } from "./zn.ts"

export const MAX_N = 2000
export const MAX_M = 2000

export type RingHom = {
  // f(1)
  e: number
  unital: boolean
  // El núcleo es el ideal (k) de ℤ/nℤ, con k | n; tiene n/k elementos.
  kernelGenerator: number
  kernelSize: number
  // La imagen tiene k elementos: la subestructura ⟨e⟩ = (mcd(e, m)) de ℤ/mℤ.
  imageGenerator: number
  imageSize: number
  injective: boolean
  surjective: boolean
  // f(x) para x = 0, …, n − 1.
  values: number[]
}

export type RingHoms = {
  n: number
  m: number
  homs: RingHom[]
  unitalCount: number
  // 2^r, con las potencias de primo p^a ∥ m con p^a | n.
  predicted: number
  // Las potencias de primo exactas de m y cuáles de ellas dividen a n.
  primePowers: { q: number; p: number; dividesN: boolean }[]
}

export function ringHoms(n: number, m: number): RingHoms {
  const homs: RingHom[] = []
  for (let e = 0; e < m; e++) {
    if ((e * e) % m !== e % m || (n * e) % m !== 0) continue
    const g = gcdN(e, m)
    const k = m / g
    homs.push({
      e,
      unital: e === 1 % m,
      kernelGenerator: k,
      kernelSize: n / k,
      imageGenerator: g,
      imageSize: k,
      injective: k === n,
      surjective: k === m,
      values: Array.from({ length: n }, (_, x) => (x * e) % m),
    })
  }
  const primePowers = factorize(m).map(({ p, e }) => ({ q: p ** e, p, dividesN: n % p ** e === 0 }))
  return { n, m, homs, unitalCount: homs.filter((h) => h.unital).length, predicted: 2 ** primePowers.filter((x) => x.dividesN).length, primePowers }
}

// Teorema de correspondencia para f: los ideales de ℤ/nℤ que contienen al núcleo (k): son los (d) con d | k, y
// f los manda a los ideales de la imagen, (d) ↔ (d·e) ⊆ ℤ/mℤ, o sea los de ℤ/kℤ.
export type Correspondence = { d: number; size: number; imageIdeal: number; imageSize: number }

export function correspondence(n: number, hom: RingHom, m: number): Correspondence[] {
  return divisors(hom.kernelGenerator).map((d) => {
    // f((d)) = {d·x·e} = el ideal generado por d·e en ℤ/mℤ: su generador es mcd(d·e, m).
    const image = gcdN((d * hom.e) % m, m) || m
    return { d, size: n / d, imageIdeal: image, imageSize: m / image }
  })
}

// ¿Hay un isomorfismo ℤ/nℤ ≅ ℤ/mℤ? Solo si n = m, y entonces la identidad es el único que respeta la unidad.
export const isomorphic = (n: number, m: number) => n === m
