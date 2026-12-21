import { fraction, type Fraction } from "../algebra/fraction.ts"
import { integrate, type F } from "./quadrature.ts"
import { addPi, antiderivative, asRational, constantOf, derivative, divPi, evaluatePoly, integer, joinTex, monomialTex, mulPi, mulPoly, piToNumber, polynomialOf, subPi, type PiNumber, type PiPolynomial } from "./pi-number.ts"
import { boundValue, piecewise, pieceBreaks, type Piece } from "./piecewise.ts"

// Series de Fourier de una función a trozos, con periodo T = del primer extremo al último:
// f ~ a₀/2 + Σ a_k cos(kωx) + b_k sen(kωx), con ω = 2π/T (en los apuntes, T = 2π y ω = 1).

export const MAX_TERMS = 100

export type Fourier = {
  start: number
  period: number
  omega: number
  // f extendida con periodo T.
  f: F
  breaks: number[]
  a: number[]
  b: number[]
  // ∫ f² en un periodo; ∞ si f no está en L₂.
  norm2: number
}

export type FourierError = { error: string }

// Los coeficientes a₀…a_N y b₁…b_N, por Gauss compuesto con paneles bastantes para la frecuencia más alta. Los
// valores de f se calculan una vez y se reutilizan para todos los n.
const GAUSS = [
  [0.1834346424956498, 0.362683783378362],
  [0.525532409916329, 0.3137066458778873],
  [0.7966664774136267, 0.2223810344533745],
  [0.9602898564975363, 0.1012285362903763],
]

export function fourierSeries(pieces: Piece[], terms = MAX_TERMS): Fourier | FourierError {
  const breaks = pieceBreaks(pieces)
  const start = boundValue(pieces[0].from)
  const end = boundValue(pieces[pieces.length - 1].to)
  if (!Number.isFinite(start) || !Number.isFinite(end)) return { error: "El periodo tiene que ser finito: del primer extremo al último." }
  const period = end - start
  const base = piecewise(pieces)
  const wrap = (x: number) => x - period * Math.floor((x - start) / period)
  const f: F = (x) => base(wrap(x))
  const omega = (2 * Math.PI) / period

  const absolute = integrate((x) => Math.abs(base(x)), start, end, breaks, { maxLevel: 7 })
  if (absolute.status === "diverge") return { error: "∫|f| es infinita en un periodo: f no está en L₁ y no tiene coeficientes de Fourier." }
  if (absolute.status !== "finita") return { error: "f no está definida, o no se puede integrar, en todo el periodo." }

  const a = new Array<number>(terms + 1).fill(0)
  const b = new Array<number>(terms + 1).fill(0)
  for (let i = 1; i < breaks.length; i++) {
    const [low, high] = [breaks[i - 1], breaks[i]]
    const middle = (low + high) / 2
    if (base(middle) === 0 && !pieces.some((piece) => boundValue(piece.from) <= middle && middle < boundValue(piece.to))) continue
    // Cambio x = low + L·(3s² − 2s³): amontona nodos en los extremos y suaviza las singularidades integrables.
    const length = high - low
    const panels = Math.max(24, Math.ceil((terms * length) / period) * 3)
    for (let p = 0; p < panels; p++) {
      for (const [node, weight] of GAUSS) {
        for (const signed of [-node, node]) {
          const s = (p + (1 + signed) / 2) / panels
          const x = low + length * s * s * (3 - 2 * s)
          const value = base(x)
          if (!Number.isFinite(value)) continue
          const w = (weight / (2 * panels)) * length * 6 * s * (1 - s) * value
          // cos y sen de kθ por recurrencia: mucho más rápido que llamarlas para cada k.
          const [c, d] = [Math.cos(omega * x), Math.sin(omega * x)]
          let [ck, sk] = [1, 0]
          a[0] += w
          for (let k = 1; k <= terms; k++) {
            const next = ck * c - sk * d
            sk = sk * c + ck * d
            ck = next
            a[k] += w * ck
            b[k] += w * sk
          }
        }
      }
    }
  }
  const factor = 2 / period
  const clean = (value: number) => (Math.abs(value * factor) < 1e-13 * Math.max(1, absolute.value * factor) ? 0 : value * factor)
  const square = integrate((x) => base(x) ** 2, start, end, breaks, { maxLevel: 7 })
  return { start, period, omega, f, breaks, a: a.map(clean), b: b.map(clean), norm2: square.status === "finita" ? square.value : Infinity }
}

