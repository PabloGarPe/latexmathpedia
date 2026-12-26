// Descomposición en fracciones simples de P(x)/Q(x) con coeficientes racionales, cuando Q se factoriza en ℚ como
// factores lineales (raíces racionales, con multiplicidad) y, como mucho, un factor cuadrático irreducible. Los
// coeficientes salen de un sistema lineal exacto (fracciones sobre BigInt) y la primitiva se escribe en TeX.
import { fraction, fractionTex, isZero, ONE, ZERO, type Fraction } from "./fraction.ts"
import { solveSystem } from "./matrix.ts"
import { divmodP, mulP, parsePolynomial, polyTex, rationalRoots, rationals, trimP, type Parsed, type Poly } from "./poly-ring.ts"
import { simplifyRadical } from "./equations.ts"

const F = rationals
const B0 = BigInt(0)

export type LinearTerm = { root: Fraction; power: number; coefficient: Fraction }
export type QuadraticTerm = { factor: Poly<Fraction>; b: Fraction; c: Fraction }

export type PartialFractions = {
  // Parte polinómica (cociente de la división), vacía si grado P < grado Q.
  quotient: Poly<Fraction>
  remainder: Poly<Fraction>
  denominator: Poly<Fraction>
  linear: LinearTerm[]
  quadratic: QuadraticTerm | null
  // Coeficiente del factor constante de Q (el que queda fuera de los factores).
  unknowns: number
}

export const MAX_DENOMINATOR_DEGREE = 10

export function decompose(numerator: Poly<Fraction>, denominator: Poly<Fraction>): Parsed<PartialFractions> {
  const D = trimP(F, denominator)
  const N = trimP(F, numerator)
  if (D.length < 2) return { ok: false, error: "El denominador debe tener grado 1 o más." }
  if (D.length - 1 > MAX_DENOMINATOR_DEGREE) return { ok: false, error: `El grado máximo del denominador es ${MAX_DENOMINATOR_DEGREE}.` }
  const { quotient, remainder } = divmodP(F, N, D)
  const roots = rationalRoots(D)
  if (!roots.ok) return { ok: false, error: roots.error }
  const { roots: found, cofactor } = roots.value
  const cof = trimP(F, cofactor)
  const cofactorDegree = cof.length - 1
  if (cofactorDegree > 2) {
    return { ok: false, error: "El denominador tiene un factor irreducible de grado mayor que 2 (o varios cuadráticos): solo se admiten raíces racionales y, a lo sumo, un cuadrático irreducible." }
  }
  const n = D.length - 1
  // Columnas: para cada raíz y cada potencia 1..m, y luego (Bx + C) del cuadrático.
  type Column = { kind: "linear"; root: Fraction; power: number; poly: Poly<Fraction> } | { kind: "quad"; poly: Poly<Fraction>; shift: number }
  const list: Column[] = []
  for (const { root, multiplicity } of found) {
    for (let k = 1; k <= multiplicity; k++) {
      let divisor: Poly<Fraction> = [ONE]
      for (let i = 0; i < k; i++) divisor = mulP(F, divisor, [F.neg(root), ONE])
      const { quotient: multiplier, remainder: rest } = divmodP(F, D, divisor)
      if (rest.length) return { ok: false, error: "Error interno al dividir el denominador." }
      list.push({ kind: "linear", root, power: k, poly: multiplier })
    }
  }
  if (cofactorDegree === 2) {
    const { quotient: multiplier } = divmodP(F, D, cof)
    list.push({ kind: "quad", poly: multiplier, shift: 0 }, { kind: "quad", poly: mulP(F, multiplier, [ZERO, ONE]), shift: 1 })
  }
  if (list.length !== n) return { ok: false, error: "Error interno: el número de incógnitas no coincide con el grado del denominador." }
  const matrix: Fraction[][] = Array.from({ length: n }, (_, row) => [...list.map((column) => column.poly[row] ?? ZERO), remainder[row] ?? ZERO])
  const solution = solveSystem(matrix)
  if (solution.kind !== "SCD" || !solution.particular) return { ok: false, error: "El sistema de coeficientes no tiene solución única." }
  const values = solution.particular
  const linear: LinearTerm[] = []
  let quadratic: QuadraticTerm | null = null
  list.forEach((column, index) => {
    if (column.kind === "linear") linear.push({ root: column.root, power: column.power, coefficient: values[index] })
  })
  if (cofactorDegree === 2) {
    const c = values[list.findIndex((column) => column.kind === "quad" && column.shift === 0)]
    const b = values[list.findIndex((column) => column.kind === "quad" && column.shift === 1)]
    quadratic = { factor: cof, b, c }
  }
  return { ok: true, value: { quotient, remainder, denominator: D, linear, quadratic, unknowns: n } }
}

