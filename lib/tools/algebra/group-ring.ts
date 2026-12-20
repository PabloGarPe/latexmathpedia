// El anillo grupo A[G]: combinaciones lineales formales Σ a_g·g de los elementos de un grupo finito G con
// coeficientes en A (ℤ, ℚ o ℤ/mℤ), con el producto que extiende el de G por bilinealidad,
// (Σ a_g g)(Σ b_h h) = Σ_k (Σ_{gh=k} a_g b_h) k. La identidad es 1_A·1_G. Grupos: cíclico Cₙ, producto Cₙ×Cₘ,
// diedral Dₙ (orden 2n) y los cuaterniones Q₈. (El `target` es ES2017, por eso `BigInt(…)` y no literales `0n`.)

import { add as qAdd, fractionTex, fractionText, isOne as qIsOne, isZero as qIsZero, mul as qMul, neg as qNeg, ONE, parseFraction, ZERO, type Fraction } from "./fraction.ts"
import { modField, rationals, type Field, type Parsed } from "./poly-ring.ts"
import { isPrime } from "./zn.ts"

export type { Parsed }

export const MAX_ORDER = 24
export const MAX_MODULUS = 100000

// ---------------------------------------------------------------------------------------------------------------
// Grupos

export type GroupSpec = { kind: "cyclic"; n: number } | { kind: "product"; n: number; m: number } | { kind: "dihedral"; n: number } | { kind: "quaternion" }

export type Group = {
  name: string
  tex: string
  order: number
  // Nombres de los generadores que se escriben en los elementos: g; g y h; r y s.
  generators: string[]
  // Elemento (índice) de cada generador, en el orden de `generators`.
  generatorElements: number[]
  // Tabla de multiplicar: mul[a][b] = a·b. El neutro es siempre el índice 0.
  mul: number[][]
  inverse: number[]
  abelian: boolean
  label(element: number): string
  labelTex(element: number): string
  // Una pista de cómo se escriben los elementos.
  presentation: string
}

function finish(partial: Omit<Group, "inverse" | "abelian">): Group {
  const { order, mul } = partial
  const inverse = Array.from({ length: order }, (_, a) => mul[a].indexOf(0))
  let abelian = true
  for (let a = 0; a < order && abelian; a++) for (let b = 0; b < order; b++) if (mul[a][b] !== mul[b][a]) abelian = false
  return { ...partial, inverse, abelian }
}

const power = (name: string, k: number) => (k === 0 ? "" : k === 1 ? name : `${name}^${k}`)
const powerTex = (name: string, k: number) => (k === 0 ? "" : k === 1 ? name : `${name}^{${k}}`)

export function makeGroup(spec: GroupSpec): Group {
  if (spec.kind === "cyclic") {
    const n = spec.n
    const mul = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a + b) % n))
    return finish({
      name: `C${n}`,
      tex: `C_{${n}}`,
      order: n,
      generators: ["g"],
      generatorElements: [n > 1 ? 1 : 0],
      mul,
      label: (k) => power("g", k) || "1",
      labelTex: (k) => powerTex("g", k) || "1",
      presentation: `Cíclico de orden ${n}: g^${n} = 1.`,
    })
  }
  if (spec.kind === "product") {
    const { n, m } = spec
    const order = n * m
    const split = (e: number) => [Math.floor(e / m), e % m]
    const mul = Array.from({ length: order }, (_, x) =>
      Array.from({ length: order }, (_, y) => {
        const [a, b] = split(x)
        const [c, d] = split(y)
        return ((a + c) % n) * m + ((b + d) % m)
      }),
    )
    return finish({
      name: `C${n}×C${m}`,
      tex: `C_{${n}}\\times C_{${m}}`,
      order,
      generators: ["g", "h"],
      generatorElements: [m > 0 && n > 1 ? m : 0, m > 1 ? 1 : 0],
      mul,
      label: (e) => {
        const [a, b] = split(e)
        return [power("g", a), power("h", b)].filter(Boolean).join("") || "1"
      },
      labelTex: (e) => {
        const [a, b] = split(e)
        return [powerTex("g", a), powerTex("h", b)].filter(Boolean).join("") || "1"
      },
      presentation: `Producto de cíclicos: g^${n} = h^${m} = 1 y gh = hg.`,
    })
  }
  // r^i s^j con s r = r⁻¹ s y s² = r^t: Dₙ (t = 0) y Q₈ (n = 4, t = 2).
  const { n, t, name, tex, presentation } =
    spec.kind === "dihedral"
      ? { n: spec.n, t: 0, name: `D${spec.n}`, tex: `D_{${spec.n}}`, presentation: `Diedral de orden ${2 * spec.n}: r^${spec.n} = s² = 1 y sr = r⁻¹s.` }
      : { n: 4, t: 2, name: "Q8", tex: "Q_8", presentation: "Cuaterniones Q₈ (orden 8): r⁴ = 1, s² = r² y sr = r⁻¹s (r = i, s = j, rs = k)." }
  const order = 2 * n
  const split = (e: number) => [e % n, Math.floor(e / n)]
  const mul = Array.from({ length: order }, (_, x) =>
    Array.from({ length: order }, (_, y) => {
      const [i, j] = split(x)
      const [k, l] = split(y)
      let exponent = (((i + (j === 0 ? k : -k)) % n) + n) % n
      let s = j + l
      if (s === 2) {
        s = 0
        exponent = (exponent + t) % n
      }
      return s * n + exponent
    }),
  )
  return finish({
    name,
    tex,
    order,
    generators: ["r", "s"],
    generatorElements: [n > 1 ? 1 : 0, n],
    mul,
    label: (e) => {
      const [i, j] = split(e)
      return [power("r", i), power("s", j)].filter(Boolean).join("") || "1"
    },
    labelTex: (e) => {
      const [i, j] = split(e)
      return [powerTex("r", i), powerTex("s", j)].filter(Boolean).join("") || "1"
    },
    presentation,
  })
}

