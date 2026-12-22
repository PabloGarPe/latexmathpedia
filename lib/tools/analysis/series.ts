// Series numéricas (Análisis II, tema 2): sumas parciales, condición necesaria, criterios del cociente y de la raíz, comparación con
// la serie p, criterio de Leibniz y convergencia absoluta o condicional. Todo es numérico (términos hasta `N`): el veredicto
// dice «parece» y nunca sustituye a la demostración.
import { evaluate, parseExpression, type Parsed } from "../numeric/expression.ts"

export const N = 5000

export type Term = (n: number) => number

export function parseTerm(text: string): Parsed<Term> {
  const parsed = parseExpression(text.replace(/(?<![a-zA-Z])n(?![a-zA-Z])/g, "x"), ["x"], "Escribe el término general, por ejemplo 1/n^2 o (-1)^n/n.")
  if (!parsed.ok) return parsed
  const node = parsed.value
  return { ok: true, value: (n) => evaluate(node, { v: n, d: 0 }).v }
}

export type PartialSum = { n: number; term: number; sum: number }

export function partialSums(a: Term, marks: number[]): PartialSum[] {
  const wanted = new Set(marks)
  const out: PartialSum[] = []
  let sum = 0
  const top = Math.max(...marks)
  for (let n = 1; n <= top; n++) {
    const t = a(n)
    sum += t
    if (wanted.has(n)) out.push({ n, term: t, sum })
  }
  return out
}

export type Criterion = { name: string; value: number | null; verdict: "converge" | "diverge" | "no concluye"; detail: string }

const stable = (values: number[], tolerance = 1e-3) => {
  const last = values[values.length - 1]
  const prev = values[values.length - 2]
  return Number.isFinite(last) && Number.isFinite(prev) && Math.abs(last - prev) <= tolerance * Math.max(1, Math.abs(last)) ? last : null
}

const at = (a: Term, ns: number[]) => ns.map(a)

// Límite estimado de |aₙ₊₁/aₙ|.
export function ratioLimit(a: Term): number | null {
  const big = stable([100, 1000, 10000].map((n) => Math.abs(a(n + 1) / a(n))))
  // Con términos que desbordan (2ⁿ, n!) se mira antes, donde todavía son finitos.
  return big ?? stable([100, 200, 400].map((n) => Math.abs(a(n + 1) / a(n))), 1e-2)
}

// Límite estimado de |aₙ|^(1/n).
export function rootLimit(a: Term): number | null {
  return stable([100, 1000, 10000].map((n) => Math.abs(a(n)) ** (1 / n))) ?? stable([100, 200, 400].map((n) => Math.abs(a(n)) ** (1 / n)), 1e-2)
}

// Exponente p con |aₙ| ≈ C·n^(−p), por la pendiente log-log entre n = 10³ y n = 10⁵.
export function powerExponent(a: Term): number | null {
  const [n1, n2, n3] = [1e3, 1e4, 1e5]
  const [v1, v2, v3] = [n1, n2, n3].map((n) => Math.abs(a(n)))
  if (![v1, v2, v3].every((v) => v > 0 && Number.isFinite(v))) return null
  const p1 = -Math.log(v2 / v1) / Math.log(n2 / n1)
  const p2 = -Math.log(v3 / v2) / Math.log(n3 / n2)
  return Math.abs(p1 - p2) < 0.05 ? p2 : null
}

export type SeriesReport = {
  limitTerm: number | null
  alternating: boolean
  criteria: Criterion[]
  overall: "absolutamente convergente" | "condicionalmente convergente" | "divergente" | "sin decidir"
  explanation: string
  estimatedSum: number | null
}

const tail = (a: Term, from: number) => Array.from({ length: 40 }, (_, k) => a(from + k))

