// Probabilidad de sucesos (apuntes de Estadística, temas 4 y 5): inclusión–exclusión, probabilidad condicionada e
// independencia de dos o tres sucesos a partir de las probabilidades de sus intersecciones.

const EPS = 1e-9

export type TwoEvents = {
  pA: number
  pB: number
  pAB: number
}

export type TwoEventsReport = {
  valid: boolean
  // Cota de Fréchet de P(A ∩ B): max(0, P(A)+P(B)−1) ≤ P(A ∩ B) ≤ min(P(A), P(B)).
  minAB: number
  maxAB: number
  union: number
  onlyA: number
  onlyB: number
  neither: number
  exactlyOne: number
  aGivenB: number | null
  bGivenA: number | null
  independent: boolean
  incompatible: boolean
  // P(A ∩ B) − P(A)P(B): positivo si se favorecen, negativo si se perjudican.
  dependence: number
}

export function twoEvents({ pA, pB, pAB }: TwoEvents): TwoEventsReport {
  const minAB = Math.max(0, pA + pB - 1)
  const maxAB = Math.min(pA, pB)
  return {
    valid: pAB >= minAB - EPS && pAB <= maxAB + EPS,
    minAB,
    maxAB,
    union: pA + pB - pAB,
    onlyA: pA - pAB,
    onlyB: pB - pAB,
    neither: 1 - (pA + pB - pAB),
    exactlyOne: pA + pB - 2 * pAB,
    aGivenB: pB > 0 ? pAB / pB : null,
    bGivenA: pA > 0 ? pAB / pA : null,
    independent: Math.abs(pAB - pA * pB) < EPS,
    incompatible: Math.abs(pAB) < EPS,
    dependence: pAB - pA * pB,
  }
}

export type ThreeEvents = { pA: number; pB: number; pC: number; pAB: number; pAC: number; pBC: number; pABC: number }

export type ThreeEventsReport = {
  valid: boolean
  // Las ocho regiones del diagrama de Venn, de «solo A» a «ninguno».
  atoms: { label: string; probability: number }[]
  union: number
  neither: number
  pairwiseIndependent: boolean
  mutuallyIndependent: boolean
  // Cuántas de las 4 igualdades de independencia en conjunto se cumplen (tres parejas y la triple).
  conditionsMet: number
}

export function threeEvents(e: ThreeEvents): ThreeEventsReport {
  const only = (x: number, y: number, z: number, ab: number, ac: number, bc: number, abc: number) => x - ab - ac + abc
  const atoms = [
    { label: "Solo A", probability: only(e.pA, 0, 0, e.pAB, e.pAC, 0, e.pABC) },
    { label: "Solo B", probability: only(e.pB, 0, 0, e.pAB, e.pBC, 0, e.pABC) },
    { label: "Solo C", probability: only(e.pC, 0, 0, e.pAC, e.pBC, 0, e.pABC) },
    { label: "A y B, no C", probability: e.pAB - e.pABC },
    { label: "A y C, no B", probability: e.pAC - e.pABC },
    { label: "B y C, no A", probability: e.pBC - e.pABC },
    { label: "A, B y C", probability: e.pABC },
  ]
  const union = e.pA + e.pB + e.pC - e.pAB - e.pAC - e.pBC + e.pABC
  const neither = 1 - union
  atoms.push({ label: "Ninguno", probability: neither })
  const pair = [Math.abs(e.pAB - e.pA * e.pB) < EPS, Math.abs(e.pAC - e.pA * e.pC) < EPS, Math.abs(e.pBC - e.pB * e.pC) < EPS]
  const triple = Math.abs(e.pABC - e.pA * e.pB * e.pC) < EPS
  return {
    valid: atoms.every((a) => a.probability >= -EPS),
    atoms,
    union,
    neither,
    pairwiseIndependent: pair.every(Boolean),
    mutuallyIndependent: pair.every(Boolean) && triple,
    conditionsMet: pair.filter(Boolean).length + (triple ? 1 : 0),
  }
}