export function groupSpecError(spec: GroupSpec): string | null {
  const sizes = spec.kind === "cyclic" ? [spec.n] : spec.kind === "product" ? [spec.n, spec.m] : spec.kind === "dihedral" ? [spec.n] : []
  if (sizes.some((s) => !Number.isInteger(s) || s < 1)) return "Los órdenes tienen que ser enteros positivos."
  if (spec.kind === "dihedral" && spec.n < 3) return "El grupo diedral Dₙ necesita n ≥ 3."
  const order = spec.kind === "cyclic" ? spec.n : spec.kind === "product" ? spec.n * spec.m : spec.kind === "dihedral" ? 2 * spec.n : 8
  if (order > MAX_ORDER) return `El grupo tiene orden ${order}: el máximo es ${MAX_ORDER}.`
  return null
}

// ---------------------------------------------------------------------------------------------------------------
// Coeficientes

export type Coefficients<T> = {
  name: string
  tex: string
  zero: T
  one: T
  add(a: T, b: T): T
  mul(a: T, b: T): T
  neg(a: T): T
  isZero(a: T): boolean
  isOne(a: T): boolean
  equals(a: T, b: T): boolean
  isNegative(a: T): boolean
  abs(a: T): T
  text(a: T): string
  tex_(a: T): string
  parse(text: string): T | null
}

export const integers: Coefficients<Fraction> = {
  name: "ℤ",
  tex: "\\mathbb{Z}",
  zero: ZERO,
  one: ONE,
  add: qAdd,
  mul: qMul,
  neg: qNeg,
  isZero: qIsZero,
  isOne: qIsOne,
  equals: (a, b) => a.n === b.n && a.d === b.d,
  isNegative: (a) => a.n < BigInt(0),
  abs: (a) => (a.n < BigInt(0) ? qNeg(a) : a),
  text: fractionText,
  tex_: fractionTex,
  parse: (text) => {
    const value = parseFraction(text)
    return value && value.d === BigInt(1) ? value : null
  },
}

export const rationalCoefficients: Coefficients<Fraction> = { ...integers, name: "ℚ", tex: "\\mathbb{Q}", parse: parseFraction }

export function modCoefficients(m: number): Coefficients<number> {
  const mod = (a: number) => ((a % m) + m) % m
  return {
    name: `ℤ/${m}ℤ`,
    tex: `\\mathbb{Z}/${m}\\mathbb{Z}`,
    zero: 0,
    one: 1 % m,
    add: (a, b) => (a + b) % m,
    mul: (a, b) => (a * b) % m,
    neg: (a) => mod(-a),
    isZero: (a) => a === 0,
    isOne: (a) => a === 1 % m,
    equals: (a, b) => a === b,
    isNegative: () => false,
    abs: (a) => a,
    text: String,
    tex_: String,
    parse: (text) => {
      const clean = text.trim()
      if (!/^[+-]?\d+$/.test(clean)) return null
      return mod(Number(clean))
    },
  }
}

