// Límites de funciones de una variable por análisis numérico de las sucesiones de valores cerca del punto (o hacia ±∞),
// con la clasificación de la indeterminación y los pasos de la regla de L'Hôpital. NO es una demostración: la
// herramienta lo dice, y cuando el comportamiento no se decide con números devuelve «no concluyente».
import { evaluate, parseExpression, tex, type Node, type Parsed } from "../numeric/expression.ts"
import { differentiate, simplify } from "../numeric/symbolic.ts"

export type Target = { kind: "finite"; value: number } | { kind: "inf"; sign: 1 | -1 }
export type Behaviour =
  | { type: "finite"; value: number; nice: string | null; niceTex: string | null }
  | { type: "infinite"; sign: 1 | -1 }
  // «no existe» (oscila o los laterales difieren) o «no concluyente» (los números no deciden).
  | { type: "none"; reason: string }
  | { type: "undefined" }

export type Sample = { x: number; y: number }
export type SideResult = { label: string; behaviour: Behaviour; samples: Sample[] }

const FINITE_OFFSETS = [1e-1, 1e-2, 1e-3, 1e-4, 1e-5]
const INFINITE_POINTS = [1e2, 1e3, 1e4, 1e5, 1e6, 1e7]

const at = (node: Node, x: number) => evaluate(node, { v: x, d: 0 }).v

// Valores recientes reconocibles: enteros, fracciones con denominador ≤ 12, e, 1/e, π y sus mitades y cuartos.
const CONSTANTS: { value: number; text: string; tex: string }[] = [
  { value: Math.E, text: "e", tex: "e" },
  { value: 1 / Math.E, text: "1/e", tex: "\\frac1e" },
  { value: Math.PI, text: "π", tex: "\\pi" },
  { value: Math.PI / 2, text: "π/2", tex: "\\frac{\\pi}{2}" },
  { value: Math.PI / 4, text: "π/4", tex: "\\frac{\\pi}{4}" },
  { value: Math.SQRT2, text: "√2", tex: "\\sqrt2" },
  { value: Math.SQRT2 / 2, text: "√2/2", tex: "\\frac{\\sqrt2}{2}" },
  { value: Math.sqrt(3) / 2, text: "√3/2", tex: "\\frac{\\sqrt3}{2}" },
  { value: Math.log(2), text: "ln 2", tex: "\\ln 2" },
  { value: Math.exp(2), text: "e²", tex: "e^{2}" },
  { value: 1 / Math.exp(2), text: "e⁻²", tex: "e^{-2}" },
  { value: Math.sqrt(Math.E), text: "√e", tex: "\\sqrt e" },
]

export function snap(value: number): { nice: string | null; niceTex: string | null; value: number } {
  const close = (a: number, b: number) => Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(b))
  if (close(value, 0) && Math.abs(value) < 1e-5) return { nice: "0", niceTex: "0", value: 0 }
  for (let q = 1; q <= 12; q++) {
    const p = Math.round(value * q)
    if (close(value, p / q) && Math.abs(p) <= 10000) {
      if (p === 0) return { nice: "0", niceTex: "0", value: 0 }
      const divisor = gcd(Math.abs(p), q)
      const [n, d] = [p / divisor, q / divisor]
      return d === 1 ? { nice: String(n), niceTex: String(n), value: n } : { nice: `${n}/${d}`, niceTex: `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`, value: n / d }
    }
  }
  for (const c of CONSTANTS) {
    for (const k of [1, -1]) if (close(value, k * c.value)) return { nice: `${k < 0 ? "−" : ""}${c.text}`, niceTex: `${k < 0 ? "-" : ""}${c.tex}`, value: k * c.value }
  }
  return { nice: null, niceTex: null, value }
}
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