export function parseFraction2(numerator: string, denominator: string): Parsed<{ n: Poly<Fraction>; d: Poly<Fraction> }> {
  const n = parsePolynomial(F, numerator, "El numerador")
  if (!n.ok) return n
  const d = parsePolynomial(F, denominator, "El denominador")
  if (!d.ok) return d
  return { ok: true, value: { n: n.value, d: d.value } }
}

// ---------------------------------------------------------------------------------------------------------------
// Valores numéricos (para comprobar) y TeX

const num = (f: Fraction) => Number(f.n) / Number(f.d)
const evalPoly = (p: Poly<Fraction>, x: number) => p.reduceRight((acc, c) => acc * x + num(c), 0)

export function valueAt(d: PartialFractions, x: number): number {
  let total = d.quotient.length ? evalPoly(d.quotient, x) : 0
  for (const t of d.linear) total += num(t.coefficient) / (x - num(t.root)) ** t.power
  if (d.quadratic) total += (num(d.quadratic.b) * x + num(d.quadratic.c)) / evalPoly(d.quadratic.factor, x)
  return total
}

// Primitiva numérica (constante de integración 0), válida para x en un intervalo sin raíces del denominador.
export function antiderivativeAt(d: PartialFractions, x: number): number {
  let total = 0
  for (let i = 0; i < d.quotient.length; i++) total += (num(d.quotient[i]) * x ** (i + 1)) / (i + 1)
  for (const t of d.linear) {
    const u = x - num(t.root)
    total += t.power === 1 ? num(t.coefficient) * Math.log(Math.abs(u)) : -num(t.coefficient) / ((t.power - 1) * u ** (t.power - 1))
  }
  if (d.quadratic) {
    const [c0, b1, a2] = [num(d.quadratic.factor[0]), num(d.quadratic.factor[1]), num(d.quadratic.factor[2])]
    const B = num(d.quadratic.b)
    const C = num(d.quadratic.c)
    const q = a2 * x * x + b1 * x + c0
    const delta = 4 * a2 * c0 - b1 * b1
    const log = B / (2 * a2)
    const rest = C - (B * b1) / (2 * a2)
    const u = 2 * a2 * x + b1
    const integralOfInverse =
      delta > 0 ? (2 / Math.sqrt(delta)) * Math.atan(u / Math.sqrt(delta)) : (1 / Math.sqrt(-delta)) * Math.log(Math.abs((u - Math.sqrt(-delta)) / (u + Math.sqrt(-delta))))
    total += log * Math.log(Math.abs(q)) + rest * integralOfInverse
  }
  return total
}

function linearFactorTex(root: Fraction): string {
  if (isZero(root)) return "x"
  const negative = root.n < B0
  const magnitude = negative ? fraction(-root.n, root.d) : root
  return `(x${negative ? "+" : "-"}${fractionTex(magnitude)})`
}

const power = (base: string, k: number) => (k === 1 ? base : `${base}^{${k}}`)

type Piece = { negative: boolean; body: string }
function join(pieces: Piece[]): string {
  if (pieces.length === 0) return "0"
  return pieces.map((p, i) => (i === 0 ? `${p.negative ? "-" : ""}${p.body}` : `${p.negative ? "-" : "+"}${p.body}`)).join("")
}
const coefficientPiece = (c: Fraction, body: string): Piece => {
  const negative = c.n < B0
  const m = negative ? fraction(-c.n, c.d) : c
  const isOne = m.n === m.d
  return { negative, body: isOne ? body : m.d === BigInt(1) ? `${m.n}${body}` : `\\frac{${m.n}}{${m.d}}${body}` }
}

export function decompositionTex(d: PartialFractions): string {
  const pieces: Piece[] = []
  if (d.quotient.length) pieces.push({ negative: false, body: polyTex(F, d.quotient) })
  for (const t of d.linear) {
    if (isZero(t.coefficient)) continue
    const negative = t.coefficient.n < B0
    const m = negative ? fraction(-t.coefficient.n, t.coefficient.d) : t.coefficient
    pieces.push({ negative, body: `\\frac{${fractionTex(m)}}{${power(linearFactorTex(t.root), t.power)}}` })
  }
  if (d.quadratic && (!isZero(d.quadratic.b) || !isZero(d.quadratic.c))) {
    const top: Piece[] = []
    if (!isZero(d.quadratic.b)) top.push(coefficientPiece(d.quadratic.b, "x"))
    if (!isZero(d.quadratic.c)) top.push({ negative: d.quadratic.c.n < B0, body: fractionTex(d.quadratic.c.n < B0 ? fraction(-d.quadratic.c.n, d.quadratic.c.d) : d.quadratic.c) })
    const single = top.length === 1
    pieces.push({ negative: single && top[0].negative, body: `\\frac{${single ? top[0].body : join(top)}}{${polyTex(F, d.quadratic.factor)}}` })
  }
  return join(pieces)
}