// ---------------------------------------------------------------------------------------------------------------
// El anillo A[G]

// Un elemento: un coeficiente por cada elemento del grupo, en el orden de los índices.
export type GroupRingElement<T> = T[]

export const zeroElement = <T>(G: Group, C: Coefficients<T>): GroupRingElement<T> => Array.from({ length: G.order }, () => C.zero)
export const identityElement = <T>(G: Group, C: Coefficients<T>): GroupRingElement<T> => zeroElement(G, C).map((_, g) => (g === 0 ? C.one : C.zero))

export const addElements = <T>(C: Coefficients<T>, a: GroupRingElement<T>, b: GroupRingElement<T>) => a.map((x, i) => C.add(x, b[i]))
export const subElements = <T>(C: Coefficients<T>, a: GroupRingElement<T>, b: GroupRingElement<T>) => a.map((x, i) => C.add(x, C.neg(b[i])))
export const equalElements = <T>(C: Coefficients<T>, a: GroupRingElement<T>, b: GroupRingElement<T>) => a.every((x, i) => C.equals(x, b[i]))
export const isZeroElement = <T>(C: Coefficients<T>, a: GroupRingElement<T>) => a.every(C.isZero)

export function mulElements<T>(G: Group, C: Coefficients<T>, a: GroupRingElement<T>, b: GroupRingElement<T>): GroupRingElement<T> {
  const result = zeroElement(G, C)
  for (let g = 0; g < G.order; g++) {
    if (C.isZero(a[g])) continue
    for (let h = 0; h < G.order; h++) {
      if (C.isZero(b[h])) continue
      const k = G.mul[g][h]
      result[k] = C.add(result[k], C.mul(a[g], b[h]))
    }
  }
  return result
}

export const MAX_POWER = 200

export function powElement<T>(G: Group, C: Coefficients<T>, a: GroupRingElement<T>, exponent: number): GroupRingElement<T> {
  let result = identityElement(G, C)
  for (let i = 0; i < exponent; i++) result = mulElements(G, C, result, a)
  return result
}

export function elementText<T>(G: Group, C: Coefficients<T>, a: GroupRingElement<T>): string {
  return formatElement(G, C, a, (x) => C.text(x), (g) => G.label(g))
}

export function elementTex<T>(G: Group, C: Coefficients<T>, a: GroupRingElement<T>): string {
  return formatElement(G, C, a, (x) => C.tex_(x), (g) => G.labelTex(g))
}

function formatElement<T>(G: Group, C: Coefficients<T>, a: GroupRingElement<T>, coefficient: (x: T) => string, label: (g: number) => string): string {
  let out = ""
  a.forEach((x, g) => {
    if (C.isZero(x)) return
    const negative = C.isNegative(x)
    const magnitude = C.abs(x)
    const isIdentity = g === 0
    const shown = !isIdentity && C.isOne(magnitude) ? "" : coefficient(magnitude)
    const term = `${shown}${isIdentity ? "" : label(g)}`
    out += out === "" ? `${negative ? "-" : ""}${term}` : ` ${negative ? "-" : "+"} ${term}`
  })
  return out === "" ? "0" : out
}

// ---------------------------------------------------------------------------------------------------------------
// Lectura: «2 + 3g − g^2», «r + 2sr», «1/2 g^-1». Cada término es un coeficiente opcional y una palabra en los
// generadores; la palabra se evalúa en el grupo, así que «sr» es el elemento r⁻¹s.

function groupPower(G: Group, element: number, exponent: number): number {
  let result = 0
  const base = exponent < 0 ? G.inverse[element] : element
  for (let i = 0; i < Math.abs(exponent); i++) result = G.mul[result][base]
  return result
}

