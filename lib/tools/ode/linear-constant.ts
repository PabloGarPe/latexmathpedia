// EDO lineal de orden n con coeficientes constantes (Tema 15): base de soluciones de la homogénea a partir
// de las raíces de la ecuación característica (multiplicidades exactas, también complejas múltiples) y
// solución particular por coeficientes indeterminados cuando el término independiente es
// P(t)·e^{at}·cos(bt) o P(t)·e^{at}·sen(bt), distinguiendo el caso resonante.

import { add, fraction, fractionTex, isOne, isZero, mul, neg, ONE, parseFraction, sign, sub, ZERO, type Fraction } from "../algebra/fraction.ts"
import { polynomialTex } from "../algebra/eigen.ts"
import { solveSystem, type Matrix } from "../algebra/matrix.ts"
import { divmod, trim, type Polynomial } from "../algebra/polynomial.ts"
import { exponentialTex, powerTex } from "./matrix-exponential.ts"
import { quadraticRoot, rootGroups, rootTex, type RootGroup } from "./spectrum.ts"

type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const MAX_ORDER = 8
export const MAX_DEGREE = 6

const normalize = (text: string) => text.replace(/[′’´]/g, "'").replace(/−/g, "-").replace(/\s+/g, "")

// Separa «a-b+c» en términos con signo (sin cortar dentro de paréntesis o llaves).
function signedTerms(text: string): string[] {
  const terms: string[] = []
  let depth = 0
  let current = ""
  for (const char of text) {
    if (char === "(" || char === "{") depth++
    if (char === ")" || char === "}") depth--
    if ((char === "+" || char === "-") && depth === 0 && current !== "" && !/[eE*/^]$/.test(current)) {
      terms.push(current)
      current = ""
    }
    current += char
  }
  if (current) terms.push(current)
  return terms
}

function coefficientOf(text: string): Fraction | null {
  const sign = text.startsWith("-") ? -1 : 1
  const body = text.replace(/^[+-]/, "").replace(/\*$/, "")
  if (body === "") return fraction(sign)
  const value = parseFraction(body)
  return value ? mul(value, fraction(sign)) : null
}

