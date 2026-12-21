import { add, equals, fractionText, isZero, mul, neg, parseFraction, sign, sub, ZERO, type Fraction } from "../algebra/fraction.ts"
import { complement, contains, has, members, size, type Parsed } from "../topology/finite.ts"

// σ-álgebras y medidas en un conjunto finito. Un subconjunto es una máscara de bits, como en `topology/finite.ts`.
// En un conjunto finito toda σ-álgebra está formada por las uniones de sus átomos (los conjuntos medibles no vacíos
// más pequeños), así que basta con guardar los átomos.

export type Extended = Fraction | "∞"
export const extendedText = (x: Extended) => (x === "∞" ? "∞" : fractionText(x).replace("-", "−"))
export const extendedTex = (x: Extended) => (x === "∞" ? "\\infty" : x.d === BigInt(1) ? String(x.n) : `${sign(x) < 0 ? "-" : ""}\\frac{${sign(x) < 0 ? -x.n : x.n}}{${x.d}}`)
const addX = (a: Extended, b: Extended): Extended => (a === "∞" || b === "∞" ? "∞" : add(a, b))

const bySize = (a: number, b: number) => size(a) - size(b) || a - b

// --- Axiomas ---

export type AlgebraCheck = {
  holds: boolean
  // ∅ ∈ Σ.
  empty: boolean
  // Un conjunto cuyo complementario falta, y dos cuya unión falta.
  complement: { set: number; result: number } | null
  union: { a: number; b: number; result: number } | null
}

export function checkAlgebra(family: number[], n: number): AlgebraCheck {
  const sets = new Set(family)
  const alone = family.find((set) => !sets.has(complement(set, n)))
  let union: AlgebraCheck["union"] = null
  for (const a of family) for (const b of family) if (!union && a < b && !sets.has(a | b)) union = { a, b, result: a | b }
  const report = { empty: sets.has(0), complement: alone === undefined ? null : { set: alone, result: complement(alone, n) }, union }
  return { ...report, holds: report.empty && !report.complement && !report.union }
}

// Átomos de la σ-álgebra generada: dos puntos van juntos si están en los mismos conjuntos de la familia.
export function atomsOf(family: number[], n: number): number[] {
  const classes = new Map<string, number>()
  for (let i = 0; i < n; i++) {
    const key = family.map((set) => (has(set, i) ? "1" : "0")).join("")
    classes.set(key, (classes.get(key) ?? 0) | (1 << i))
  }
  return [...classes.values()].sort((a, b) => members(a)[0] - members(b)[0])
}

// Todas las uniones de átomos: 2^(número de átomos) conjuntos.
export function algebraFromAtoms(atoms: number[]): number[] {
  const sets: number[] = []
  for (let choice = 0; choice < 1 << atoms.length; choice++) sets.push(atoms.reduce((set, atom, i) => (has(choice, i) ? set | atom : set), 0))
  return sets.sort(bySize)
}

export const isMeasurable = (atoms: number[], set: number) => atoms.every((atom) => (atom & set) === 0 || contains(set, atom))
// Los medibles que encajan a A: la unión de átomos que caben dentro y la de los que lo tocan.
export const innerSet = (atoms: number[], set: number) => atoms.filter((atom) => contains(set, atom)).reduce((a, b) => a | b, 0)
export const outerSet = (atoms: number[], set: number) => atoms.filter((atom) => atom & set).reduce((a, b) => a | b, 0)
// Σ(A) = {B ∩ A : B ∈ Σ}: sus átomos son las trazas de los de Σ.
export const restrict = (atoms: number[], set: number) => atoms.map((atom) => atom & set).filter(Boolean)

// --- Lectura de valores por punto ---

