// Autovalores, autovectores y diagonalización. El polinomio característico y las multiplicidades son
// exactos; los autovalores racionales y los de ecuaciones de segundo grado salen en forma exacta y el
// resto, numéricos.

import { add, div, equals, fraction, fractionTex, gcd, isOne, isZero, mul, neg, ONE, sign, sub, toNumber, ZERO, type Fraction } from "./fraction.ts"
import { identity, integerVector, multiply, nullspace, rank, type Matrix } from "./matrix.ts"
import { divmod, linearFactor, multiplyPolynomials, numericRoots, quotient, rationalRootNear, squareFree, type Complex, type Polynomial } from "./polynomial.ts"

export type Eigenvalue = {
  approx: Complex
  // Solo si es racional.
  exact: Fraction | null
  tex: string
  algebraic: number
  geometric: number
  // Base del subespacio propio: exacta si el autovalor es racional.
  exactVectors: Fraction[][] | null
  vectors: Complex[][]
}

const shift = (m: Matrix, value: Fraction): Matrix => m.map((row, i) => row.map((entry, j) => (i === j ? sub(entry, value) : entry)))

// det(λI − A) por Faddeev-LeVerrier (exacto); coeficientes de menor a mayor grado.
export function characteristicPolynomial(a: Matrix): Polynomial {
  const n = a.length
  const coefficients: Polynomial = Array.from({ length: n + 1 }, () => ZERO)
  coefficients[n] = ONE
  let m = a
  for (let k = 1; k <= n; k++) {
    if (k > 1) m = multiply(a, shift(m, neg(coefficients[n - k + 1])))
    const trace = m.reduce((sum, row, i) => add(sum, row[i]), ZERO)
    coefficients[n - k] = neg(div(trace, fraction(k)))
  }
  return coefficients
}

// p(A) por Horner.
function evaluateMatrix(p: Polynomial, a: Matrix): Matrix {
  const unit = identity(a.length)
  let result: Matrix = a.map((row) => row.map(() => ZERO))
  for (let k = p.length - 1; k >= 0; k--) result = multiply(result, a).map((row, i) => row.map((value, j) => add(value, mul(p[k], unit[i][j]))))
  return result
}

const decimal = (value: number) => String(Number(value.toPrecision(6))).replace(".", "{,}")

export function complexTex({ re, im }: Complex): string {
  const real = Math.abs(re) < 1e-9 ? 0 : re
  if (im === 0) return decimal(real)
  const imaginary = `${Math.abs(Math.abs(im) - 1) < 1e-9 ? "" : decimal(Math.abs(im))}i`
  return real === 0 ? `${im < 0 ? "-" : ""}${imaginary}` : `${decimal(real)}${im < 0 ? "-" : "+"}${imaginary}`
}

// √value = coef·√radicand, sacando cuadrados del radical.
export function simplifyRoot(value: Fraction): { coefficient: Fraction; radicand: bigint } {
  let radicand = value.n * value.d
  if (radicand < BigInt(0)) radicand = -radicand
  let outside = BigInt(1)
  for (let k = BigInt(2); k <= BigInt(100000) && k * k <= radicand; k++) {
    while (radicand % (k * k) === BigInt(0)) {
      radicand /= k * k
      outside *= k
    }
  }
  return { coefficient: fraction(outside, value.d), radicand }
}

// Raíces de λ² + bλ + c en la forma p ± q√r (con i si el discriminante es negativo).
function quadraticTex(factor: Polynomial, plus: boolean): string {
  const [c, b] = factor
  const p = neg(div(b, fraction(2)))
  const discriminant = sub(mul(p, p), c)
  const { coefficient, radicand } = simplifyRoot(discriminant)
  const g = gcd(coefficient.n, coefficient.d)
  const magnitude = fraction(coefficient.n / g, coefficient.d / g)
  const imaginary = sign(discriminant) < 0 ? "i" : ""
  const root = radicand === BigInt(1) ? "" : `\\sqrt{${radicand}}`
  const size = isOne(magnitude) && (root || imaginary) ? "" : fractionTex(magnitude)
  const surd = `${size}${root}${imaginary}`
  return isZero(p) ? `${plus ? "" : "-"}${surd}` : `${fractionTex(p)}${plus ? "+" : "-"}${surd}`
}