// «y'' - 3y' + 2y», «y^(4) + y», «2y'''-y»: coeficientes a₀…aₙ (de menor a mayor orden).
export function parseLinearOperator(text: string): Parsed<Polynomial> {
  const clean = normalize(text).replace(/=0$/, "")
  if (clean === "") return { ok: false, error: "Escribe el lado izquierdo de la ecuación, por ejemplo y'' - 3y' + 2y." }
  const coefficients: Fraction[] = []
  for (const term of signedTerms(clean)) {
    const match = /^([+-]?[\d.,/]*\*?)y(?:('+)|\^?\{?\((\d+)\)\}?)?$/.exec(term)
    if (!match) return { ok: false, error: `No entiendo «${term}». Escribe términos como 3y'', -y' o y^(4).` }
    const order = match[2] ? match[2].length : match[3] ? Number(match[3]) : 0
    if (order > MAX_ORDER) return { ok: false, error: `Como mucho orden ${MAX_ORDER}.` }
    const c = coefficientOf(match[1])
    if (!c) return { ok: false, error: `El coeficiente de «${term}» no es un número.` }
    while (coefficients.length <= order) coefficients.push(ZERO)
    coefficients[order] = add(coefficients[order], c)
  }
  const result = trim(coefficients)
  if (result.length < 2) return { ok: false, error: "La ecuación tiene que tener al menos una derivada de y." }
  return { ok: true, value: result }
}

// «2t^2 - t + 1/2» → coeficientes de menor a mayor grado.
export function parsePolynomial(text: string, variable = "t"): Parsed<Polynomial> {
  const clean = normalize(text)
  if (clean === "" || clean === "0") return { ok: true, value: [] }
  const coefficients: Fraction[] = []
  const pattern = new RegExp(`^([+-]?[\\d.,/]*\\*?)(${variable}(?:\\^\\{?(\\d+)\\}?)?)?$`)
  for (const term of signedTerms(clean)) {
    const match = pattern.exec(term)
    if (!match || (!match[2] && !/\d/.test(match[1]))) return { ok: false, error: `No entiendo «${term}». Escribe un polinomio en ${variable}, como 2${variable}^2 - ${variable} + 1.` }
    const degree = match[2] ? (match[3] ? Number(match[3]) : 1) : 0
    if (degree > MAX_DEGREE) return { ok: false, error: `Como mucho grado ${MAX_DEGREE}.` }
    const c = coefficientOf(match[1])
    if (!c) return { ok: false, error: `El coeficiente de «${term}» no es un número.` }
    while (coefficients.length <= degree) coefficients.push(ZERO)
    coefficients[degree] = add(coefficients[degree], c)
  }
  return { ok: true, value: trim(coefficients) }
}

// «y''-3y'+2y»
export function operatorTex(p: Polynomial): string {
  const terms: string[] = []
  for (let k = p.length - 1; k >= 0; k--) {
    const c = p[k]
    if (isZero(c)) continue
    const negative = sign(c) < 0
    const magnitude = negative ? neg(c) : c
    const derivative = k === 0 ? "y" : k <= 3 ? `y${"'".repeat(k)}` : `y^{(${k})}`
    terms.push(`${negative ? "-" : terms.length ? "+" : ""}${isOne(magnitude) ? "" : fractionTex(magnitude)}${derivative}`)
  }
  return terms.join("")
}

// --- Homogénea -----------------------------------------------------------------------------------

// Una función de la base: tᵏ·e^{λt} o tᵏ·e^{αt}·cos/sen(βt). `tex` ya armado.
export type Solution = { tex: string }

const decimal = (value: number) => String(Number(value.toPrecision(6))).replace(".", "{,}")

function functionTex(k: number, rate: string, trig: string): string {
  const body = `${powerTex(k)}${rate}${trig}`
  return body || "1"
}

// Frecuencia β = √|δ| en LaTeX: «2t», «\sqrt{3}\,t».
function frequencyTex(delta: Fraction): string {
  const { coefficient, radicand } = quadraticRoot(delta)
  if (radicand === BigInt(1)) return `${isOne(coefficient) ? "" : fractionTex(coefficient)}t`
  return `${rootTex(coefficient, radicand)}\\,t`
}

export function solutionsOf(group: RootGroup): string[] {
  const result: string[] = []
  for (let k = 0; k < group.multiplicity; k++) {
    if (group.kind === "rational") result.push(functionTex(k, exponentialTex(group.value), ""))
    else if (group.kind === "quadratic") {
      if (sign(group.delta) > 0) {
        const { coefficient, radicand } = quadraticRoot(group.delta)
        const shift = isZero(group.re) ? "" : fractionTex(group.re)
        for (const op of ["+", "-"]) {
          const root = rootTex(coefficient, radicand)
          result.push(functionTex(k, shift ? `e^{(${shift}${op}${root})t}` : `e^{${op === "-" ? "-" : ""}${root}\\,t}`, ""))
        }
      } else {
        const exp = exponentialTex(group.re)
        const frequency = frequencyTex(group.delta)
        result.push(functionTex(k, exp, `\\cos(${frequency})`), functionTex(k, exp, `\\sin(${frequency})`))
      }
    } else {
      for (const root of group.roots) {
        if (root.im < 0) continue
        const exp = Math.abs(root.re) < 1e-12 ? "" : `e^{${decimal(root.re)}t}`
        if (root.im === 0) result.push(functionTex(k, exp, ""))
        else result.push(functionTex(k, exp, `\\cos(${decimal(root.im)}t)`), functionTex(k, exp, `\\sin(${decimal(root.im)}t)`))
      }
    }
  }
  return result
}

// --- Coeficientes indeterminados -----------------------------------------------------------------

// Racionales gaussianos (re + im·i), para evaluar el polinomio característico en μ = a + bi.
type Gaussian = { re: Fraction; im: Fraction }
const gAdd = (x: Gaussian, y: Gaussian): Gaussian => ({ re: add(x.re, y.re), im: add(x.im, y.im) })
const gMul = (x: Gaussian, y: Gaussian): Gaussian => ({ re: sub(mul(x.re, y.re), mul(x.im, y.im)), im: add(mul(x.re, y.im), mul(x.im, y.re)) })
const gScale = (x: Gaussian, f: Fraction): Gaussian => ({ re: mul(x.re, f), im: mul(x.im, f) })

const binomial = (n: number, k: number) => {
  let result = 1
  for (let i = 1; i <= k; i++) result = (result * (n - k + i)) / i
  return result
}

// cⱼ = p⁽ʲ⁾(μ)/j!: coeficientes de p(D + μ), porque p(D)[u·e^{μt}] = e^{μt}·p(D + μ)u.
function shiftedCoefficients(p: Polynomial, mu: Gaussian): Gaussian[] {
  return p.map((_, j) => {
    let total: Gaussian = { re: ZERO, im: ZERO }
    for (let k = j; k < p.length; k++) {
      let power: Gaussian = { re: ONE, im: ZERO }
      for (let i = 0; i < k - j; i++) power = gMul(power, mu)
      total = gAdd(total, gScale(power, mul(p[k], fraction(binomial(k, j)))))
    }
    return total
  })
}

// Cuántas veces divide (λ − a) o (λ − a)² + b² al polinomio característico: la multiplicidad de μ.
export function resonance(p: Polynomial, a: Fraction, b: Fraction): number {
  const factor: Polynomial = isZero(b) ? [neg(a), ONE] : [add(mul(a, a), mul(b, b)), mul(fraction(-2), a), ONE]
  let rest = trim(p)
  let count = 0
  for (;;) {
    const { quotient, remainder } = divmod(rest, factor)
    if (remainder.length > 0 || rest.length < factor.length) return count
    rest = quotient
    count++
  }
}

export type Forcing = { polynomial: Polynomial; a: Fraction; b: Fraction; trig: "cos" | "sin" }

export type Particular = {
  // Multiplicidad de μ = a + bi como raíz de la ecuación característica (0: no resonante).
  s: number
  unknowns: string[]
  // Ecuaciones al igualar coeficientes: matriz ampliada sobre las incógnitas.
  system: Matrix
  // Etiqueta de cada ecuación («t^1 · cos»).
  rows: string[]
  values: Fraction[]
  // y_p = e^{at}[Q(t)cos(bt) + R(t)sen(bt)] con Q y R ya multiplicados por tˢ.
  cosPart: Polynomial
  sinPart: Polynomial
}

export function particularSolution(p: Polynomial, forcing: Forcing): Particular | null {
  const { polynomial, a, b, trig } = forcing
  const d = polynomial.length - 1
  if (d < 0) return null
  const s = resonance(p, a, b)
  const oscillating = !isZero(b)
  const c = shiftedCoefficients(p, { re: a, im: b })
  const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1))

  // Columnas: A₀…A_d (con cos o sin nada) y B₀…B_d (con sen). Filas: coeficiente de tᵐ·cos y de tᵐ·sen.
  const unknowns = [...Array.from({ length: d + 1 }, (_, i) => `A_{${i}}`), ...(oscillating ? Array.from({ length: d + 1 }, (_, i) => `B_{${i}}`) : [])]
  const rowsCount = oscillating ? 2 * (d + 1) : d + 1
  const system: Matrix = Array.from({ length: rowsCount }, () => Array.from({ length: unknowns.length + 1 }, () => ZERO))
  for (let i = 0; i <= d; i++) {
    const q = s + i
    // p(D)[tᵠe^{μt}] = e^{μt}·Σ_m K_m tᵐ, con K_m = c_{q−m}·q!/m!
    for (let m = Math.max(0, q - (c.length - 1)); m <= Math.min(q, d); m++) {
      const k = gScale(c[q - m], fraction(factorial(q), factorial(m)))
      // Re(K·e^{ibt}) = Re K·cos − Im K·sen ; Im(K·e^{ibt}) = Im K·cos + Re K·sen
      system[m][i] = add(system[m][i], k.re)
      if (oscillating) {
        system[d + 1 + m][i] = add(system[d + 1 + m][i], neg(k.im))
        system[m][d + 1 + i] = add(system[m][d + 1 + i], k.im)
        system[d + 1 + m][d + 1 + i] = add(system[d + 1 + m][d + 1 + i], k.re)
      }
    }
  }
  const last = unknowns.length
  polynomial.forEach((value, m) => {
    if (!oscillating || trig === "cos") system[m][last] = value
    else system[d + 1 + m][last] = value
  })
  const solved = solveSystem(system)
  if (solved.kind !== "SCD" || !solved.particular) return null
  const values = solved.particular
  const shift = (coefficients: Fraction[]): Polynomial => trim([...Array.from({ length: s }, () => ZERO), ...coefficients])
  const rows = Array.from({ length: rowsCount }, (_, r) => {
    const m = r % (d + 1)
    const power = m === 0 ? "1" : m === 1 ? "t" : `t^{${m}}`
    return oscillating ? `${power}\\,e^{at}${r <= d ? "\\cos" : "\\sin"}(bt)` : `${power}\\,e^{at}`
  })
  return {
    s,
    unknowns,
    system,
    rows,
    values,
    cosPart: shift(values.slice(0, d + 1)),
    sinPart: oscillating ? shift(values.slice(d + 1)) : [],
  }
}

