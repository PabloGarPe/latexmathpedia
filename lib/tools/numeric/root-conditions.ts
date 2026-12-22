// Comprobación numérica de las hipótesis de los teoremas de convergencia de los apuntes (Tema 3):
// Newton global (Teorema 3.9), regula falsi (Teoremas 3.2 y 3.8) y punto fijo (contracción en [a, b]),
// más el índice de eficiencia p^(1/m). Las derivadas son simbólicas; los signos y los máximos se
// miran en una malla, así que un «sí» es «no se ha visto fallar» y un «no» lleva un contraejemplo.
import { evaluate, parseExpression, type Node, type Parsed } from "./expression.ts"
import { differentiate, simplify } from "./symbolic.ts"

export type Check = { name: string; ok: boolean; detail: string }

export type FunctionPack = { f: Node; d1: Node; d2: Node }

const GRID = 400

export function parseFunction(text: string): Parsed<FunctionPack> {
  const parsed = parseExpression(text, ["x"], "Escribe una función de x, por ejemplo x^3 - 2.")
  if (!parsed.ok) return parsed
  const f = parsed.value
  const d1 = simplify(differentiate(f, "x"))
  const d2 = simplify(differentiate(d1, "x"))
  return { ok: true, value: { f, d1, d2 } }
}

const at = (node: Node, x: number) => evaluate(node, { v: x, d: 1 }).v

function sample(node: Node, a: number, b: number): { xs: number[]; ys: number[] } {
  const xs = Array.from({ length: GRID + 1 }, (_, i) => a + ((b - a) * i) / GRID)
  return { xs, ys: xs.map((x) => at(node, x)) }
}

// Signo de la función en [a, b]: «+», «−», «0» (nula en toda la malla) o «cambia» con el primer punto donde cambia.
export type SignInfo = { kind: "+" | "-" | "0" | "cambia" | "no definida"; at?: number }

export function signOn(node: Node, a: number, b: number): SignInfo {
  const { xs, ys } = sample(node, a, b)
  if (ys.some((y) => !Number.isFinite(y))) return { kind: "no definida", at: xs[ys.findIndex((y) => !Number.isFinite(y))] }
  const scale = Math.max(1e-12, ...ys.map(Math.abs)) * 1e-9
  let positive = false
  let negative = false
  let firstChange: number | undefined
  for (let i = 0; i < ys.length; i++) {
    if (ys[i] > scale) positive = true
    else if (ys[i] < -scale) negative = true
    if (positive && negative && firstChange === undefined) firstChange = xs[i]
  }
  if (positive && negative) return { kind: "cambia", at: firstChange }
  return { kind: positive ? "+" : negative ? "-" : "0" }
}

const fmt = (x: number) => String(Number(x.toPrecision(5))).replace(".", ",")
const signText = (s: SignInfo) => (s.kind === "cambia" ? `cambia de signo (cerca de x = ${fmt(s.at!)})` : s.kind === "no definida" ? `no está definida en x = ${fmt(s.at!)}` : s.kind === "0" ? "es 0" : s.kind === "+" ? "es positiva" : "es negativa")

export type Theorem = { title: string; checks: Check[]; conclusion: "cumple" | "no cumple"; text: string }

// Teorema 3.9: f ∈ C², f(a)f(b) < 0, f′ no se anula, f″ no cambia de signo. Entonces hay un único cero y Newton
// converge desde cualquier x₁ con f(x₁)f″(x₁) > 0.
export function newtonGlobal(pack: FunctionPack, a: number, b: number): Theorem {
  const fa = at(pack.f, a)
  const fb = at(pack.f, b)
  const d1 = signOn(pack.d1, a, b)
  const d2 = signOn(pack.d2, a, b)
  const checks: Check[] = [
    { name: "f(a)·f(b) < 0", ok: fa * fb < 0, detail: `f(a) = ${fmt(fa)}, f(b) = ${fmt(fb)}` },
    { name: "f′ no se anula en [a, b]", ok: d1.kind === "+" || d1.kind === "-", detail: `f′ ${signText(d1)}` },
    { name: "f″ no cambia de signo en [a, b]", ok: d2.kind !== "cambia" && d2.kind !== "no definida", detail: `f″ ${signText(d2)}` },
  ]
  const ok = checks.every((c) => c.ok)
  return {
    title: "Newton: convergencia global (teorema 3.9)",
    checks,
    conclusion: ok ? "cumple" : "no cumple",
    text: ok ? "Hay un único cero en [a, b] y Newton converge a él desde cualquier x₁ ∈ [a, b] con f(x₁)·f″(x₁) > 0." : "No se puede aplicar el teorema: alguna hipótesis falla. Eso no impide que Newton converja desde un punto cercano a la raíz (convergencia local).",
  }
}

// Punto de partida válido para Newton: los x₁ de la malla con f(x₁)·f″(x₁) > 0 (extremos incluidos).
export function newtonStartSet(pack: FunctionPack, a: number, b: number): { good: number; total: number; ends: { a: boolean; b: boolean } } {
  const f = sample(pack.f, a, b)
  const g = sample(pack.d2, a, b)
  const ok = f.ys.map((y, i) => y * g.ys[i] > 0)
  return { good: ok.filter(Boolean).length, total: ok.length, ends: { a: ok[0], b: ok[ok.length - 1] } }
}

