// Cuadraturas con función peso: momentos, polinomios ortogonales mónicos y fórmulas de grado máximo con
// nodos prefijados. Todos los momentos son racionales salvo una constante común (π, √π), así que los
// polinomios salen exactos.

import { add, div, fraction, mul, neg, ONE, sub, toNumber, ZERO, type Fraction } from "../algebra/fraction.ts"
import { solveSystem } from "../algebra/matrix.ts"
import { multiplyPolynomials, numericRoots, squareFree, type Polynomial } from "../algebra/polynomial.ts"
import { referenceIntegral } from "./integration.ts"

export type WeightId = "legendre" | "unidad" | "chebyshev1" | "chebyshev2" | "laguerre" | "hermite"

const factorial = (n: number): bigint => (n <= 1 ? BigInt(1) : BigInt(n) * factorial(n - 1))
const centralBinomial = (j: number) => fraction(factorial(2 * j), factorial(j) * factorial(j) * BigInt(4) ** BigInt(j))

type Weight = {
  label: string
  tex: string
  support: [number, number]
  // La constante que multiplica a todos los momentos racionales.
  constant: number
  constantTex: string
  moment: (k: number) => Fraction
}

export const WEIGHTS: Record<WeightId, Weight> = {
  legendre: { label: "ω = 1 en [−1, 1] (Legendre)", tex: "\\omega(x)=1,\\ x\\in[-1,1]", support: [-1, 1], constant: 1, constantTex: "", moment: (k) => (k % 2 ? ZERO : fraction(2, k + 1)) },
  unidad: { label: "ω = 1 en [0, 1]", tex: "\\omega(x)=1,\\ x\\in[0,1]", support: [0, 1], constant: 1, constantTex: "", moment: (k) => fraction(1, k + 1) },
  chebyshev1: { label: "ω = 1/√(1−x²) (Chebyshev 1.ª)", tex: "\\omega(x)=\\tfrac{1}{\\sqrt{1-x^2}},\\ x\\in(-1,1)", support: [-1, 1], constant: Math.PI, constantTex: "\\pi", moment: (k) => (k % 2 ? ZERO : centralBinomial(k / 2)) },
  chebyshev2: {
    label: "ω = √(1−x²) (Chebyshev 2.ª)",
    tex: "\\omega(x)=\\sqrt{1-x^2},\\ x\\in[-1,1]",
    support: [-1, 1],
    constant: Math.PI / 2,
    constantTex: "\\tfrac{\\pi}{2}",
    moment: (k) => (k % 2 ? ZERO : div(centralBinomial(k / 2), fraction(k / 2 + 1))),
  },
  laguerre: { label: "ω = e⁻ˣ en [0, ∞) (Laguerre)", tex: "\\omega(x)=e^{-x},\\ x\\in[0,\\infty)", support: [0, Infinity], constant: 1, constantTex: "", moment: (k) => fraction(factorial(k)) },
  hermite: {
    label: "ω = e^(−x²) en ℝ (Hermite)",
    tex: "\\omega(x)=e^{-x^2},\\ x\\in\\mathbb R",
    support: [-Infinity, Infinity],
    constant: Math.sqrt(Math.PI),
    constantTex: "\\sqrt{\\pi}",
    moment: (k) => (k % 2 ? ZERO : fraction(factorial(k), factorial(k / 2) * BigInt(4) ** BigInt(k / 2))),
  },
}

// L[p] = ∫ p·w, sin la constante.
const functional = (weight: Weight, p: Polynomial) => p.reduce((sum, c, k) => add(sum, mul(c, weight.moment(k))), ZERO)

// p₀ … pₙ mónicos por Gram-Schmidt sobre 1, x, x², …, como en los apuntes: a xᵏ se le resta su proyección
// sobre los anteriores. `projections[k][j]` es el coeficiente ⟨xᵏ, pⱼ⟩ / ⟨pⱼ, pⱼ⟩.
export function orthogonalPolynomials(id: WeightId, n: number) {
  const weight = WEIGHTS[id]
  const polynomials: Polynomial[] = [[ONE]]
  const projections: Fraction[][] = [[]]
  for (let k = 1; k <= n; k++) {
    const power: Polynomial = [...new Array<Fraction>(k).fill(ZERO), ONE]
    const next = [...power]
    projections.push(
      polynomials.map((p) => {
        const coefficient = div(functional(weight, multiplyPolynomials(power, p)), functional(weight, multiplyPolynomials(p, p)))
        p.forEach((c, i) => (next[i] = sub(next[i], mul(coefficient, c))))
        return coefficient
      })
    )
    polynomials.push(next)
  }
  return { polynomials, projections }
}

export type WeightedRule = {
  // Polinomio de los nodos libres (mónico), y el de los fijos.
  free: Polynomial
  fixed: Polynomial
  nodes: { x: number; weight: number; prescribed: boolean }[]
  degree: number
}