// --- LaTeX ---------------------------------------------------------------------------------------

const frequencyOf = (b: Fraction) => `${isOne(b) ? "" : fractionTex(b)}t`

// Un polinomio como factor: sin paréntesis si es un solo término.
function factorTex(p: Polynomial): string {
  const tex = polynomialTex(p, "t")
  return p.filter((c) => !isZero(c)).length > 1 ? `\\left(${tex}\\right)` : tex
}

// f(t) = P(t)e^{at}cos(bt)
export function forcingTex({ polynomial, a, b, trig }: Forcing): string {
  if (polynomial.length === 0) return "0"
  const exp = exponentialTex(a)
  const trigTex = isZero(b) ? "" : `\\${trig}(${frequencyOf(b)})`
  const poly = factorTex(polynomial)
  if (!exp && !trigTex) return polynomialTex(polynomial, "t")
  return `${poly === "1" ? "" : poly}${exp}${trigTex}`
}

// La forma que se propone: tˢe^{at}[(A₀ + A₁t + …)cos(bt) + (B₀ + …)sen(bt)]
export function ansatzTex(d: number, s: number, a: Fraction, b: Fraction): string {
  const generic = (letter: string) => {
    const terms = Array.from({ length: d + 1 }, (_, i) => `${letter}_{${i}}${powerTex(i)}`).join("+")
    return d > 0 ? `\\left(${terms}\\right)` : terms
  }
  const prefix = `${powerTex(s)}${exponentialTex(a)}`
  if (isZero(b)) return `${powerTex(s)}${generic("A")}${exponentialTex(a)}`
  const body = `${generic("A")}\\cos(${frequencyOf(b)})+${generic("B")}\\sin(${frequencyOf(b)})`
  return prefix ? `${prefix}\\left[${body}\\right]` : body
}

