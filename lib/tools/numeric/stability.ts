// Estabilidad de las fórmulas de cuadratura: constante Σ|wᵢ| y efecto del ruido en los valores de f.

import { gaussRule, onInterval, stabilityConstant, type Quadrature } from "./gauss.ts"
import { cotesRule } from "./newton-cotes.ts"

export type RuleFamily = "newton-cotes" | "gauss" | "lobatto"

export const MAX_STABILITY_NODES = 25

export function ruleFor(family: RuleFamily, n: number, a: number, b: number): Quadrature {
  if (family === "newton-cotes") return cotesRule(n, false, a, b)
  return onInterval(gaussRule(family === "gauss" ? "legendre" : "lobatto", n), a, b)
}

export function stabilitySweep(maxNodes: number, a: number, b: number) {
  return Array.from({ length: maxNodes - 1 }, (_, i) => {
    const n = i + 2
    const cotes = ruleFor("newton-cotes", n, a, b)
    return {
      n,
      cotes: stabilityConstant(cotes),
      gauss: stabilityConstant(ruleFor("gauss", n, a, b)),
      lobatto: stabilityConstant(ruleFor("lobatto", n, a, b)),
      negative: cotes.filter((node) => node.weight < 0).length,
    }
  })
}

// Generador congruencial con semilla: el mismo experimento da lo mismo en el servidor y en el navegador.
function random(seed: number) {
  let state = seed >>> 0 || 1
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

// Se suma a cada f(xᵢ) un error de tamaño ε: el peor (con el signo del peso) y uno al azar.
export function noiseExperiment(rule: Quadrature, f: (x: number) => number, epsilon: number, seed: number) {
  const next = random(seed)
  const noise = rule.map(() => epsilon * (2 * next() - 1))
  const clean = rule.reduce((sum, node) => sum + node.weight * f(node.x), 0)
  const randomError = rule.reduce((sum, node, i) => sum + node.weight * noise[i], 0)
  const worstError = epsilon * stabilityConstant(rule)
  return { clean, noise, randomError, worstError }
}
