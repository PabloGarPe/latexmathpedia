// Cálculos de las animaciones de integración numérica (tema 1 de RNEDO), siempre en [−1, 1] con peso 1.

import { gaussRule, type GaussFamily, type Quadrature } from "../tools/numeric/gauss.ts"
import { ruleFor } from "../tools/numeric/stability.ts"

type F = (x: number) => number

const lagrange = (nodes: number[], i: number, x: number) => nodes.reduce((product, node, j) => (j === i ? product : (product * (x - node)) / (nodes[i] - node)), 1)

// El polinomio de grado n − 1 que pasa por los puntos (nodo, valor).
export const interpolate = (nodes: number[], values: number[], x: number) => values.reduce((sum, value, i) => sum + value * lagrange(nodes, i, x), 0)

// λᵢ = ∫ Lᵢ. Con hasta 6 nodos Lᵢ tiene grado 5 como mucho, y Gauss con 3 puntos lo integra exactamente.
const EXACT = gaussRule("legendre", 3)
export const interpolatoryWeights = (nodes: number[]) => nodes.map((_, i) => EXACT.reduce((sum, { x, weight }) => sum + weight * lagrange(nodes, i, x), 0))

export const applyWeights = (nodes: number[], weights: number[], f: F) => nodes.reduce((sum, node, i) => sum + weights[i] * f(node), 0)

// Error de la fórmula en cada monomio 1, x, …, x^max.
export const monomialErrors = (nodes: number[], weights: number[], max: number) =>
  Array.from({ length: max + 1 }, (_, k) => Math.abs((k % 2 ? 0 : 2 / (k + 1)) - applyWeights(nodes, weights, (x) => x ** k)))

export const EXACT_TOLERANCE = 1e-9

// Grado de precisión: el último monomio antes del primer fallo.
export const degreeFrom = (errors: number[]) => {
  const fail = errors.findIndex((error) => error > EXACT_TOLERANCE)
  return fail < 0 ? errors.length - 1 : fail - 1
}

export const equispacedNodes = (n: number) => (n === 1 ? [0] : Array.from({ length: n }, (_, i) => -1 + (2 * i) / (n - 1)))
export const gaussNodes = (n: number) => gaussRule("legendre", n).map((node) => node.x)

export const MIN_GAP = 0.08
const SNAP = 0.02

// Mueve un nodo sin que adelante a sus vecinos; si queda junto a su sitio de Gauss, encaja en él.
export function moveNode(nodes: number[], index: number, to: number): number[] {
  const low = index > 0 ? nodes[index - 1] + MIN_GAP : -1
  const high = index < nodes.length - 1 ? nodes[index + 1] - MIN_GAP : 1
  const target = gaussNodes(nodes.length)[index]
  const next = Math.abs(to - target) < SNAP && target >= low && target <= high ? target : Math.min(Math.max(to, low), high)
  return nodes.map((node, i) => (i === index ? next : node))
}

export const familyOf = (left: boolean, right: boolean): GaussFamily => (left && right ? "lobatto" : left ? "radau-izquierda" : right ? "radau-derecha" : "legendre")

// Una fórmula con extremos fijados: sus nodos y el polinomio ortogonal cuyas raíces son los libres.
export function prescribedRule(n: number, left: boolean, right: boolean) {
  const rule = gaussRule(familyOf(left, right), n)
  const free = rule.map((node) => node.x).slice(left ? 1 : 0, right ? -1 : undefined)
  return { rule, free, degree: n + free.length - 1 }
}

export const monicFrom = (roots: number[], x: number) => roots.reduce((product, root) => product * (x - root), 1)

function random(seed: number) {
  let state = seed >>> 0 || 1
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

// Repite `count` veces la fórmula con cada dato movido como mucho δ y devuelve lo que se desvía el resultado.
export function noisyResults(rule: Quadrature, delta: number, count: number, seed: number): number[] {
  const next = random(seed)
  return Array.from({ length: count }, () => rule.reduce((sum, node) => sum + node.weight * delta * (2 * next() - 1), 0))
}

export const unitRule = (family: "newton-cotes" | "gauss", n: number) => ruleFor(family, n, 0, 1)