// S_N, o la media de Fejér σ_N = (S₀ + … + S_N)/(N + 1), que pesa el término k con 1 − k/(N + 1).
export function partialSum(series: Pick<Fourier, "a" | "b" | "omega">, n: number, x: number, fejer = false): number {
  let sum = series.a[0] / 2
  const [c, d] = [Math.cos(series.omega * x), Math.sin(series.omega * x)]
  let [ck, sk] = [1, 0]
  for (let k = 1; k <= n; k++) {
    const next = ck * c - sk * d
    sk = sk * c + ck * d
    ck = next
    sum += (fejer ? 1 - k / (n + 1) : 1) * (series.a[k] * ck + series.b[k] * sk)
  }
  return sum
}

// Parseval: ∫ f² = (T/2)·(a₀²/2 + Σ (a_k² + b_k²)). Devuelve lo que recogen los N primeros y lo que falta, que es
// ‖f − S_N‖² (teorema de óptima aproximación).
export function parseval(series: Fourier, n: number) {
  let sum = series.a[0] ** 2 / 2
  for (let k = 1; k <= n; k++) sum += series.a[k] ** 2 + series.b[k] ** 2
  const captured = (series.period / 2) * sum
  return { captured, rest: Math.max(series.norm2 - captured, 0) }
}

// D_n(t) = sen((n + ½)t) / (2 sen(t/2)) = ½ + Σ cos kt; en t = 2πk vale n + ½.
export function dirichletKernel(n: number, t: number): number {
  const bottom = 2 * Math.sin(t / 2)
  return Math.abs(bottom) < 1e-9 ? n + 0.5 : Math.sin((n + 0.5) * t) / bottom
}
// Media de D₀…D_n: ≥ 0 en todas partes, por eso las medias de Fejér no se pasan del salto.
export function fejerKernel(n: number, t: number): number {
  const bottom = 2 * Math.sin(t / 2)
  return Math.abs(bottom) < 1e-9 ? (n + 1) / 2 : (2 * Math.sin(((n + 1) * t) / 2) ** 2) / ((n + 1) * bottom * bottom)
}

// Límite lateral de f en x (`side` = ±1), o `null` si no parece haberlo.
export function sideLimit(f: F, x: number, side: 1 | -1, scale: number): number | null {
  const at = [1e-5, 1e-6, 1e-7, 1e-8].map((h) => f(x + side * h * scale))
  if (at.some((value) => !Number.isFinite(value))) return null
  const spread = Math.abs(at[3] - at[2])
  if (spread > 1e-4 * Math.max(1, Math.abs(at[3])) || Math.abs(at[1] - at[0]) > 1e-2 * Math.max(1, Math.abs(at[0]))) return null
  const limit = at[3] + (at[3] - at[2]) / 9
  const rounded = Number(limit.toPrecision(9))
  return Math.abs(rounded) < 1e-7 ? 0 : rounded
}

export type PointReport = { left: number | null; right: number | null; mean: number | null; value: number; jump: number | null }

export function atPoint(series: Fourier, x: number): PointReport {
  const left = sideLimit(series.f, x, -1, series.period)
  const right = sideLimit(series.f, x, 1, series.period)
  const both = left !== null && right !== null
  return { left, right, mean: both ? (left + right) / 2 : null, value: series.f(x), jump: both ? right - left : null }
}

export const GIBBS = 0.08948987223608

