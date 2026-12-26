// Ecuaciones polinómicas con coeficientes racionales: raíces racionales exactas (con su multiplicidad), fórmula
// cuadrática exacta con radicales simplificados y raíces complejas numéricas para lo que queda. Puro y sin framework.
import { fraction, toNumber, type Fraction } from "./fraction.ts"
import { numericRoots, squareFree, type Complex } from "./polynomial.ts"
import { rationalRoots, trimP, rationals, type Parsed, type Poly, type RationalRoot } from "./poly-ring.ts"

const B0 = BigInt(0)
const B1 = BigInt(1)
const abs = (a: bigint) => (a < B0 ? -a : a)
const gcd = (a: bigint, b: bigint): bigint => (b === B0 ? abs(a) : gcd(b, a % b))
// Por encima de este discriminante no se simplifica el radical (la factorización se hace por divisiones).
const MAX_RADICAND = BigInt("100000000000000")

// √n = k√m con m libre de cuadrados.
export function simplifyRadical(n: bigint): { k: bigint; m: bigint } | null {
  if (n < B0 || n > MAX_RADICAND) return null
  let rest = Number(n)
  let k = 1
  for (let p = 2; p * p <= rest; p++) {
    while (rest % (p * p) === 0) (rest /= p * p, (k *= p))
  }
  return { k: BigInt(k), m: BigInt(rest) }
}

// Las dos raíces de una ecuación de segundo grado: (numer ± k·√m·[i]) / den, con den > 0 y fracción reducida.
export type QuadraticExact = { numer: bigint; k: bigint; m: bigint; den: bigint; imaginary: boolean }

export type Quadratic = {
  // Coeficientes enteros equivalentes (A > 0).
  A: bigint
  B: bigint
  C: bigint
  discriminant: bigint
  kind: "dos reales distintas" | "una doble" | "dos complejas conjugadas"
  exact: QuadraticExact | null
}

export function solveQuadratic(f: Poly<Fraction>): Parsed<Quadratic> {
  const p = trimP(rationals, f)
  if (p.length !== 3) return { ok: false, error: "Hace falta un polinomio de grado 2." }
  let lcm = B1
  for (const c of p) lcm = (lcm / gcd(lcm, c.d)) * c.d
  const [C0, B0_, A0] = p.map((c) => (c.n * lcm) / c.d)
  const sign = A0 < B0 ? -B1 : B1
  const A = sign * A0
  const B = sign * B0_
  const C = sign * C0
  const discriminant = B * B - BigInt(4) * A * C
  const kind = discriminant > B0 ? "dos reales distintas" : discriminant === B0 ? "una doble" : "dos complejas conjugadas"
  const radical = simplifyRadical(abs(discriminant))
  if (!radical) return { ok: true, value: { A, B, C, discriminant, kind, exact: null } }
  const { k, m } = radical
  const den = BigInt(2) * A
  const numer = -B
  const g = k === B0 ? gcd(numer, den) : gcd(gcd(numer, k), den)
  const divisor = g === B0 ? B1 : g
  return {
    ok: true,
    value: { A, B, C, discriminant, kind, exact: { numer: numer / divisor, k: k / divisor, m, den: den / divisor, imaginary: discriminant < B0 } },
  }
}

// Evaluación numérica de las dos raíces de la forma exacta.
export function quadraticRoots(exact: QuadraticExact): [Complex, Complex] {
  const den = Number(exact.den)
  const re = Number(exact.numer) / den
  const spread = (Number(exact.k) * Math.sqrt(Number(exact.m))) / den
  return exact.imaginary ? [{ re, im: spread }, { re, im: -spread }] : [{ re: re + spread, im: 0 }, { re: re - spread, im: 0 }]
}

// TeX de las raíces exactas: «\frac{-3 \pm 2\sqrt{5}}{4}», «-1 \pm 2i», o las dos raíces racionales si el radical sale.
export function quadraticTex(exact: QuadraticExact): string {
  const { numer, k, m, den, imaginary } = exact
  if (k === B0) return fractionLine(numer, den)
  if (!imaginary && m === B1) return `${fractionLine(numer + k, den)}\\ \\text{y}\\ ${fractionLine(numer - k, den)}`
  const coefficient = k === B1 ? "" : String(k)
  const spread = m === B1 ? `${coefficient}${imaginary ? "i" : ""}` : `${coefficient}\\sqrt{${m}}${imaginary ? "\\,i" : ""}`
  const top = numer === B0 ? `\\pm ${spread}` : `${numer} \\pm ${spread}`
  return den === B1 ? top : `\\frac{${top}}{${den}}`
}

function fractionLine(n: bigint, d: bigint): string {
  const f = fraction(n, d)
  return f.d === B1 ? String(f.n) : `${f.n < B0 ? "-" : ""}\\frac{${abs(f.n)}}{${f.d}}`
}

export type EquationSolution = {
  degree: number
  lead: Fraction
  rational: RationalRoot[]
  // Lo que queda tras sacar las raíces racionales (sin ninguna).
  cofactor: Poly<Fraction>
  quadratic: Quadratic | null
  // Las raíces no racionales (complejas o irracionales), agrupadas con su multiplicidad.
  numeric: { root: Complex; multiplicity: number }[]
  // Todas las raíces, con multiplicidad: las racionales exactas y el resto complejas.
  roots: Complex[]
  note: string | null
}

export function solveEquation(f: Poly<Fraction>): Parsed<EquationSolution> {
  const p = trimP(rationals, f)
  const degree = p.length - 1
  if (degree < 1) return { ok: false, error: "Hace falta un polinomio de grado 1 o más." }
  const lead = p[degree]
  const rational = rationalRoots(p)
  let roots: Complex[] = []
  let note: string | null = null
  let cofactor = p
  let found: RationalRoot[] = []
  if (rational.ok) {
    found = rational.value.roots
    cofactor = rational.value.cofactor
  } else note = rational.error
  for (const { root, multiplicity } of found) for (let i = 0; i < multiplicity; i++) roots.push({ re: toNumber(root), im: 0 })
  const rest = trimP(rationals, cofactor)
  const numeric: { root: Complex; multiplicity: number }[] = []
  if (rest.length > 1) {
    for (const { factor, multiplicity } of squareFree(rest)) {
      for (const root of numericRoots(factor)) {
        numeric.push({ root, multiplicity })
        for (let i = 0; i < multiplicity; i++) roots.push(root)
      }
    }
  }
  numeric.sort((a, b) => a.root.re - b.root.re || b.root.im - a.root.im)
  roots = roots.sort((a, b) => a.re - b.re || a.im - b.im)
  const quadratic = rest.length === 3 ? (() => { const q = solveQuadratic(rest); return q.ok ? q.value : null })() : null
  return { ok: true, value: { degree, lead, rational: found, cofactor: rest, quadratic, numeric, roots, note } }
}