// Teoremas 3.2 y 3.8 (condiciones de Fourier para regula falsi): f(a) < 0 < f(b) y f convexa
// (f″ ≥ 0, con ceros aislados). Si f(a) > 0 > f(b) o f cóncava se reduce a ese caso cambiando f por −f o x por −x.
export function regulaFalsi(pack: FunctionPack, a: number, b: number): Theorem {
  const fa = at(pack.f, a)
  const fb = at(pack.f, b)
  const d2 = signOn(pack.d2, a, b)
  const convex = d2.kind === "+" || d2.kind === "0"
  const concave = d2.kind === "-"
  const checks: Check[] = [
    { name: "f(a) < 0 < f(b) (o el caso simétrico)", ok: fa * fb < 0, detail: `f(a) = ${fmt(fa)}, f(b) = ${fmt(fb)}` },
    { name: "f convexa o cóncava en [a, b]", ok: convex || concave, detail: `f″ ${signText(d2)}` },
  ]
  const ok = checks.every((c) => c.ok)
  const fixedEnd = convex ? (fa < 0 ? "b" : "a") : fa < 0 ? "a" : "b"
  return {
    title: "Regula falsi: condiciones de Fourier (teoremas 3.2 y 3.8)",
    checks,
    conclusion: ok ? "cumple" : "no cumple",
    text: ok ? `Hay un único cero en [a, b] y regula falsi converge monótonamente a él, con convergencia lineal; el extremo ${fixedEnd} queda fijo en todas las iteraciones.` : "No se cumplen las condiciones de Fourier: la convergencia no está garantizada por este teorema.",
  }
}

export type FixedPointReport = { theorem: Theorem; lipschitz: number; fixedStart: number | null }

// Punto fijo: φ([a, b]) ⊆ [a, b] y L = max|φ′| < 1 garantizan un único punto fijo y la convergencia desde cualquier x₀.
export function fixedPointContraction(phi: FunctionPack, a: number, b: number, x0: number | null, tolerance: number): FixedPointReport {
  const values = sample(phi.f, a, b).ys
  const slopes = sample(phi.d1, a, b).ys
  const finite = values.every(Number.isFinite) && slopes.every(Number.isFinite)
  const low = Math.min(...values)
  const high = Math.max(...values)
  const lipschitz = Math.max(...slopes.map(Math.abs))
  const maps = finite && low >= a - 1e-12 && high <= b + 1e-12
  const contraction = finite && lipschitz < 1
  const checks: Check[] = [
    { name: "φ está definida y es derivable en [a, b]", ok: finite, detail: finite ? "Sí" : "Hay puntos donde no está definida" },
    { name: "φ([a, b]) ⊆ [a, b]", ok: maps, detail: finite ? `φ toma valores en [${fmt(low)}, ${fmt(high)}]` : "—" },
    { name: "L = máx |φ′| < 1 (contracción)", ok: contraction, detail: finite ? `L ≈ ${fmt(lipschitz)}` : "—" },
  ]
  const ok = checks.every((c) => c.ok)
  let extra = ""
  if (ok && x0 != null && x0 >= a && x0 <= b) {
    const step = Math.abs(at(phi.f, x0) - x0)
    const n = Math.ceil(Math.log((tolerance * (1 - lipschitz)) / Math.max(step, 1e-300)) / Math.log(Math.max(lipschitz, 1e-300)))
    extra = step === 0 ? " El punto x₀ ya es el punto fijo." : lipschitz > 0 && n > 0 ? ` Cota a priori |xₙ − x*| ≤ Lⁿ/(1−L)·|x₁ − x₀|: para error < ${fmt(tolerance)} bastan ${n} iteraciones desde x₀ = ${fmt(x0)}.` : ""
  }
  return {
    lipschitz,
    fixedStart: null,
    theorem: {
      title: "Punto fijo: convergencia global (contracción)",
      checks,
      conclusion: ok ? "cumple" : "no cumple",
      text: ok ? `Hay un único punto fijo en [a, b] y la iteración converge desde cualquier x₀ ∈ [a, b], con convergencia al menos lineal de razón L.${extra}` : "No se cumplen las hipótesis de contracción en este intervalo: prueba un intervalo más pequeño alrededor del punto fijo (convergencia local si |φ′(x*)| < 1).",
    },
  }
}

// Índice de eficiencia p^(1/m): p = orden de convergencia, m = evaluaciones de función (o derivada) por iteración.
export function efficiencyIndex(order: number, work: number): number {
  return Math.pow(order, 1 / work)
}

export type MethodEfficiency = { method: string; order: number; orderText: string; work: number; index: number }

export const METHOD_EFFICIENCY: MethodEfficiency[] = [
  { method: "Punto fijo / bisección / regula falsi", order: 1, orderText: "1", work: 1, index: 1 },
  { method: "Secante", order: (1 + Math.sqrt(5)) / 2, orderText: "(1+√5)/2", work: 1, index: efficiencyIndex((1 + Math.sqrt(5)) / 2, 1) },
  { method: "Newton (cero simple)", order: 2, orderText: "2", work: 2, index: efficiencyIndex(2, 2) },
  { method: "Steffensen", order: 2, orderText: "2", work: 2, index: efficiencyIndex(2, 2) },
]

// Número de iteraciones de cada uno con el mismo presupuesto de evaluaciones, para una convergencia de orden p
// el error se eleva a p cada iteración: con e₀ y k iteraciones, e_k ≈ e₀^(p^k) (constante asintótica 1).
export function errorAfterBudget(order: number, work: number, e0: number, budget: number): number {
  const iterations = Math.floor(budget / work)
  return Math.pow(e0, Math.pow(order, iterations))
}

export function bisectionIterationsNeeded(a: number, b: number, tolerance: number): number {
  return Math.max(0, Math.ceil(Math.log2((b - a) / tolerance)))
}

