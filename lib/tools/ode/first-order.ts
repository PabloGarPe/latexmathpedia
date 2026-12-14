// Ecuaciones de primer orden (Tema 2 y la «Guía de resolución de EDOs»): comprobaciones de cada familia y
// el cambio que la resuelve. No integra simbólicamente: deriva (de forma exacta, sobre el árbol de la
// expresión), sustituye y comprueba en puntos de muestra lo que no se puede decidir sin un álgebra
// computacional completa (que algo dependa solo de x, que sea homogénea…).

import { fieldFromNode, tex, type Node } from "../numeric/expression.ts"
import { add, dependsOn, differentiate, div, factors, mul, neg, num, product, simplify, sub, substitute, variable } from "../numeric/symbolic.ts"
import { agreeOn, samplePoints, type Agreement, type Point, type Window } from "./integrate.ts"

const field = (node: Node) => fieldFromNode(node)

// ¿∂g/∂(variable) = 0 en las muestras? Es decir, ¿g depende solo de la otra variable?
function independentOf(g: Node, name: "x" | "y", points: Point[]): Agreement {
  const compiled = field(g)
  return agreeOn(points, (x, y) => {
    const { dx, dy } = compiled.partials(x, y)
    return name === "x" ? dx : dy
  }, () => 0)
}

// --- Exactas y factor integrante -----------------------------------------------------------------

export function exactness(M: Node, N: Node, window: Window) {
  const points = samplePoints(window)
  const My = simplify(differentiate(M, "y"))
  const Nx = simplify(differentiate(N, "x"))
  const exact = agreeOn(points, field(My).value, field(Nx).value)
  // μ(x) existe si (M_y − N_x)/N depende solo de x; μ(y), si (N_x − M_y)/M depende solo de y.
  const gx = div(sub(My, Nx), simplify(N))
  const gy = div(sub(Nx, My), simplify(M))
  return {
    My,
    Nx,
    exact,
    factorX: { g: gx, works: independentOf(gx, "y", points) },
    factorY: { g: gy, works: independentOf(gy, "x", points) },
  }
}

// ¿μM dx + μN dy = 0 es exacta?
export function checkFactor(mu: Node, M: Node, N: Node, window: Window): Agreement {
  const a = field(mul(mu, M))
  const b = field(mul(mu, N))
  return agreeOn(samplePoints(window), (x, y) => a.partials(x, y).dy, (x, y) => b.partials(x, y).dx)
}

// ¿F_x = P y F_y = Q? (P, Q = M, N o μM, μN)
export function checkPotential(F: Node, P: Node, Q: Node, window: Window): Agreement {
  const points = samplePoints(window)
  const f = field(F)
  const p = field(P)
  const q = field(Q)
  const first = agreeOn(points, (x, y) => f.partials(x, y).dx, p.value)
  if (first.verdict !== "yes") return first
  return agreeOn(points, (x, y) => f.partials(x, y).dy, q.value)
}

// --- Variables separadas -------------------------------------------------------------------------

// y′ = f(x, y) = g(x)·h(y): se intenta separar el producto tal como está escrito y se comprueba en
// muestras que f(x, y)·f(x₀, y₀) = f(x, y₀)·f(x₀, y).
export function separate(f: Node, window: Window) {
  const points = samplePoints(window)
  const compiled = field(f)
  const base = points.find((point) => {
    const value = compiled.value(point.x, point.y)
    return Number.isFinite(value) && Math.abs(value) > 1e-9
  })
  const numeric: Agreement = base
    ? agreeOn(points, (x, y) => compiled.value(x, y) * compiled.value(base.x, base.y), (x, y) => compiled.value(x, base.y) * compiled.value(base.x, y))
    : { verdict: "unknown", checked: 0 }
  const { numerator, denominator, negative } = factors(f)
  const mixed = [...numerator, ...denominator].some((node) => dependsOn(node, "x") && dependsOn(node, "y"))
  if (mixed) return { numeric, split: null }
  const ofY = (node: Node) => dependsOn(node, "y")
  const g = div(product(numerator.filter((node) => !ofY(node))), product(denominator.filter((node) => !ofY(node))))
  const h = div(product(numerator.filter(ofY)), product(denominator.filter(ofY)))
  return { numeric, split: { g: simplify(negative ? neg(g) : g), h: simplify(h) } }
}

// --- Homogéneas ----------------------------------------------------------------------------------

// f(λx, λy) = f(x, y) para λ > 0; con y = ux queda x·u′ = f(1, u) − u.
export function homogeneity(f: Node, window: Window) {
  const points = samplePoints(window)
  const compiled = field(f)
  let check: Agreement = { verdict: "unknown", checked: 0 }
  for (const lambda of [2, 0.5, 3.7]) {
    check = agreeOn(points, (x, y) => compiled.value(lambda * x, lambda * y), compiled.value)
    if (check.verdict !== "yes") break
  }
  const reduced = simplify(substitute(f, { x: num(1), y: variable("u") }))
  return { check, reduced, separated: simplify(sub(reduced, variable("u"))) }
}

// --- Riccati -------------------------------------------------------------------------------------

// y′ = a(x)y² + b(x)y + c(x) con una solución particular y₁: se comprueba que lo sea y se dan los dos
// cambios habituales. y = y₁ + 1/z da la lineal z′ = −(b + 2ay₁)z − a; y = y₁ + u, la de Bernoulli
// u′ = (b + 2ay₁)u + au².
export function riccati(a: Node, b: Node, c: Node, y1: Node, window: Window) {
  const points = samplePoints(window)
  const solution = field(y1)
  const rhs = field(add(add(mul(a, mul(y1, y1)), mul(b, y1)), c))
  const isSolution = agreeOn(points, (x) => solution.partials(x, 0).dx, (x) => rhs.value(x, 0))
  const linearCoefficient = simplify(add(b, mul(num(2), mul(a, y1))))
  return { isSolution, linearCoefficient }
}

// --- LaTeX ---------------------------------------------------------------------------------------

export const nodeTex = (node: Node) => tex(simplify(node))

// «\left(x+1\right)» si hace falta paréntesis al multiplicar.
export function factorTex(node: Node): string {
  const simple = simplify(node)
  const text = tex(simple)
  return simple.type === "bin" && (simple.op === "+" || simple.op === "-") ? `\\left(${text}\\right)` : simple.type === "neg" ? `\\left(${text}\\right)` : text
}

// El campo y′ = F(x, y) de cada familia, para el dibujo.
export const linearField = (p: Node, q: Node): Node => sub(q, mul(p, variable("y")))
export const exactField = (M: Node, N: Node): Node => neg(div(M, N))
export const riccatiField = (a: Node, b: Node, c: Node): Node => add(add(mul(a, mul(variable("y"), variable("y"))), mul(b, variable("y"))), c)