export function particularTex(particular: Particular, a: Fraction, b: Fraction): string {
  const exp = exponentialTex(a)
  type Part = { negative: boolean; number: string; power: string; poly: string | null; trig: string }
  const parts: Part[] = []
  const push = (poly: Polynomial, trig: string) => {
    if (poly.length === 0) return
    if (poly.filter((c) => !isZero(c)).length === 1) {
      const k = poly.length - 1
      const c = poly[k]
      const negative = sign(c) < 0
      const magnitude = negative ? neg(c) : c
      parts.push({ negative, number: isOne(magnitude) ? "" : fractionTex(magnitude), power: powerTex(k), poly: null, trig })
    } else parts.push({ negative: false, number: "", power: "", poly: `\\left(${polynomialTex(poly, "t")}\\right)`, trig })
  }
  push(particular.cosPart, isZero(b) ? "" : `\\cos(${frequencyOf(b)})`)
  push(particular.sinPart, `\\sin(${frequencyOf(b)})`)
  if (parts.length === 0) return "0"
  // Número, potencia, exponencial y trigonométrica, en ese orden; un «1» suelto solo si no queda nada.
  const partTex = (part: Part, e: string) => (part.poly != null ? `${e}${part.poly}${part.trig}` : `${part.number}${part.power}${e}${part.trig}` || "1")
  const join = (e: string) => parts.map((part, i) => `${part.negative ? "-" : i ? "+" : ""}${partTex(part, e)}`).join("")
  if (!exp) return join("")
  if (parts.length === 1) return join(exp)
  return `${exp}\\left[${join("")}\\right]`
}

export function systemTex(particular: Particular): string {
  const last = particular.unknowns.length
  const equations = particular.system.map((row) => {
    const terms: string[] = []
    particular.unknowns.forEach((name, j) => {
      const c = row[j]
      if (isZero(c)) return
      const negative = sign(c) < 0
      const magnitude = negative ? neg(c) : c
      terms.push(`${negative ? "-" : terms.length ? "+" : ""}${isOne(magnitude) ? "" : fractionTex(magnitude)}${name}`)
    })
    return `${terms.join("") || "0"}&=${fractionTex(row[last])}`
  })
  return `\\begin{aligned}${equations.join("\\\\")}\\end{aligned}`
}

export function analyzeLinearOde(p: Polynomial) {
  const groups = rootGroups(p)
  return { groups, solutions: groups.map((group) => ({ group, functions: solutionsOf(group) })) }
}

export const characteristicTex = (p: Polynomial) => polynomialTex(p, "\\lambda")