export const MAX_WEIGHTED_NODES = 8

// Fórmula de tipo interpolatorio con `n` nodos, de los que `prescribed` vienen dados: los libres son las
// raíces del polinomio de grado n − m ortogonal a los de grado menor respecto de w·∏(x − fijo).
export function weightedRule(id: WeightId, n: number, prescribed: Fraction[]): { ok: true; value: WeightedRule } | { ok: false; error: string } {
  const weight = WEIGHTS[id]
  const fixed = prescribed.reduce<Polynomial>((p, node) => multiplyPolynomials(p, [neg(node), ONE]), [ONE])
  const count = n - prescribed.length
  let free: Polynomial = [ONE]
  if (count > 0) {
    const moment = (power: number) => functional(weight, [...new Array<Fraction>(power).fill(ZERO), ...fixed])
    const system = Array.from({ length: count }, (_, j) => [...Array.from({ length: count }, (_, i) => moment(i + j)), neg(moment(count + j))])
    const solved = solveSystem(system)
    if (solved.kind !== "SCD") return { ok: false, error: "Con esos nodos fijos no hay un único polinomio para los nodos libres: cambia alguno (o el número total)." }
    free = [...(solved.particular as Fraction[]), ONE]
  }
  const roots = count > 0 ? numericRoots(free) : []
  if (count > 0 && (squareFree(free).some((factor) => factor.multiplicity > 1) || roots.some((root) => Math.abs(root.im) > 1e-9))) {
    return { ok: false, error: "Los nodos libres no salen reales y distintos con esos nodos fijos. Los fijos en los extremos del soporte o fuera de él siempre funcionan." }
  }
  const all = [...prescribed.map((node) => ({ x: toNumber(node), prescribed: true })), ...roots.map((root) => ({ x: root.re, prescribed: false }))].sort((a, b) => a.x - b.x)
  if (all.some((node, i) => i > 0 && Math.abs(node.x - all[i - 1].x) < 1e-9)) return { ok: false, error: "Un nodo libre coincide con uno fijo: esa elección no da una fórmula." }

  const moments = Array.from({ length: 2 * n + 1 }, (_, k) => toNumber(weight.moment(k)) * weight.constant)
  const nodes = all.map((node, i) => {
    let basis = [1]
    all.forEach((other, j) => {
      if (i === j) return
      const next = new Array<number>(basis.length + 1).fill(0)
      basis.forEach((c, k) => {
        next[k + 1] += c / (node.x - other.x)
        next[k] -= (c * other.x) / (node.x - other.x)
      })
      basis = next
    })
    return { ...node, weight: basis.reduce((sum, c, k) => sum + c * moments[k], 0) }
  })

  let degree = -1
  for (let k = 0; k <= 2 * n; k++) {
    let value = 0
    let size = Math.abs(moments[k])
    for (const node of nodes) {
      value += node.weight * node.x ** k
      size += Math.abs(node.weight * node.x ** k)
    }
    if (Math.abs(value - moments[k]) > 1e-9 * Math.max(size, 1)) break
    degree = k
  }
  return { ok: true, value: { free, fixed, nodes, degree } }
}

export const applyRule = (rule: WeightedRule, f: (x: number) => number) => rule.nodes.reduce((sum, node) => sum + node.weight * f(node.x), 0)

// ∫ f·ω con otra cuadratura, para comparar. En los pesos de Chebyshev el cambio x = cos θ quita la singularidad.
export function weightedIntegral(id: WeightId, f: (x: number) => number): number {
  if (id === "chebyshev1") return referenceIntegral((t) => f(Math.cos(t)), 0, Math.PI)
  if (id === "chebyshev2") return referenceIntegral((t) => f(Math.cos(t)) * Math.sin(t) ** 2, 0, Math.PI)
  if (id === "laguerre") return referenceIntegral((x) => f(x) * Math.exp(-x), 0, 60, 12000)
  if (id === "hermite") return referenceIntegral((x) => f(x) * Math.exp(-x * x), -10, 10, 8000)
  return referenceIntegral(f, ...WEIGHTS[id].support)
}

// Los apuntes exigen que los nodos prefijados no estén en el interior de (α, β): así ∏(x − tⱼ) no cambia de
// signo y el teorema asegura que la fórmula existe.
export const hasInteriorNode = (id: WeightId, prescribed: Fraction[]) => prescribed.some((node) => toNumber(node) > WEIGHTS[id].support[0] && toNumber(node) < WEIGHTS[id].support[1])

export const isPositiveRule = (rule: WeightedRule) => rule.nodes.every((node) => node.weight > 0)
export const nodesInSupport = (id: WeightId, rule: WeightedRule) => rule.nodes.every((node) => node.x >= WEIGHTS[id].support[0] - 1e-9 && node.x <= WEIGHTS[id].support[1] + 1e-9)
