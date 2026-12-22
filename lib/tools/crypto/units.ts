// Grupo de las unidades módulo n: orden de cada elemento, subgrupos que genera y raíces primitivas.

import { factorize, gcdN, modN, type PrimePower } from "../algebra/zn.ts"

export const MAX_UNITS_MODULUS = 5000

export const eulerPhi = (n: number) => factorize(n).reduce((phi, { p }) => (phi / p) * (p - 1), n)

export function powerMod(a: number, e: number, n: number): number {
  let result = 1 % n
  let base = modN(a, n)
  for (let k = e; k > 0; k = Math.floor(k / 2)) {
    if (k % 2) result = (result * base) % n
    base = (base * base) % n
  }
  return result
}

// Orden de a módulo n (a unidad): divide a φ(n), así que se van quitando primos.
export function orderOf(a: number, n: number, phi = eulerPhi(n)): number {
  let order = phi
  for (const { p } of factorize(phi)) while (order % p === 0 && powerMod(a, order / p, n) === 1 % n) order /= p
  return order
}

export type UnitGroup = {
  n: number
  phi: number
  phiFactors: PrimePower[]
  elements: { a: number; order: number }[]
  // Cuántos elementos hay de cada orden.
  orders: { order: number; count: number }[]
  // λ(n): el mayor orden, y también el exponente del grupo.
  exponent: number
  cyclic: boolean
  generators: number[]
}

export function unitGroup(n: number): UnitGroup {
  const phi = eulerPhi(n)
  const elements = Array.from({ length: n - 1 }, (_, i) => i + 1)
    .filter((a) => gcdN(a, n) === 1)
    .map((a) => ({ a, order: orderOf(a, n, phi) }))
  const counts = new Map<number, number>()
  for (const { order } of elements) counts.set(order, (counts.get(order) ?? 0) + 1)
  const orders = [...counts].map(([order, count]) => ({ order, count })).sort((x, y) => x.order - y.order)
  const exponent = orders[orders.length - 1].order
  return { n, phi, phiFactors: factorize(phi), elements, orders, exponent, cyclic: exponent === phi, generators: elements.filter((e) => e.order === phi).map((e) => e.a) }
}

// Subgrupo generado: g, g², …, 1.
export function powersOf(g: number, n: number): number[] {
  const result: number[] = []
  let x = modN(g, n)
  do {
    result.push(x)
    x = (x * g) % n
  } while (result[result.length - 1] !== 1 % n)
  return result
}