// «a=1, b=1/2, c=inf»: un valor por punto; los que no salen valen 0.
export function parseValues(text: string, points: string[], { infinite = false, negative = false } = {}): Parsed<Extended[]> {
  const values: Extended[] = points.map(() => ZERO)
  const seen = new Set<number>()
  // La coma separa salvo que haya punto y coma o saltos de línea (y entonces puede ser decimal).
  const items = text.split(/[;\n]/.test(text) ? /[;\n]/ : /,/).map((item) => item.trim()).filter(Boolean)
  for (const item of items) {
    const match = /^(\S+?)\s*(?:=|→|->|:)\s*(\S.*)$/.exec(item)
    if (!match) return { ok: false, error: `No entiendo «${item.slice(0, 16)}». Escribe a=1, b=1/2.` }
    const i = points.indexOf(match[1])
    if (i < 0) return { ok: false, error: `«${match[1].slice(0, 12)}» no es un punto de X.` }
    if (seen.has(i)) return { ok: false, error: `«${match[1]}» tiene dos valores.` }
    seen.add(i)
    if (/^\+?(?:∞|inf|infinito|oo)$/i.test(match[2])) {
      if (!infinite) return { ok: false, error: "Aquí los valores tienen que ser finitos." }
      values[i] = "∞"
      continue
    }
    const value = parseFraction(match[2])
    if (!value) return { ok: false, error: `No entiendo el número «${match[2].slice(0, 12)}».` }
    if (!negative && sign(value) < 0) return { ok: false, error: `El peso de «${match[1]}» no puede ser negativo.` }
    values[i] = value
  }
  return { ok: true, value: values }
}

// μ(E) = suma de los pesos de sus puntos.
export const measureOf = (weights: Extended[], set: number): Extended => members(set).reduce<Extended>((sum, i) => addX(sum, weights[i]), ZERO)
const isNull = (weights: Extended[], set: number) => {
  const value = measureOf(weights, set)
  return value !== "∞" && isZero(value)
}

// Compleción: se añaden los subconjuntos de los conjuntos nulos, es decir, los átomos nulos se parten en puntos.
export function completeAtoms(atoms: number[], weights: Extended[]): number[] {
  return atoms.flatMap((atom) => (isNull(weights, atom) ? members(atom).map((i) => 1 << i) : [atom])).sort((a, b) => members(a)[0] - members(b)[0])
}
// Un subconjunto de un nulo que no es medible, si el espacio no es completo.
export function incompleteWitness(atoms: number[], weights: Extended[]): { nullSet: number; subset: number } | null {
  const atom = atoms.find((item) => size(item) > 1 && isNull(weights, item))
  return atom === undefined ? null : { nullSet: atom, subset: 1 << members(atom)[0] }
}

// --- Funciones f: X → ℝ ---

const compare = (a: Fraction, b: Fraction) => sign(sub(a, b))
const maskWhere = (values: Fraction[], test: (value: Fraction) => boolean) => values.reduce((set, value, i) => (test(value) ? set | (1 << i) : set), 0)

export type SimpleTerm = { value: Fraction; set: number }
// Expresión canónica: f = Σ λ_i·χ_{A_i} con los λ_i distintos y A_i = f⁻¹(λ_i).
export function canonical(values: Fraction[]): SimpleTerm[] {
  const distinct = values.filter((value, i) => values.findIndex((other) => equals(other, value)) === i).sort(compare)
  return distinct.map((value) => ({ value, set: maskWhere(values, (other) => equals(other, value)) }))
}

// f es medible si {f < α} ∈ Σ para todo α; basta con mirar los valores que toma. Si no lo es, el primer α que falla.
export function measurability(atoms: number[], values: Fraction[]): { holds: boolean; levels: { alpha: Fraction; set: number; measurable: boolean }[] } {
  const levels = canonical(values).slice(1).map(({ value }) => {
    const set = maskWhere(values, (other) => compare(other, value) < 0)
    return { alpha: value, set, measurable: isMeasurable(atoms, set) }
  })
  return { holds: levels.every((level) => level.measurable), levels }
}

// λ·μ(A) con el convenio 0·∞ = 0.
export function times(value: Fraction, measure: Extended): Extended | "−∞" {
  if (isZero(value)) return ZERO
  if (measure !== "∞") return mul(value, measure)
  return sign(value) > 0 ? "∞" : "−∞"
}

export type FiniteIntegral = { plus: Extended; minus: Extended; total: Extended | "−∞" | null }

// ∫ f = ∫ f⁺ − ∫ f⁻. `null` si las dos son ∞ (f no es integrable).
export function integral(values: Fraction[], weights: Extended[]): FiniteIntegral {
  const part = (positive: boolean) =>
    canonical(values)
      .filter(({ value }) => sign(value) === (positive ? 1 : -1))
      .reduce<Extended>((sum, { value, set }) => addX(sum, times(positive ? value : neg(value), measureOf(weights, set)) as Extended), ZERO)
  const [plus, minus] = [part(true), part(false)]
  return { plus, minus, total: plus === "∞" ? (minus === "∞" ? null : "∞") : minus === "∞" ? "−∞" : sub(plus, minus) }
}