// Clasifica una sucesión de valores f(xₖ) cuando xₖ se acerca al destino.
export function classify(values: number[]): Behaviour {
  const usable = values.filter((v) => !Number.isNaN(v))
  if (usable.length < 3) return { type: "undefined" }
  const v = usable
  const n = v.length
  const last = v[n - 1]
  const diffs = v.slice(1).map((value, i) => value - v[i])
  const magnitude = (x: number) => Math.abs(x)

  // Divergencia: valores cada vez mayores en módulo y del mismo signo, sin que los incrementos se encojan.
  const growing = v.slice(-4).every((x, i, a) => i === 0 || (Math.sign(x) === Math.sign(a[0]) && magnitude(x) > magnitude(a[i - 1])))
  const lastDiffs = diffs.slice(-3)
  const notShrinking = lastDiffs.every((d, i, a) => i === 0 || magnitude(d) >= 0.8 * magnitude(a[i - 1]))
  if (growing && (magnitude(last) >= 1e4 || notShrinking) && magnitude(last) > 3 && Number.isFinite(last) !== false) {
    return { type: "infinite", sign: last > 0 ? 1 : -1 }
  }
  if (!Number.isFinite(last)) return { type: "infinite", sign: last > 0 ? 1 : -1 }

  // Oscilación: los incrementos cambian de signo y no se apagan.
  const signChanges = diffs.slice(-4).filter((d, i, a) => i > 0 && Math.sign(d) !== Math.sign(a[i - 1]) && d !== 0).length
  const recent = diffs.slice(-3).map(magnitude)
  if (signChanges >= 2 && recent[recent.length - 1] > 1e-3 * Math.max(1, magnitude(last))) return { type: "none", reason: "oscila: los valores no se estabilizan" }

  // Convergencia: los incrementos se encogen; se extrapola con la razón de las dos últimas diferencias.
  const d1 = diffs[diffs.length - 2]
  const d2 = diffs[diffs.length - 1]
  const scale = Math.max(1, magnitude(last))
  let estimate = last
  if (d1 !== 0 && d2 !== 0) {
    const ratio = d2 / d1
    if (ratio > 0 && ratio < 0.95) estimate = last + (d2 * ratio) / (1 - ratio)
    else if (ratio <= 0 && ratio > -0.95) estimate = last + (d2 * ratio) / (1 - ratio)
  }
  if (magnitude(d2) <= 1e-2 * scale && magnitude(estimate - last) <= 1e-2 * scale) {
    const snapped = snap(estimate)
    // Un límite 0 que se acerca despacio (x·ln x) se reconoce porque los valores se apagan en módulo.
    return { type: "finite", value: snapped.value, nice: snapped.nice, niceTex: snapped.niceTex }
  }
  return { type: "none", reason: "los valores no se estabilizan con los datos disponibles (no concluyente)" }
}

export function sideSamples(node: Node, target: Target, side: "left" | "right" | "inf"): Sample[] {
  if (target.kind === "inf") return INFINITE_POINTS.map((m) => ({ x: target.sign * m, y: at(node, target.sign * m) }))
  const sign = side === "left" ? -1 : 1
  return FINITE_OFFSETS.map((h) => ({ x: target.value + sign * h, y: at(node, target.value + sign * h) }))
}

export type LimitResult = {
  sides: SideResult[]
  overall: Behaviour
  // Indeterminación del primer nivel de la expresión («0/0», «∞/∞», «0·∞», «∞−∞», «1^∞», «0^0», «∞^0»), si la hay.
  form: string | null
  steps: LhopitalStep[]
}

export type LhopitalStep = { numerator: Node; denominator: Node; behaviour: Behaviour; form: string | null }

function combine(sides: SideResult[]): Behaviour {
  const defined = sides.filter((s) => s.behaviour.type !== "undefined")
  if (defined.length === 0) return { type: "undefined" }
  if (defined.length === 1) return defined[0].behaviour
  const [a, b] = [defined[0].behaviour, defined[1].behaviour]
  if (a.type === "finite" && b.type === "finite") {
    return Math.abs(a.value - b.value) <= 1e-5 * Math.max(1, Math.abs(a.value)) ? a : { type: "none", reason: "los límites laterales son distintos" }
  }
  if (a.type === "infinite" && b.type === "infinite") return a.sign === b.sign ? a : { type: "none", reason: "los límites laterales son +∞ y −∞" }
  if (a.type === "none" || b.type === "none") return a.type === "none" ? a : b
  return { type: "none", reason: "los límites laterales son distintos" }
}

