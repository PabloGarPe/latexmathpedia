// Métodos de un paso y_{n+1} = y_n + h·φ(t_n, y_n, h): Euler implícito resuelto por punto fijo y los
// métodos de Taylor, comparados con Euler, Euler modificado y Heun (RNEDO, Tema 4).

import { referenceNodes, type EulerProblem } from "./euler-error.ts"
import { fieldFromNode, type CompiledField, type Node } from "./expression.ts"
import { add, differentiate, mul, simplify } from "./symbolic.ts"

// --- Euler implícito ------------------------------------------------------------------------------

export type FixedPoint = { iterates: number[]; converged: boolean }

// z_{k+1} = y_n + h·f(t_{n+1}, z_k), empezando en y_n.
export function fixedPoint(f: (t: number, y: number) => number, t: number, y: number, h: number, maxIterations = 80): FixedPoint {
  const iterates = [y]
  for (let k = 0; k < maxIterations; k++) {
    const z = iterates[k]
    const next = y + h * f(t, z)
    if (!Number.isFinite(next) || Math.abs(next) > 1e12) return { iterates, converged: false }
    iterates.push(next)
    if (Math.abs(next - z) <= 1e-12 * Math.max(1, Math.abs(next))) return { iterates, converged: true }
  }
  return { iterates, converged: false }
}

// La ecuación z = y_n + h·f(t_{n+1}, z) con Newton.
export function implicitStep(f: CompiledField, t: number, y: number, h: number): number | null {
  let z = y
  for (let k = 0; k < 60; k++) {
    const { value, dy } = f.partials(t, z)
    const delta = (z - y - h * value) / (1 - h * dy)
    z -= delta
    if (!Number.isFinite(z)) return null
    if (Math.abs(delta) <= 1e-13 * Math.max(1, Math.abs(z))) return z
  }
  return null
}

export type ImplicitNode = {
  t: number
  y: number
  // Iteraciones de punto fijo del paso que llega aquí; null si no converge (o en t₀).
  iterations: number | null
  // h·|∂f/∂y|: si es menor que 1, la iteración es contractiva.
  contraction: number | null
  explicit: number
  exact: number
}

export function implicitEuler(field: CompiledField, problem: EulerProblem, n: number): { nodes: ImplicitNode[]; finished: boolean } {
  const { t0, y0, end } = problem
  const h = (end - t0) / n
  const exact = referenceNodes(problem, n)
  const nodes: ImplicitNode[] = [{ t: t0, y: y0, iterations: null, contraction: null, explicit: y0, exact: y0 }]
  for (let i = 0; i < n; i++) {
    const previous = nodes[i]
    const t = i === n - 1 ? end : t0 + (i + 1) * h
    const y = implicitStep(field, t, previous.y, h)
    if (y == null) return { nodes, finished: false }
    const iteration = fixedPoint(field.value, t, previous.y, h)
    nodes.push({
      t,
      y,
      iterations: iteration.converged ? iteration.iterates.length - 1 : null,
      contraction: h * Math.abs(field.partials(t, y).dy),
      explicit: previous.explicit + h * field.value(previous.t, previous.explicit),
      exact: exact[i + 1],
    })
  }
  return { nodes, finished: true }
}

// --- Taylor y compañía ----------------------------------------------------------------------------

// f, f⁽¹⁾, …: las derivadas de y′ = f(t, y) a lo largo de la solución, con f⁽ᵏ⁺¹⁾ = ∂ₜf⁽ᵏ⁾ + ∂ᵧf⁽ᵏ⁾·f.
// El árbol usa `x` para t, como los campos compilados.
export function totalDerivatives(node: Node, order: number): Node[] {
  const list = [node]
  for (let k = 1; k < order; k++) list.push(simplify(add(differentiate(list[k - 1], "x"), mul(differentiate(list[k - 1], "y"), node))))
  return list
}

export type OneStepMethod = "euler" | "modificado" | "heun" | "taylor2" | "taylor3"

export const ONE_STEP: { id: OneStepMethod; label: string; order: number; tex: string }[] = [
  { id: "euler", label: "Euler", order: 1, tex: "\\phi=f(t,y)" },
  { id: "modificado", label: "Euler modificado", order: 2, tex: "\\phi=f\\big(t+\\tfrac h2,\\,y+\\tfrac h2f(t,y)\\big)" },
  { id: "heun", label: "Heun", order: 2, tex: "\\phi=\\tfrac12\\big(f(t,y)+f(t+h,\\,y+hf(t,y))\\big)" },
  { id: "taylor2", label: "Taylor de orden 2", order: 2, tex: "\\phi=f+\\tfrac h2f^{(1)}" },
  { id: "taylor3", label: "Taylor de orden 3", order: 3, tex: "\\phi=f+\\tfrac h2f^{(1)}+\\tfrac{h^2}{6}f^{(2)}" },
]

export type Increment = (t: number, y: number, h: number) => number

// La función incremento φ(t, y, h) de cada método.
export function increments(field: CompiledField): Record<OneStepMethod, Increment> {
  const f = field.value
  const [, d1, d2] = totalDerivatives(field.node, 3).map((node) => fieldFromNode(node).value)
  return {
    euler: (t, y) => f(t, y),
    modificado: (t, y, h) => f(t + h / 2, y + (h / 2) * f(t, y)),
    heun: (t, y, h) => (f(t, y) + f(t + h, y + h * f(t, y))) / 2,
    taylor2: (t, y, h) => f(t, y) + (h / 2) * d1(t, y),
    taylor3: (t, y, h) => f(t, y) + (h / 2) * d1(t, y) + ((h * h) / 6) * d2(t, y),
  }
}

export type OneStepRun = { points: { x: number; y: number }[]; end: number; maxError: number; localSum: number }

// n pasos iguales, con el error global máximo y la suma de errores locales (los de consistencia).
export function solveOneStep(phi: Increment, problem: EulerProblem, n: number): OneStepRun | null {
  const { t0, y0, end } = problem
  const h = (end - t0) / n
  const exact = referenceNodes(problem, n)
  const points = [{ x: t0, y: y0 }]
  let y = y0
  let maxError = 0
  let localSum = 0
  for (let i = 0; i < n; i++) {
    const t = t0 + i * h
    localSum += Math.abs(exact[i + 1] - exact[i] - h * phi(t, exact[i], h))
    y += h * phi(t, y, h)
    if (!Number.isFinite(y) || !Number.isFinite(exact[i + 1])) return null
    maxError = Math.max(maxError, Math.abs(exact[i + 1] - y))
    points.push({ x: i === n - 1 ? end : t0 + (i + 1) * h, y })
  }
  return { points, end: y, maxError, localSum }
}