// El mayor salto de f y cuánto se pasa S_N junto a él, en proporción al salto (tiende a GIBBS).
export function gibbs(series: Fourier, n: number): { x: number; jump: number; overshoot: number; fejer: number } | null {
  let best: { x: number; jump: number; right: number } | null = null
  for (const x of series.breaks.slice(0, -1)) {
    const point = atPoint(series, x)
    if (point.jump !== null && Math.abs(point.jump) > 1e-6 && (!best || Math.abs(point.jump) > Math.abs(best.jump) + 1e-9)) best = { x, jump: point.jump, right: point.right! }
  }
  if (!best || n < 1) return null
  const over = (fejer: boolean) => {
    let most = -Infinity
    // El primer máximo está en x + T/(2(N + ½)), más o menos.
    for (let i = 1; i <= 200; i++) {
      const x = best.x + (series.period / (n + 0.5)) * (i / 200)
      most = Math.max(most, ((partialSum(series, n, x, fejer) - series.f(x)) * Math.sign(best.jump)) / Math.abs(best.jump))
    }
    return most
  }
  return { x: best.x, jump: best.jump, overshoot: over(false), fejer: over(true) }
}

// --- Coeficientes exactos ------------------------------------------------------------------------
// Integrando por partes un polinomio p a trozos,
//   ∫ p cos(kωx) = [p·sen/(kω) + p′·cos/(kω)² − p″·sen/(kω)³ − …]
// así que solo cuentan los SALTOS de f, f′, f″… en los puntos de corte. Si f es polinómica y los cortes son
// múltiplos racionales de T, sale una fórmula cerrada en n.

// coef·trig(nqπ)/n^power, con q en [0, 1] (0 → 1, 1 → (−1)ⁿ).
export type ExactTerm = { coefficient: PiNumber; trig: "cos" | "sin"; phase: Fraction; power: number }
export type ExactSeries = { a0: PiNumber; norm2: PiNumber; a: ExactTerm[]; b: ExactTerm[] }

const B2 = BigInt(2)

// q módulo 2, llevado a [0, 1] usando la paridad: devuelve también el signo que gana el seno.
function reducePhase(q: Fraction): { phase: Fraction; sineSign: 1 | -1 } {
  let n = q.n % (B2 * q.d)
  if (n < BigInt(0)) n += B2 * q.d
  if (n > q.d) return { phase: fraction(B2 * q.d - n, q.d), sineSign: -1 }
  return { phase: fraction(n, q.d), sineSign: 1 }
}

export function exactSeries(pieces: Piece[]): ExactSeries | null {
  const list: { from: PiNumber; to: PiNumber; p: PiPolynomial }[] = []
  for (const piece of pieces) {
    if ("infinite" in piece.from || "infinite" in piece.to) return null
    const from = constantOf(piece.from.node)
    const to = constantOf(piece.to.node)
    const p = polynomialOf(piece.node)
    if (!from || !to || !p) return null
    const previous = list[list.length - 1]
    // Un hueco entre tramos es un tramo donde f vale 0.
    if (previous && piToNumber(subPi(from, previous.to)) > 1e-12) list.push({ from: previous.to, to: from, p: [] })
    list.push({ from, to, p })
  }
  const period = subPi(list[list.length - 1].to, list[0].from)
  const perPeriod = (value: PiNumber) => divPi(value, period)
  const inverse = perPeriod(integer(2))
  // 1/ω = T/(2π).
  const inverseOmega = divPi(period, [{ power: 1, value: fraction(2) }])
  if (!inverse || !inverseOmega) return null

  const area = (p: PiPolynomial, from: PiNumber, to: PiNumber) => subPi(evaluatePoly(antiderivative(p), to), evaluatePoly(antiderivative(p), from))
  const total = list.reduce<PiNumber>((sum, { p, from, to }) => addPi(sum, area(p, from, to)), [])
  const norm2 = list.reduce<PiNumber>((sum, { p, from, to }) => addPi(sum, area(mulPoly(p, p), from, to)), [])

  const a: ExactTerm[] = []
  const b: ExactTerm[] = []
  const degree = Math.max(...list.map(({ p }) => p.length))
  for (let i = 0; i < list.length; i++) {
    const right = list[i]
    const left = list[(i + list.length - 1) % list.length]
    const ratio = perPeriod(mulPi(right.from, integer(2)))
    const q = ratio && asRational(ratio)
    if (!q) return null
    const { phase, sineSign } = reducePhase(q)
    let [after, before] = [right.p, left.p]
    let scale = inverse
    for (let order = 0; order < degree; order++) {
      scale = mulPi(scale, inverseOmega)
      const jump = subPi(evaluatePoly(after, right.from), evaluatePoly(before, left.to))
      const coefficient = mulPi(scale, jump)
      // −salto·{sen, cos, −sen, −cos} para a_n; −salto·{−cos, sen, cos, −sen} para b_n.
      const signs = { a: [-1, -1, 1, 1][order % 4], b: [1, -1, -1, 1][order % 4] }
      const push = (into: ExactTerm[], trig: "cos" | "sin", sign: number) => into.push({ coefficient: mulPi(coefficient, integer(sign * (trig === "sin" ? sineSign : 1))), trig, phase, power: order + 1 })
      push(a, order % 2 === 0 ? "sin" : "cos", signs.a)
      push(b, order % 2 === 0 ? "cos" : "sin", signs.b)
      after = derivative(after)
      before = derivative(before)
    }
  }
  return { a0: mulPi(inverse, total), norm2, a: collect(a), b: collect(b) }
}

