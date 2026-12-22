// Integrales primeras (Ecuaciones Diferenciales I, tema 11): H es integral primera de x′ = F(x, y), y′ = G(x, y) si es constante a lo
// largo de las soluciones, es decir, si Ḣ = ∂H/∂x·F + ∂H/∂y·G ≡ 0. Se calcula Ḣ simbólicamente, se comprueba en una malla, se
// mide cuánto cambia H a lo largo de una órbita calculada con RK4 y se decide si dos integrales son funcionalmente independientes.
import { evaluate, constant, fieldFromNode, tex, type CompiledField, type Node } from "../numeric/expression.ts"
import { add, differentiate, mul, simplify, sub } from "../numeric/symbolic.ts"
import { planarOrbit, samplePoints, type Point, type Window } from "./integrate.ts"

export type Verdict = "yes" | "no" | "unknown"

export type FirstIntegralReport = {
  derivative: Node
  derivativeTex: string
  symbolicZero: boolean
  verdict: Verdict
  checked: number
  worst: number
  // Variación máxima de H sobre las órbitas dibujadas, relativa a la escala de H.
  drift: number
}

const value = (node: Node, x: number, y: number) => evaluate(node, constant(x), constant(y)).v

export function derivativeAlongFlow(H: Node, F: Node, G: Node): Node {
  return simplify(add(mul(differentiate(H, "x"), F), mul(differentiate(H, "y"), G)))
}

export function checkFirstIntegral(H: CompiledField, F: CompiledField, G: CompiledField, window: Window, starts: Point[] = []): FirstIntegralReport {
  const derivative = derivativeAlongFlow(H.node, F.node, G.node)
  const symbolicZero = derivative.type === "num" && derivative.value === 0
  let checked = 0
  let worst = 0
  const points = samplePoints(window, 9)
  for (const { x, y } of points) {
    const d = value(derivative, x, y)
    const scale = 1 + Math.abs(value(differentiate(H.node, "x"), x, y) * F.value(x, y)) + Math.abs(value(differentiate(H.node, "y"), x, y) * G.value(x, y))
    if (!Number.isFinite(d) || !Number.isFinite(scale)) continue
    checked++
    worst = Math.max(worst, Math.abs(d) / scale)
  }
  const field = (x: number, y: number): [number, number] => [F.value(x, y), G.value(x, y)]
  let drift = 0
  for (const start of starts) {
    const { points: orbit } = planarOrbit(field, start, window)
    const values = orbit.map((p) => H.value(p.x, p.y)).filter(Number.isFinite)
    if (values.length < 3) continue
    const spread = Math.max(...values) - Math.min(...values)
    drift = Math.max(drift, spread / (1 + Math.max(...values.map(Math.abs))))
  }
  const verdict: Verdict = symbolicZero ? "yes" : checked < 5 ? "unknown" : worst < 1e-9 ? "yes" : "no"
  return { derivative, derivativeTex: tex(derivative), symbolicZero, verdict, checked, worst, drift }
}

// ∇H₁ y ∇H₂ no paralelos (∂₁H·∂₂K − ∂₂H·∂₁K ≠ 0) en algún punto: independencia funcional.
export function independent(H: CompiledField, K: CompiledField, window: Window): { verdict: Verdict; point: Point | null } {
  const wedge = simplify(sub(mul(differentiate(H.node, "x"), differentiate(K.node, "y")), mul(differentiate(H.node, "y"), differentiate(K.node, "x"))))
  let nonZero = 0
  let seen = 0
  let at: Point | null = null
  for (const p of samplePoints(window, 9)) {
    const w = value(wedge, p.x, p.y)
    if (!Number.isFinite(w)) continue
    seen++
    if (Math.abs(w) > 1e-9) (nonZero++, (at ??= p))
  }
  return { verdict: seen < 5 ? "unknown" : nonZero > 0 ? "yes" : "no", point: at }
}

// Valor de H en cada punto de partida: son las curvas de nivel que se dibujan.
export const levelsAt = (H: CompiledField, starts: Point[]): number[] => [...new Set(starts.map((p) => H.value(p.x, p.y)).filter(Number.isFinite).map((v) => Number(v.toPrecision(10))))]

export const asField = fieldFromNode