export function parseElement<T>(G: Group, C: Coefficients<T>, text: string, name: string): Parsed<GroupRingElement<T>> {
  const clean = text.replace(/[−–]/g, "-").replace(/[·*\s]/g, "")
  if (clean === "") return { ok: false, error: `${name} no puede estar vacío.` }
  // Se corta en cada + o - que no sea el de un exponente (g^-1).
  const terms: string[] = []
  let current = ""
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i]
    if ((c === "+" || c === "-") && current !== "" && clean[i - 1] !== "^") {
      terms.push(current)
      current = ""
    }
    current += c
  }
  if (current !== "") terms.push(current)
  const allowed = new Set(G.generators)
  let result = zeroElement(G, C)
  for (const raw of terms) {
    const match = /^([+-]?)(\([^()]+\)|\d+(?:[.,]\d+)?(?:\/\d+)?)?((?:[a-z](?:\^-?\d+)?)*)$/.exec(raw)
    if (!match || (match[2] === undefined && match[3] === "")) return { ok: false, error: `${name}: no entiendo el término «${raw}». Escribe, por ejemplo, 2 + 3${G.generators[0]}.` }
    const [, sign, coefficientText, word] = match
    let element = 0
    for (const factor of word.match(/[a-z](?:\^-?\d+)?/g) ?? []) {
      const letter = factor[0]
      if (!allowed.has(letter)) return { ok: false, error: `${name}: «${letter}» no es un generador de ${G.name}. Usa ${G.generators.join(" y ")}.` }
      const exponent = factor.length > 1 ? Number(factor.slice(2)) : 1
      if (Math.abs(exponent) > 1000) return { ok: false, error: `${name}: el exponente de ${letter} es demasiado grande.` }
      element = G.mul[element][groupPower(G, G.generatorElements[G.generators.indexOf(letter)], exponent)]
    }
    let value = coefficientText === undefined ? C.one : C.parse(coefficientText.replace(/^\(|\)$/g, ""))
    if (value === null) return { ok: false, error: `${name}: el coeficiente «${coefficientText}» no vale en ${C.name}.` }
    if (sign === "-") value = C.neg(value)
    result = result.map((x, g) => (g === element ? C.add(x, value as T) : x))
  }
  return { ok: true, value: result }
}

// ---------------------------------------------------------------------------------------------------------------
// Inverso: a·x = 1 es un sistema lineal en los |G| coeficientes de x (la matriz de la multiplicación por a).
// En ℚ[G] y 𝔽ₚ[G] se resuelve por Gauss; en ℤ[G] el inverso es el de ℚ[G] si tiene coeficientes enteros.

function solve<T>(F: Field<T>, matrix: T[][], rhs: T[]): T[] | null {
  const n = matrix.length
  const rows = matrix.map((row, i) => [...row, rhs[i]])
  for (let col = 0; col < n; col++) {
    const pivot = rows.findIndex((row, i) => i >= col && !F.isZero(row[col]))
    if (pivot === -1) return null
    ;[rows[col], rows[pivot]] = [rows[pivot], rows[col]]
    const inverse = F.div(F.one, rows[col][col])
    rows[col] = rows[col].map((x) => F.mul(x, inverse))
    for (let i = 0; i < n; i++) {
      if (i === col || F.isZero(rows[i][col])) continue
      const factor = rows[i][col]
      rows[i] = rows[i].map((x, j) => F.sub(x, F.mul(factor, rows[col][j])))
    }
  }
  return rows.map((row) => row[n])
}

export type InverseResult<T> = { status: "inverse"; inverse: GroupRingElement<T> } | { status: "none" } | { status: "rational-only"; inverse: GroupRingElement<Fraction> } | { status: "unsupported" }

// (a·x)_k = Σ_g a_g · x_{g⁻¹k}.
function leftMatrix<T>(G: Group, a: GroupRingElement<T>, zero: T, plus: (x: T, y: T) => T): T[][] {
  const matrix = Array.from({ length: G.order }, () => Array.from({ length: G.order }, () => zero))
  for (let g = 0; g < G.order; g++) {
    for (let h = 0; h < G.order; h++) {
      const k = G.mul[g][h]
      matrix[k][h] = plus(matrix[k][h], a[g])
    }
  }
  return matrix
}

export function inverseInRationals(G: Group, a: GroupRingElement<Fraction>): GroupRingElement<Fraction> | null {
  const matrix = leftMatrix(G, a, ZERO, qAdd)
  return solve(rationals, matrix, identityElement(G, rationalCoefficients))
}

export function inverseInZ(G: Group, a: GroupRingElement<Fraction>): InverseResult<Fraction> {
  const inverse = inverseInRationals(G, a)
  if (!inverse) return { status: "none" }
  return inverse.every((x) => x.d === BigInt(1)) ? { status: "inverse", inverse } : { status: "rational-only", inverse }
}

export function inverseModP(G: Group, a: GroupRingElement<number>, p: number): InverseResult<number> {
  if (!isPrime(p)) return { status: "unsupported" }
  const F = modField(p)
  const matrix = leftMatrix(G, a, 0, (x, y) => (x + y) % p)
  const inverse = solve(F, matrix, identityElement(G, modCoefficients(p)))
  return inverse ? { status: "inverse", inverse } : { status: "none" }
}