export function limitBehaviour(node: Node, target: Target): { sides: SideResult[]; overall: Behaviour } {
  const specs: { label: string; side: "left" | "right" | "inf" }[] =
    target.kind === "inf" ? [{ label: target.sign > 0 ? "x → +∞" : "x → −∞", side: "inf" }] : [{ label: "por la izquierda", side: "left" }, { label: "por la derecha", side: "right" }]
  const sides = specs.map(({ label, side }) => {
    const samples = sideSamples(node, target, side)
    return { label, samples, behaviour: classify(samples.map((s) => s.y)) }
  })
  return { sides, overall: combine(sides) }
}

const isZero = (b: Behaviour) => b.type === "finite" && b.value === 0
const isInf = (b: Behaviour) => b.type === "infinite"
const isOne = (b: Behaviour) => b.type === "finite" && Math.abs(b.value - 1) < 1e-9

// Reconoce la indeterminación mirando solo la operación más externa y el límite de cada parte.
export function indeterminateForm(node: Node, target: Target): string | null {
  if (node.type !== "bin") return null
  const left = limitBehaviour(node.left, target).overall
  const right = limitBehaviour(node.right, target).overall
  switch (node.op) {
    case "/":
      if (isZero(left) && isZero(right)) return "0/0"
      if (isInf(left) && isInf(right)) return "∞/∞"
      return null
    case "*":
      return (isZero(left) && isInf(right)) || (isInf(left) && isZero(right)) ? "0·∞" : null
    case "+":
    case "-": {
      if (!(isInf(left) && isInf(right))) return null
      const lSign = left.type === "infinite" ? left.sign : 0
      const rSign = (right.type === "infinite" ? right.sign : 0) * (node.op === "-" ? -1 : 1)
      return lSign === -rSign ? "∞−∞" : null
    }
    case "^":
      if (isOne(left) && isInf(right)) return "1^∞"
      if (isZero(left) && isZero(right)) return "0^0"
      if (isInf(left) && isZero(right)) return "∞^0"
      return null
  }
}

const MAX_STEPS = 4

export function computeLimit(node: Node, target: Target): LimitResult {
  const { sides, overall } = limitBehaviour(node, target)
  const form = indeterminateForm(node, target)
  const steps: LhopitalStep[] = []
  if (node.type === "bin" && node.op === "/" && (form === "0/0" || form === "∞/∞")) {
    let numerator = node.left
    let denominator = node.right
    for (let i = 0; i < MAX_STEPS; i++) {
      numerator = simplify(differentiate(numerator, "x"))
      denominator = simplify(differentiate(denominator, "x"))
      const quotient: Node = { type: "bin", op: "/", left: numerator, right: denominator }
      const behaviour = limitBehaviour(quotient, target).overall
      const next = indeterminateForm(quotient, target)
      steps.push({ numerator, denominator, behaviour, form: next })
      if (next !== "0/0" && next !== "∞/∞") break
    }
  }
  return { sides, overall, form, steps }
}

export function parseLimitFunction(text: string): Parsed<Node> {
  return parseExpression(text, ["x"], "Escribe una función de x, por ejemplo sin(x)/x.")
}

// Lee el punto: un número (3, 1/2, -2, pi, e), «inf», «+inf» o «-inf» (también ∞).
export function parseTarget(text: string): Parsed<Target> {
  const clean = text.trim().toLowerCase().replace(/−/g, "-").replace(/∞/g, "inf").replace(/infinito|infinity/g, "inf").replace(/\s+/g, "")
  if (clean === "") return { ok: false, error: "Escribe el punto, por ejemplo 0, 2 o +inf." }
  if (clean === "inf" || clean === "+inf") return { ok: true, value: { kind: "inf", sign: 1 } }
  if (clean === "-inf") return { ok: true, value: { kind: "inf", sign: -1 } }
  const parsed = parseExpression(clean, [], "Escribe el punto.")
  if (!parsed.ok) return { ok: false, error: `No entiendo el punto «${text.trim()}»: usa un número, pi, e, inf o -inf.` }
  const value = evaluate(parsed.value, { v: 0, d: 0 }).v
  if (!Number.isFinite(value)) return { ok: false, error: `El punto «${text.trim()}» no es un número.` }
  return { ok: true, value: { kind: "finite", value } }
}

export const nodeTex = (node: Node) => tex(node)