// Primitiva en TeX. El arco tangente exacto necesita √(4ac − b²) simplificado.
export function integralTex(d: PartialFractions): string {
  const pieces: Piece[] = []
  if (d.quotient.length) {
    d.quotient.forEach((c, i) => {
      if (isZero(c)) return
      const k = BigInt(i + 1)
      const f = fraction(c.n, c.d * k)
      pieces.push(coefficientPiece(f, i === 0 ? "x" : `x^{${i + 1}}`))
    })
  }
  for (const t of d.linear) {
    if (isZero(t.coefficient)) continue
    if (t.power === 1) pieces.push(coefficientPiece(t.coefficient, `\\ln\\left|${polyTex(F, [F.neg(t.root), ONE])}\\right|`))
    else {
      const f = fraction(-t.coefficient.n, t.coefficient.d * BigInt(t.power - 1))
      pieces.push(coefficientPiece(f, `\\frac{1}{${power(linearFactorTex(t.root), t.power - 1).replace(/^\((.*)\)$/, "$1")}}`))
    }
  }
  if (d.quadratic) {
    const [c0, b1, a2] = d.quadratic.factor
    const twoA = fraction(a2.n * BigInt(2), a2.d)
    const logCoefficient = fraction(d.quadratic.b.n * twoA.d, d.quadratic.b.d * twoA.n)
    if (!isZero(logCoefficient)) pieces.push(coefficientPiece(logCoefficient, `\\ln\\left(${polyTex(F, d.quadratic.factor)}\\right)`))
    // K = C − B·b/(2a); ∫ dx/q = 2/√Δ' · arctan((2ax + b)/√Δ'), con Δ' = 4ac − b² > 0.
    const bTerm = fraction(d.quadratic.b.n * b1.n * twoA.d, d.quadratic.b.d * b1.d * twoA.n)
    const K = fraction(d.quadratic.c.n * bTerm.d - bTerm.n * d.quadratic.c.d, d.quadratic.c.d * bTerm.d)
    if (!isZero(K)) {
      // Δ' = 4ac − b² = p/s (racional). √|Δ'| = √(p·s)/s.
      const delta = fraction(BigInt(4) * a2.n * c0.n * b1.d * b1.d - b1.n * b1.n * a2.d * c0.d, a2.d * c0.d * b1.d * b1.d)
      const positive = delta.n > B0
      const magnitudeDelta = positive ? delta : fraction(-delta.n, delta.d)
      const radicand = magnitudeDelta.n * magnitudeDelta.d
      const root = simplifyRadical(radicand)
      const inner = root ? `${root.k === BigInt(1) ? "" : root.k}${root.m === BigInt(1) ? "" : `\\sqrt{${root.m}}`}` : `\\sqrt{${radicand}}`
      const sqrtTex = inner === "" ? "1" : inner
      const s = magnitudeDelta.d
      const sqrtDelta = s === BigInt(1) ? sqrtTex : `\\frac{${sqrtTex}}{${s}}`
      if (positive) {
        // 2K·s/√(ps): si el radical es un entero k, el coeficiente es racional y se reduce.
        const integerRoot = root && root.m === BigInt(1) ? root.k : null
        const scale = integerRoot ? fraction(K.n * BigInt(2) * s, K.d * integerRoot) : fraction(K.n * BigInt(2) * s, K.d)
        const magnitude = scale.n < B0 ? -scale.n : scale.n
        const coefficient = integerRoot ? (scale.d === BigInt(1) ? `${magnitude}` : `\\frac{${magnitude}}{${scale.d}}`) : `\\frac{${magnitude}}{${scale.d === BigInt(1) ? sqrtTex : `${scale.d}${sqrtTex === "1" ? "" : sqrtTex}`}}`
        const u = polyTex(F, [b1, twoA])
        const arg = integerRoot ? `\\frac{${s === BigInt(1) ? u : `${u}\\cdot ${s}`}}{${integerRoot}}` : `\\frac{${s === BigInt(1) ? u : `${u}\\cdot ${s}`}}{${sqrtTex}}`
        pieces.push({ negative: scale.n < B0, body: `${magnitude === BigInt(1) && integerRoot && scale.d === BigInt(1) ? "" : coefficient}\\arctan\\left(${arg}\\right)` })
      } else {
        const scale = fraction(K.n * s, K.d)
        const magnitude = scale.n < B0 ? -scale.n : scale.n
        const denominatorTex = scale.d === BigInt(1) ? sqrtTex : `${scale.d}${sqrtTex === "1" ? "" : sqrtTex}`
        const u = polyTex(F, [b1, twoA])
        pieces.push({ negative: scale.n < B0, body: `\\frac{${magnitude}}{${denominatorTex}}\\ln\\left|\\frac{${u}-${sqrtDelta}}{${u}+${sqrtDelta}}\\right|` })
      }
    }
  }
  return `${join(pieces)}+C`
}