export function analyzeSeries(a: Term): SeriesReport {
  const limitTerm = stable([1e3, 1e4, 1e5, 1e6].map(a))
  const alternating = tail(a, 1000).every((v, i, arr) => i === 0 || (v !== 0 && arr[i - 1] !== 0 && Math.sign(v) !== Math.sign(arr[i - 1])))
  const criteria: Criterion[] = []
  const termZero = limitTerm !== null && Math.abs(limitTerm) < 1e-4
  criteria.push({ name: "Condición necesaria (aₙ → 0)", value: limitTerm, verdict: termZero ? "no concluye" : "diverge", detail: termZero ? "aₙ tiende a 0: es necesario pero no suficiente." : "aₙ no tiende a 0: la serie diverge." })

  const ratio = ratioLimit(a)
  if (ratio !== null) criteria.push({ name: "Criterio del cociente", value: ratio, verdict: ratio < 1 - 2e-3 ? "converge" : ratio > 1 + 2e-3 ? "diverge" : "no concluye", detail: ratio < 1 - 2e-3 ? "L < 1: converge absolutamente." : ratio > 1 + 2e-3 ? "L > 1: diverge." : "L ≈ 1: no concluye." })
  const root = rootLimit(a)
  if (root !== null) criteria.push({ name: "Criterio de la raíz", value: root, verdict: root < 0.99 ? "converge" : root > 1.01 ? "diverge" : "no concluye", detail: root < 0.99 ? "L < 1: converge absolutamente." : root > 1.01 ? "L > 1: diverge." : "L ≈ 1: no concluye." })

  const p = powerExponent(a)
  if (p !== null) criteria.push({ name: "Comparación con la serie p (|aₙ| ≈ C·n⁻ᵖ)", value: p, verdict: p > 1 + 1e-3 ? "converge" : "no concluye", detail: p > 1.001 ? "p > 1: la serie de |aₙ| converge." : p < 0.999 || Math.abs(p - 1) < 1e-3 ? "p ≤ 1: la serie de |aₙ| diverge (si los términos tienen signo constante, la serie diverge)." : "p ≈ 1: caso límite." })

  if (alternating) {
    const decreasing = tail(a, 1000).every((v, i, arr) => i === 0 || Math.abs(v) <= Math.abs(arr[i - 1]) + 1e-15)
    criteria.push({ name: "Criterio de Leibniz (serie alternada)", value: null, verdict: termZero && decreasing ? "converge" : "no concluye", detail: termZero && decreasing ? "|aₙ| decrece hacia 0: la serie converge (quizá solo condicionalmente)." : "No se cumplen las hipótesis (|aₙ| decreciente y → 0)." })
  }

  const absSeries = ratio !== null && ratio < 1 - 2e-3 ? true : root !== null && root < 0.99 ? true : p !== null && p > 1.001 ? true : ratio !== null && ratio > 1 + 2e-3 ? false : p !== null && p < 0.999 ? false : p !== null && Math.abs(p - 1) <= 1e-3 ? false : null
  const diverges = !termZero
  let overall: SeriesReport["overall"] = "sin decidir"
  let explanation = "Los criterios numéricos no permiten decidir."
  if (diverges) (overall = "divergente", (explanation = "aₙ no tiende a 0, así que la serie no puede converger."))
  else if (absSeries === true) (overall = "absolutamente convergente", (explanation = "La serie de valores absolutos converge, y la absoluta implica la simple."))
  else if (ratio !== null && ratio > 1 + 2e-3) (overall = "divergente", (explanation = "Por el criterio del cociente, |aₙ| crece."))
  else if (absSeries === false && !alternating) (overall = "divergente", (explanation = "Los términos se comportan como n⁻ᵖ con p ≤ 1."))
  else if (absSeries === false && alternating && criteria.some((c) => c.name.startsWith("Criterio de Leibniz") && c.verdict === "converge")) (overall = "condicionalmente convergente", (explanation = "Converge por Leibniz, pero la serie de valores absolutos diverge."))
  const sums = partialSums(a, [N - 2, N - 1, N])
  const estimatedSum = overall === "divergente" || overall === "sin decidir" ? null : aitken(sums.map((s) => s.sum))
  return { limitTerm, alternating, criteria, overall, explanation, estimatedSum }
}

// Aceleración de Aitken sobre tres sumas parciales consecutivas.
function aitken([s0, s1, s2]: number[]): number {
  const d = s2 - 2 * s1 + s0
  return Math.abs(d) < 1e-300 ? s2 : s2 - (s2 - s1) ** 2 / d
}