// Núcleo numérico (complejo) de A − λI sabiendo que tiene dimensión `nullity`: eliminación con pivote
// total y las variables libres una a una.
function complexKernel(a: Matrix, lambda: Complex, nullity: number): Complex[][] {
  const n = a.length
  const m: Complex[][] = a.map((row, i) => row.map((value, j) => ({ re: toNumber(value) - (i === j ? lambda.re : 0), im: i === j ? -lambda.im : 0 })))
  const columns = Array.from({ length: n }, (_, j) => j)
  const size = n - nullity
  for (let k = 0; k < size; k++) {
    let best = [k, k]
    for (let i = k; i < n; i++) for (let j = k; j < n; j++) if (Math.hypot(m[i][j].re, m[i][j].im) > Math.hypot(m[best[0]][best[1]].re, m[best[0]][best[1]].im)) best = [i, j]
    ;[m[k], m[best[0]]] = [m[best[0]], m[k]]
    for (const row of m) [row[k], row[best[1]]] = [row[best[1]], row[k]]
    ;[columns[k], columns[best[1]]] = [columns[best[1]], columns[k]]
    const pivot = m[k][k]
    m[k] = m[k].map((value) => quotient(value, pivot))
    for (let i = 0; i < n; i++) {
      if (i === k) continue
      const factor = m[i][k]
      m[i] = m[i].map((value, j) => ({
        re: value.re - (factor.re * m[k][j].re - factor.im * m[k][j].im),
        im: value.im - (factor.re * m[k][j].im + factor.im * m[k][j].re),
      }))
    }
  }
  return Array.from({ length: nullity }, (_, f) => {
    const vector: Complex[] = Array.from({ length: n }, () => ({ re: 0, im: 0 }))
    vector[columns[size + f]] = { re: 1, im: 0 }
    for (let k = 0; k < size; k++) vector[columns[k]] = { re: -m[k][size + f].re, im: -m[k][size + f].im }
    return vector
  })
}

export function eigen(a: Matrix) {
  const n = a.length
  const characteristic = characteristicPolynomial(a)
  const factors = squareFree(characteristic)
  const eigenvalues: Eigenvalue[] = []

  for (const { factor, multiplicity } of factors) {
    let rest = factor
    for (const root of numericRoots(factor)) {
      if (root.im !== 0) continue
      const exact = rationalRootNear(rest, root.re)
      if (!exact) continue
      rest = divmod(rest, linearFactor(exact)).quotient
      const basis = nullspace(shift(a, exact)).map(integerVector)
      eigenvalues.push({
        approx: { re: toNumber(exact), im: 0 },
        exact,
        tex: fractionTex(exact),
        algebraic: multiplicity,
        geometric: basis.length,
        exactVectors: basis,
        vectors: basis.map((vector) => vector.map((value) => ({ re: toNumber(value), im: 0 }))),
      })
    }
    const degree = rest.length - 1
    if (degree < 1) continue
    // Las raíces que quedan son simétricas entre sí: comparten multiplicidad geométrica.
    const geometric = multiplicity === 1 ? 1 : Math.max(1, Math.round((n - rank(evaluateMatrix(rest, a))) / degree))
    const roots = numericRoots(rest).sort((x, y) => y.re - x.re || y.im - x.im)
    for (const root of roots) {
      const lead = rest[rest.length - 1]
      const monicRest = rest.map((c) => div(c, lead))
      const plus = root.im !== 0 ? root.im > 0 : root.re > -toNumber(monicRest[1] ?? ZERO) / 2
      eigenvalues.push({
        approx: root,
        exact: null,
        tex: degree === 2 ? quadraticTex(monicRest, plus) : complexTex(root),
        algebraic: multiplicity,
        geometric,
        exactVectors: null,
        vectors: complexKernel(a, root, geometric),
      })
    }
  }

  eigenvalues.sort((x, y) => y.approx.re - x.approx.re || y.approx.im - x.approx.im)

  // A diagonaliza (sobre ℂ) si y solo si el producto de los factores distintos la anula.
  const minimal = factors.reduce<Polynomial>((product, { factor }) => multiplyPolynomials(product, factor), [ONE])
  const diagonalizable = evaluateMatrix(minimal, a).every((row) => row.every(isZero))
  const allReal = eigenvalues.every((value) => value.approx.im === 0)

  return {
    characteristic,
    eigenvalues,
    diagonalizable,
    diagonalizableOverReals: diagonalizable && allReal,
    symmetric: a.every((row, i) => row.every((value, j) => equals(value, a[j][i]))),
    allExact: eigenvalues.every((value) => value.exact != null),
  }
}

// «λ³ − 6λ² + 11λ − 6»
export function polynomialTex(p: Polynomial, variable = "\\lambda"): string {
  const terms: string[] = []
  for (let k = p.length - 1; k >= 0; k--) {
    const c = p[k]
    if (isZero(c)) continue
    const negative = sign(c) < 0
    const magnitude = negative ? neg(c) : c
    const power = k === 0 ? "" : k === 1 ? variable : `${variable}^{${k}}`
    const size = k > 0 && isOne(magnitude) ? "" : fractionTex(magnitude)
    terms.push(`${terms.length ? (negative ? "-" : "+") : negative ? "-" : ""}${size}${power}`)
  }
  return terms.join("") || "0"
}