const isZeroPhase = (phase: Fraction) => phase.n === BigInt(0)
const isOnePhase = (phase: Fraction) => phase.n === phase.d

function collect(terms: ExactTerm[]): ExactTerm[] {
  const groups = new Map<string, ExactTerm>()
  for (const term of terms) {
    // sen 0 = sen nπ = 0.
    if (term.trig === "sin" && (isZeroPhase(term.phase) || isOnePhase(term.phase))) continue
    const key = `${term.power}|${term.trig}|${term.phase.n}/${term.phase.d}`
    const group = groups.get(key)
    groups.set(key, group ? { ...group, coefficient: addPi(group.coefficient, term.coefficient) } : term)
  }
  return [...groups.values()].filter((term) => term.coefficient.length > 0).sort((x, y) => x.power - y.power)
}

export const evaluateExact = (terms: ExactTerm[], n: number) =>
  terms.reduce((sum, { coefficient, trig, phase, power }) => {
    const angle = (n * Math.PI * Number(phase.n)) / Number(phase.d)
    return sum + (piToNumber(coefficient) * (trig === "cos" ? Math.cos(angle) : Math.sin(angle))) / n ** power
  }, 0)

// La fórmula en LaTeX. Si solo hay 1 y (−1)ⁿ, separada en n par e impar, como en los apuntes.
export function exactTex(terms: ExactTerm[]): string {
  if (terms.length === 0) return "0"
  const over = (power: number) => (power === 1 ? "n" : `n^{${power}}`)
  if (terms.every((term) => isZeroPhase(term.phase) || isOnePhase(term.phase))) {
    const parity = (sign: number) => {
      const byPower = new Map<number, PiNumber>()
      for (const term of terms) {
        const signed = mulPi(term.coefficient, integer(isOnePhase(term.phase) ? sign : 1))
        byPower.set(term.power, addPi(byPower.get(term.power) ?? [], signed))
      }
      return joinTex([...byPower].flatMap(([power, value]) => value.map((part) => monomialTex(part.value, part.power, over(power)))))
    }
    const [odd, even] = [parity(-1), parity(1)]
    return odd === even ? odd : `\\begin{cases}${odd} & n\\text{ impar}\\\\[1ex] ${even} & n\\text{ par}\\end{cases}`
  }
  return joinTex(
    terms.flatMap(({ coefficient, trig, phase, power }) => {
      const angle = `\\tfrac{${phase.n === BigInt(1) ? "" : phase.n}n\\pi}{${phase.d}}`
      const factor = isZeroPhase(phase) ? "" : isOnePhase(phase) ? "(-1)^n" : `\\${trig}${angle}`
      return coefficient.map((part) => monomialTex(part.value, part.power, over(power), factor))
    }),
  )
}
