// Estabilidad de las fórmulas de cuadratura: constante Σ|wᵢ| y efecto del ruido en los valores de f.

import { gaussRule, onInterval, stabilityConstant, type Quadrature } from "./gauss.ts"
import { referenceIntegral } from "./integration.ts"
import { cotesRule } from "./newton-cotes.ts"

export type RuleFamily = "newton-cotes" | "gauss" | "lobatto"

export const MAX_STABILITY_NODES = 25

export function ruleFor(family: RuleFamily, n: number, a: number, b: number): Quadrature {
  if (family === "newton-cotes") return cotesRule(n, false, a, b)
  return onInterval(gaussRule(family === "gauss" ? "legendre" : "lobatto", n), a, b)
}

const apply = (rule: Quadrature, f: (x: number) => number) => rule.reduce((sum, node) => sum + node.weight * f(node.x), 0)

// Kₙ de cada familia y, para la función dada, el error de Newton-Cotes y de Gauss sin ningún ruido.
export function stabilitySweep(maxNodes: number, a: number, b: number, f: (x: number) => number) {
  const reference = referenceIntegral(f, a, b)
  return Array.from({ length: maxNodes - 1 }, (_, i) => {
    const n = i + 2
    const cotes = ruleFor("newton-cotes", n, a, b)
    const gauss = ruleFor("gauss", n, a, b)
    return {
      n,
      cotes: stabilityConstant(cotes),
      gauss: stabilityConstant(gauss),
      lobatto: stabilityConstant(ruleFor("lobatto", n, a, b)),
      negative: cotes.filter((node) => node.weight < 0).length,
      cotesError: Math.abs(apply(cotes, f) - reference),
      gaussError: Math.abs(apply(gauss, f) - reference),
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

// Se cambia cada f(xᵢ) en δ como mucho: el peor caso es f̃ᵢ = f(xᵢ) + δ·sg(λᵢ), y se compara con uno al azar.
export function noiseExperiment(rule: Quadrature, f: (x: number) => number, delta: number, seed: number) {
  const next = random(seed)
  const noise = rule.map(() => delta * (2 * next() - 1))
  const clean = apply(rule, f)
  const randomError = rule.reduce((sum, node, i) => sum + node.weight * noise[i], 0)
  const worstError = delta * stabilityConstant(rule)
  return { clean, noise, randomError, worstError, worstValue: clean + worstError }
}
