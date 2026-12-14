// Raíces de un polinomio con coeficientes racionales, agrupadas como las usa la teoría de EDOs lineales:
// racionales exactas, pares de una ecuación de segundo grado (p ± √δ, reales o complejas) y, si queda un
// factor irreducible de grado 3 o más, sus raíces en decimales. Las multiplicidades son exactas
// (descomposición libre de cuadrados).

import { complexTex, simplifyRoot } from "../algebra/eigen.ts"
import { div, fraction, fractionTex, isOne, mul, neg, sign, sub, toNumber, type Fraction } from "../algebra/fraction.ts"
import { divmod, linearFactor, numericRoots, rationalRootNear, squareFree, trim, type Complex, type Polynomial } from "../algebra/polynomial.ts"

export type RootGroup =
  | { kind: "rational"; value: Fraction; multiplicity: number }
  // Raíces p ± √δ con δ no cuadrado de un racional (δ < 0: complejas p ± i√−δ).
  | { kind: "quadratic"; re: Fraction; delta: Fraction; multiplicity: number }
  | { kind: "numeric"; roots: Complex[]; multiplicity: number }

export function rootGroups(polynomial: Polynomial): RootGroup[] {
  const groups: RootGroup[] = []
  for (const { factor, multiplicity } of squareFree(trim(polynomial))) {
    let rest = factor
    for (const root of numericRoots(factor)) {
      if (root.im !== 0) continue
      const exact = rationalRootNear(rest, root.re)
      if (!exact) continue
      rest = divmod(rest, linearFactor(exact)).quotient
      groups.push({ kind: "rational", value: exact, multiplicity })
    }
    const degree = rest.length - 1
    if (degree === 1) groups.push({ kind: "rational", value: neg(div(rest[0], rest[1])), multiplicity })
    else if (degree === 2) {
      const [c, b, a] = rest
      const re = neg(div(b, mul(fraction(2), a)))
      groups.push({ kind: "quadratic", re, delta: sub(mul(re, re), div(c, a)), multiplicity })
    } else if (degree > 2) {
      groups.push({ kind: "numeric", roots: numericRoots(rest).sort((x, y) => y.re - x.re || y.im - x.im), multiplicity })
    }
  }
  return groups.sort((x, y) => leading(y) - leading(x))
}

const leading = (group: RootGroup) => (group.kind === "rational" ? toNumber(group.value) : group.kind === "quadratic" ? toNumber(group.re) : group.roots[0].re)

// √|δ| = coeficiente·√radicando.
export function quadraticRoot(delta: Fraction) {
  return simplifyRoot(sign(delta) < 0 ? neg(delta) : delta)
}

// «3\sqrt{2}», «\sqrt{5}», «\frac{\sqrt{3}}{2}», «2»
export function rootTex(coefficient: Fraction, radicand: bigint): string {
  if (radicand === BigInt(1)) return fractionTex(coefficient)
  const root = `\\sqrt{${radicand}}`
  const top = coefficient.n === BigInt(1) ? root : `${coefficient.n}${root}`
  return coefficient.d === BigInt(1) ? top : `\\frac{${top}}{${coefficient.d}}`
}

// «1\pm\sqrt{2}», «-1\pm 2i»
export function quadraticPairTex(re: Fraction, delta: Fraction): string {
  const { coefficient, radicand } = quadraticRoot(delta)
  const imaginary = sign(delta) < 0
  const magnitude = imaginary && radicand === BigInt(1) && isOne(coefficient) ? "" : rootTex(coefficient, radicand)
  const shift = toNumber(re) === 0 ? "" : fractionTex(re)
  return `${shift}\\pm ${magnitude}${imaginary ? "i" : ""}`
}

export function groupTex(group: RootGroup): string {
  if (group.kind === "rational") return fractionTex(group.value)
  if (group.kind === "quadratic") return quadraticPairTex(group.re, group.delta)
  return group.roots.map(complexTex).join(",\\ ")
}

// Grado total (número de raíces contando multiplicidad).
export const groupSize = (group: RootGroup) => (group.kind === "rational" ? 1 : group.kind === "quadratic" ? 2 : group.roots.length) * group.multiplicity
