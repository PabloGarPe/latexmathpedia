// Cálculos de las animaciones de Métodos Numéricos (#675): coma flotante, raíces, interpolación y derivación.

import { mul, sub, fraction, type Fraction } from "../tools/algebra/fraction.ts"
import { barycentric, interpolationNodes, maxDifference, type NodeKind } from "../tools/numeric/interpolation-extra.ts"
import { applyFormula, differenceFormula } from "../tools/numeric/differentiation.ts"
import { bisection, fixedPoint, newton, secant } from "../tools/numeric/roots.ts"
import { exactValue } from "../tools/numeric/rounding.ts"

// Coma flotante de juguete: 1,m · 2ᵉ con `bits` cifras en la mantisa y e de −2 a 2, más los subnormales.
export function toyFloats(bits: number): number[] {
  const count = 2 ** bits
  const mantissas = Array.from({ length: count }, (_, k) => k / count)
  return [...mantissas.map((m) => m / 4), ...[-2, -1, 0, 1, 2].flatMap((e) => mantissas.map((m) => (1 + m) * 2 ** e))]
}

export const nearest = (values: number[], x: number) => values.reduce((best, value) => (Math.abs(value - x) < Math.abs(best - x) ? value : best))

// Distancia entre los dos números de la lista que rodean a x.
export function gapAt(values: number[], x: number) {
  const after = values.findIndex((value) => value > x)
  const next = after < 0 ? values.length - 1 : Math.max(after, 1)
  return values[next] - values[next - 1]
}

// 0,1 + 0,2 visto con lupa: a qué distancia de 0,3 queda cada cosa, en unidades de 10⁻¹⁷.
export function tenthSum() {
  const [tenth, fifth, target] = [fraction(1, 10), fraction(2, 10), fraction(3, 10)]
  const lens = ({ n, d }: Fraction) => Number((n * BigInt(10) ** BigInt(20)) / d) / 1000
  const [a, b] = [lens(sub(exactValue(0.1), tenth)), lens(sub(exactValue(0.2), fifth))]
  const gap = lens(mul(fraction(1), fraction(BigInt(1), BigInt(2) ** BigInt(54))))
  const stored = lens(sub(exactValue(0.3), target))
  return { a, b, sum: a + b, stored, next: lens(sub(exactValue(0.1 + 0.2), target)), gap, ticks: [-1, 0, 1, 2].map((k) => stored + k * gap) }
}

const DIGITS = 8
// √(x+1) − √x con una calculadora de 8 cifras: restando y con la fórmula que no resta.
export function cancellation(x: number) {
  const round = (value: number) => Number(value.toPrecision(DIGITS))
  const [big, small] = [round(Math.sqrt(x + 1)), round(Math.sqrt(x))]
  const exact = 1 / (Math.sqrt(x + 1) + Math.sqrt(x))
  const difference = Number((big - small).toFixed(7))
  return { big, small, difference, exact, good: goodDigits(difference, exact), rewritten: round(1 / round(big + small)) }
}
// Cifras significativas correctas, de 0 a 8.
export function goodDigits(value: number, exact: number) {
  const error = Math.abs(value - exact) / Math.abs(exact)
  return error === 0 ? DIGITS : Math.min(Math.max(Math.floor(-Math.log10(2 * error)), 0), DIGITS)
}

// El polinomio de los apuntes, x³ − 2x − 5, con su cero entre 2 y 3.
export const cubic = (x: number) => x ** 3 - 2 * x - 5
const cubicDual = (x: number) => ({ value: cubic(x), derivative: 3 * x * x - 2 })
export const CUBIC_ROOT = 2.0945514815423265
const STEPS = { tolerance: 0, maxIterations: 60 }
export const cubeRootForm = (x: number) => Math.cbrt(2 * x + 5)

