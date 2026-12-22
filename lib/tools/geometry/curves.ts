// Curvas parametrizadas en ℝ² y ℝ³: velocidad, triedro de Frenet, curvatura, torsión y longitud de arco.
// Las derivadas de cada componente son simbólicas (lib/tools/numeric/symbolic.ts), no diferencias finitas.
import { integrate } from "../analysis/quadrature.ts"
import { constant, evaluate, parseExpression, timeToX, type Node } from "../numeric/expression.ts"
import { differentiate, simplify } from "../numeric/symbolic.ts"

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }
export type Vector = number[]

export type Curve = {
  dimension: 2 | 3
  components: Node[]
  // derivatives[k] = derivadas de orden k+1 de cada componente.
  derivatives: Node[][]
}

export function parseCurve(texts: string[]): Parsed<Curve> {
  const used = texts.filter((text) => text.trim() !== "")
  if (used.length < 2) return { ok: false, error: "Escribe al menos x(t) e y(t)." }
  const names = ["x(t)", "y(t)", "z(t)"]
  const components: Node[] = []
  for (const [i, text] of used.entries()) {
    const parsed = parseExpression(timeToX(text), ["x"], `Escribe ${names[i]}.`)
    if (!parsed.ok) return { ok: false, error: `${names[i]}: ${parsed.error}` }
    components.push(parsed.value)
  }
  const first = components.map((node) => simplify(differentiate(node, "x")))
  const second = first.map((node) => simplify(differentiate(node, "x")))
  const third = second.map((node) => simplify(differentiate(node, "x")))
  return { ok: true, value: { dimension: components.length === 2 ? 2 : 3, components, derivatives: [first, second, third] } }
}

const at = (nodes: Node[], t: number): Vector => nodes.map((node) => evaluate(node, constant(t)).v)

export const position = (curve: Curve, t: number) => at(curve.components, t)
export const derivative = (curve: Curve, order: 1 | 2 | 3, t: number) => at(curve.derivatives[order - 1], t)

const dot = (a: Vector, b: Vector) => a.reduce((sum, value, i) => sum + value * b[i], 0)
const norm = (a: Vector) => Math.sqrt(dot(a, a))
const scale = (a: Vector, k: number) => a.map((value) => value * k)
const cross = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

export const speed = (curve: Curve, t: number) => norm(derivative(curve, 1, t))

export type Frenet = {
  t: number
  point: Vector
  velocity: Vector
  acceleration: Vector
  speed: number
  // Vector tangente, normal y (en ℝ³) binormal unitarios.
  tangent: Vector
  normal: Vector | null
  binormal: Vector | null
  // En ℝ² la curvatura lleva signo (positiva si gira a la izquierda); en ℝ³ es ≥ 0.
  curvature: number
  torsion: number | null
  // Centro del círculo osculador (si la curvatura no es 0).
  center: Vector | null
}

export const SINGULAR = 1e-9

export function frenetAt(curve: Curve, t: number): Frenet | { singular: true; t: number } {
  const v = derivative(curve, 1, t)
  const a = derivative(curve, 2, t)
  const s = norm(v)
  if (!(s > SINGULAR) || !Number.isFinite(s)) return { singular: true, t }
  const point = position(curve, t)
  const tangent = scale(v, 1 / s)
  if (curve.dimension === 2) {
    const k = (v[0] * a[1] - v[1] * a[0]) / s ** 3
    const normal = [-tangent[1], tangent[0]]
    const center = Math.abs(k) > 1e-12 ? point.map((value, i) => value + normal[i] / k) : null
    return { t, point, velocity: v, acceleration: a, speed: s, tangent, normal, binormal: null, curvature: k, torsion: null, center }
  }
  const c = cross(v, a)
  const cn = norm(c)
  const k = cn / s ** 3
  if (cn < 1e-10 * Math.max(1, s ** 3)) return { t, point, velocity: v, acceleration: a, speed: s, tangent, normal: null, binormal: null, curvature: 0, torsion: null, center: null }
  const binormal = scale(c, 1 / cn)
  const normal = cross(binormal, tangent)
  const d3 = derivative(curve, 3, t)
  const torsion = dot(c, d3) / cn ** 2
  const center = point.map((value, i) => value + normal[i] / k)
  return { t, point, velocity: v, acceleration: a, speed: s, tangent, normal, binormal, curvature: k, torsion, center }
}

export type ArcLength = { value: number; error: number; reliable: boolean }

export function arcLength(curve: Curve, from: number, to: number): ArcLength {
  const result = integrate((t) => speed(curve, t), from, to)
  return { value: result.value, error: result.error, reliable: result.status === "finita" }
}

// El parámetro t tal que la longitud de arco desde `from` es `length` (por bisección; el arco crece con t si es regular).
export function parameterAtLength(curve: Curve, from: number, length: number, limit: number): number | null {
  if (length < 0) return null
  if (arcLength(curve, from, limit).value < length) return null
  let low = from
  let high = limit
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2
    if (arcLength(curve, from, middle).value < length) low = middle
    else high = middle
  }
  return (low + high) / 2
}

export type Diagnosis = {
  samples: number
  // Parámetros donde la velocidad se anula (la curva no es regular).
  singular: number[]
  planar: boolean | null
  // Curvatura y torsión constantes: círculo, recta o hélice circular.
  constantCurvature: boolean
  constantTorsion: boolean | null
  minSpeed: number
}

export function diagnose(curve: Curve, from: number, to: number, count = 200): Diagnosis {
  const samples = Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count)
  const singular: number[] = []
  const curvatures: number[] = []
  const torsions: number[] = []
  let minSpeed = Infinity
  for (const t of samples) {
    const s = speed(curve, t)
    minSpeed = Math.min(minSpeed, s)
    const frame = frenetAt(curve, t)
    if ("singular" in frame) {
      singular.push(t)
      continue
    }
    curvatures.push(frame.curvature)
    if (frame.torsion != null) torsions.push(frame.torsion)
  }
  const constant = (values: number[]) => values.length > 0 && values.every((value) => Math.abs(value - values[0]) <= 1e-7 * Math.max(1, Math.abs(values[0])))
  return {
    samples: samples.length,
    singular,
    planar: curve.dimension === 2 ? true : torsions.length ? torsions.every((value) => Math.abs(value) < 1e-8) : null,
    constantCurvature: constant(curvatures),
    constantTorsion: curve.dimension === 3 && torsions.length ? constant(torsions) : null,
    minSpeed,
  }
}
