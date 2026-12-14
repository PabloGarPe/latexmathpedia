// Neville, Hermite y la comparación entre nodos equiespaciados y de Chebyshev.

import { add, div, equals, mul, sub, ZERO, type Fraction } from "../algebra/fraction.ts"
import type { Node } from "./interpolation.ts"

// Tabla de Neville en x: `table[k][i]` es el valor en x del polinomio que pasa por los nodos i…i+k.
export function neville(nodes: Node[], x: Fraction): Fraction[][] {
  const table = [nodes.map((node) => node.y)]
  for (let k = 1; k < nodes.length; k++) {
    table.push(
      table[k - 1].slice(1).map((right, i) => {
        const left = table[k - 1][i]
        const numerator = sub(mul(sub(x, nodes[i].x), right), mul(sub(x, nodes[i + k].x), left))
        return div(numerator, sub(nodes[i + k].x, nodes[i].x))
      }),
    )
  }
  return table
}

export type HermiteNode = { x: Fraction; y: Fraction; dy: Fraction | null }

// Diferencias divididas con nodos repetidos: cada nodo con derivada entra dos veces y f[x, x] = f′(x).
export function hermiteTable(nodes: HermiteNode[]): { xs: Fraction[]; table: Fraction[][] } {
  const expanded = nodes.flatMap((node) => (node.dy ? [node, node] : [node]))
  const xs = expanded.map((node) => node.x)
  const table: Fraction[][] = [expanded.map((node) => node.y)]
  for (let k = 1; k < expanded.length; k++) {
    table.push(
      table[k - 1].slice(1).map((value, i) => (equals(xs[i + k], xs[i]) ? expanded[i].dy! : div(sub(value, table[k - 1][i]), sub(xs[i + k], xs[i])))),
    )
  }
  return { xs, table }
}

// Coeficientes (de menor a mayor grado) de la forma de Newton con nodos `xs`.
export function newtonCoefficients(xs: Fraction[], table: Fraction[][]): Fraction[] {
  let result: Fraction[] = [table[table.length - 1][0]]
  for (let k = table.length - 2; k >= 0; k--) {
    const shifted = [ZERO, ...result]
    result = shifted.map((value, i) => sub(value, mul(xs[k], result[i] ?? ZERO)))
    result[0] = add(result[0], table[k][0])
  }
  return result
}

export type NodeKind = "equiespaciados" | "chebyshev"

export function interpolationNodes(kind: NodeKind, a: number, b: number, count: number): number[] {
  if (kind === "equiespaciados") return Array.from({ length: count }, (_, i) => a + ((b - a) * i) / (count - 1))
  return Array.from({ length: count }, (_, i) => (a + b) / 2 - ((b - a) / 2) * Math.cos(((2 * i + 1) * Math.PI) / (2 * count)))
}

// Lagrange en forma baricéntrica (estable también con muchos nodos).
export function barycentric(xs: number[], ys: number[]): (x: number) => number {
  const weights = xs.map((x, i) => 1 / xs.reduce((product, other, j) => (i === j ? product : product * (x - other)), 1))
  return (x) => {
    let numerator = 0
    let denominator = 0
    for (let i = 0; i < xs.length; i++) {
      if (x === xs[i]) return ys[i]
      const term = weights[i] / (x - xs[i])
      numerator += term * ys[i]
      denominator += term
    }
    return numerator / denominator
  }
}

// max |ω(x)| = max |∏(x − xᵢ)| y constante de Lebesgue max Σ|Lᵢ(x)|: las dos cosas que dependen solo de
// los nodos. ω acota el error y Lebesgue, cuánto se amplifica un error en los datos.
export function nodeQuality(xs: number[], a: number, b: number, samples = 2000) {
  let omega = 0
  let lebesgue = 0
  for (let s = 0; s <= samples; s++) {
    const x = a + ((b - a) * s) / samples
    omega = Math.max(omega, Math.abs(xs.reduce((product, node) => product * (x - node), 1)))
    let sum = 0
    for (let i = 0; i < xs.length; i++) {
      sum += Math.abs(xs.reduce((product, node, j) => (i === j ? product : (product * (x - node)) / (xs[i] - node)), 1))
    }
    lebesgue = Math.max(lebesgue, sum)
  }
  return { omega, lebesgue }
}

export function maxDifference(f: (x: number) => number, p: (x: number) => number, a: number, b: number, samples = 2000): number {
  let max = 0
  for (let s = 0; s <= samples; s++) {
    const x = a + ((b - a) * s) / samples
    max = Math.max(max, Math.abs(f(x) - p(x)))
  }
  return max
}