const iterationsOf = {
  biseccion: () => bisection(cubic, 2, 3, STEPS).rows.map((row) => (row[1] + row[2]) / 2),
  fijo: () => fixedPoint((x) => ({ value: cubeRootForm(x), derivative: 0 }), 3, STEPS).iterates.slice(1),
  secante: () => secant(cubic, 2, 3, STEPS).iterates.slice(2),
  newton: () => newton(cubicDual, 3, STEPS).iterates.slice(1),
}
export type RaceMethod = keyof typeof iterationsOf
// Lo que da cada método en el paso n = 1, 2, 3…; si ya ha llegado, se queda donde está.
export function race(method: RaceMethod, steps: number): number[] {
  const values = iterationsOf[method]()
  return Array.from({ length: steps }, (_, i) => values[Math.min(i, values.length - 1)])
}
// El dibujo del paso n: los puntos de los que sale la recta (o el intervalo) y el que da.
export function raceStep(method: "biseccion" | "secante" | "newton", n: number): { from: number[]; to: number } {
  if (method === "biseccion") {
    const [, a, b] = bisection(cubic, 2, 3, STEPS).rows[n - 1]
    return { from: [a, b], to: (a + b) / 2 }
  }
  const points = method === "secante" ? secant(cubic, 2, 3, STEPS).iterates : newton(cubicDual, 3, STEPS).iterates
  return method === "secante" ? { from: [points[n - 1], points[n]], to: points[n + 1] } : { from: [points[n - 1]], to: points[n] }
}
export const correctDigits = (x: number, root = CUBIC_ROOT) => Math.min(-Math.log10(Math.max(Math.abs(x - root), 1e-16)), 15)

// Newton sobre x³ − x, que tiene los ceros −1, 0 y 1, un ciclo en ±1/√5 y tangentes horizontales en ±1/√3.
export const wave = (x: number) => x ** 3 - x
export const waveSlope = (x: number) => 3 * x * x - 1
export const CYCLE = 1 / Math.sqrt(5)
export type NewtonEnd = { kind: "raiz"; root: number; steps: number } | { kind: "bucle" } | { kind: "horizontal" }
export function newtonPath(start: number, most = 60): { points: number[]; end: NewtonEnd } {
  const points = [start]
  if (Math.abs(Math.abs(start) - CYCLE) < 1e-9) return { points: [start, -start, start], end: { kind: "bucle" } }
  for (let steps = 0; steps < most; steps++) {
    const x = points[steps]
    const root = [-1, 0, 1].find((value) => Math.abs(x - value) < 5e-7)
    if (root !== undefined) return { points, end: { kind: "raiz", root, steps } }
    if (Math.abs(waveSlope(x)) < 1e-9) return { points, end: { kind: "horizontal" } }
    points.push(x - wave(x) / waveSlope(x))
  }
  return { points, end: { kind: "bucle" } }
}

export const FIXED_POINTS = [
  { id: "coseno", tex: "\\cos x", g: Math.cos, slope: (x: number) => -Math.sin(x), root: 0.7390851332151607, start: 0.1, x: [0, 1.5] as [number, number] },
  { id: "raiz", tex: "\\sqrt[3]{2x+5}", g: cubeRootForm, slope: (x: number) => 2 / (3 * Math.cbrt(2 * x + 5) ** 2), root: CUBIC_ROOT, start: 0.2, x: [0, 4] as [number, number] },
  { id: "cubo", tex: "\\tfrac{x^3-5}{2}", g: (x: number) => (x ** 3 - 5) / 2, slope: (x: number) => 1.5 * x * x, root: CUBIC_ROOT, start: 2.15, x: [0, 4] as [number, number] },
]
// Telaraña: del eje a la curva, de la curva a la bisectriz, y vuelta a empezar.
export function cobweb(g: (x: number) => number, start: number, steps: number, limit = 50) {
  const points = [{ x: start, y: 0 }]
  let x = start
  for (let i = 0; i < steps && Math.abs(x) < limit; i++) {
    const y = g(x)
    points.push({ x, y }, { x: y, y })
    x = y
  }
  return { points, x }
}

export const runge = (x: number) => 1 / (1 + x * x)
export function rungeFit(kind: NodeKind, count: number) {
  const nodes = interpolationNodes(kind, -5, 5, count)
  const p = barycentric(nodes, nodes.map(runge))
  return { nodes, p, error: maxDifference(runge, p, -5, 5, 1000) }
}
export const nodal = (nodes: number[]) => (x: number) => nodes.reduce((product, node) => product * (x - node), 1)
export const nodalPeak = (nodes: number[]) => maxDifference(nodal(nodes), () => 0, -1, 1, 800)

export type Formula = "progresiva-2" | "centrada-3"
export const derivativeError = (id: Formula, h: number) => Math.abs(applyFormula(differenceFormula(id)!, Math.exp, 1, h) - Math.E)
// Lo que se equivoca la fórmula (h/2·f″, h²/6·f‴) y lo que mete el redondeo al restar, para eˣ en 1.
export const formulaError = (id: Formula, h: number) => (id === "progresiva-2" ? h / 2 : (h * h) / 6) * Math.E
export const roundingError = (id: Formula, h: number) => (Number.EPSILON * Math.E) / (id === "progresiva-2" ? 1 : 2) / h
