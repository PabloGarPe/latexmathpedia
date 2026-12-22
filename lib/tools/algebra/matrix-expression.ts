// Operaciones con matrices escritas como una expresión («2A − BᵀC», «(A+B)^2», «A^-1 B») con fracciones exactas. Las matrices se llaman
// A…H; admite suma, resta, producto (por yuxtaposición o «*»), división entre un escalar, potencia entera, traspuesta (^T, ᵀ o ') e inversa (^-1).
import { ONE, ZERO, add, div, equals, fraction, fractionTex, isZero, mul, neg, parseFraction, sub, type Fraction } from "./fraction.ts"
import { identity, inverse, matrixTex, multiply, transpose, type Matrix } from "./matrix.ts"

export type Value = { kind: "scalar"; value: Fraction } | { kind: "matrix"; value: Matrix }
export type OpStep = { text: string; tex: string }
export type Result = { ok: true; value: Value; steps: OpStep[] } | { ok: false; error: string }

export const NAMES = ["A", "B", "C", "D", "E", "F", "G", "H"] as const
export const MAX_POWER = 20

class Fail extends Error {}

const valueTex = (v: Value) => (v.kind === "scalar" ? fractionTex(v.value) : matrixTex(v.value))
const dims = (m: Matrix) => `${m.length}×${m[0].length}`
const same = (a: Matrix, b: Matrix) => a.length === b.length && a[0].length === b[0].length
const map = (m: Matrix, f: (x: Fraction) => Fraction): Matrix => m.map((r) => r.map(f))

export function evaluateMatrixExpression(text: string, env: Record<string, Matrix>): Result {
  const src = text.replace(/−/g, "-").replace(/·|×/g, "*").replace(/ᵀ/g, "^T").replace(/⁻¹/g, "^-1").replace(/\s+/g, " ").trim()
  if (!src) return { ok: false, error: "Escribe una expresión, por ejemplo 2A - B^T C." }
  if (src.length > 120) return { ok: false, error: "La expresión es demasiado larga." }
  const steps: OpStep[] = []
  let pos = 0
  const peek = () => src[pos] ?? ""
  const skip = () => { while (src[pos] === " ") pos++ }
  const record = (label: string, v: Value) => { if (steps.length < 40) steps.push({ text: label, tex: valueTex(v) }); return v }

  function additive(): Value {
    let left = multiplicative()
    for (;;) {
      skip()
      const c = peek()
      if (c !== "+" && c !== "-") return left
      pos++
      const right = multiplicative()
      left = combine(left, right, c)
    }
  }
  function combine(a: Value, b: Value, op: "+" | "-"): Value {
    if (a.kind === "scalar" && b.kind === "scalar") return { kind: "scalar", value: op === "+" ? add(a.value, b.value) : sub(a.value, b.value) }
    if (a.kind === "matrix" && b.kind === "matrix") {
      if (!same(a.value, b.value)) throw new Fail(`No se pueden ${op === "+" ? "sumar" : "restar"} matrices de ${dims(a.value)} y ${dims(b.value)}.`)
      return record(`Matriz ${op === "+" ? "suma" : "resta"}`, { kind: "matrix", value: a.value.map((r, i) => r.map((x, j) => (op === "+" ? add(x, b.value[i][j]) : sub(x, b.value[i][j])))) })
    }
    throw new Fail("No se puede sumar un número con una matriz (usa el número por la identidad, por ejemplo 2I).")
  }
  function multiplicative(): Value {
    let left = unary()
    for (;;) {
      skip()
      const c = peek()
      if (c === "*") {
        pos++
        left = times(left, unary())
      } else if (c === "/") {
        pos++
        const right = unary()
        if (right.kind !== "scalar" || isZero(right.value)) throw new Fail("Solo se puede dividir entre un número distinto de 0.")
        left = left.kind === "scalar" ? { kind: "scalar", value: div(left.value, right.value) } : record(`Dividir entre ${fractionTex(right.value)}`, { kind: "matrix", value: map(left.value, (x) => div(x, right.value as never as Fraction)) })
      } else if (/[A-H0-9(.]/.test(c)) left = times(left, unary())
      else return left
    }
  }
  function times(a: Value, b: Value): Value {
    if (a.kind === "scalar" && b.kind === "scalar") return { kind: "scalar", value: mul(a.value, b.value) }
    if (a.kind === "scalar" && b.kind === "matrix") return record(`Producto por ${fractionTex(a.value)}`, { kind: "matrix", value: map(b.value, (x) => mul(a.value as Fraction, x)) })
    if (a.kind === "matrix" && b.kind === "scalar") return record(`Producto por ${fractionTex(b.value)}`, { kind: "matrix", value: map(a.value, (x) => mul(x, b.value as Fraction)) })
    if (a.kind === "matrix" && b.kind === "matrix") {
      if (a.value[0].length !== b.value.length) throw new Fail(`No se pueden multiplicar matrices de ${dims(a.value)} y ${dims(b.value)}: las columnas de la primera deben igualar las filas de la segunda.`)
      return record(`Producto (${dims(a.value)})(${dims(b.value)})`, { kind: "matrix", value: multiply(a.value, b.value) })
    }
    throw new Fail("Producto no válido.")
  }
  function unary(): Value {
    skip()
    if (peek() === "-") {
      pos++
      const v = unary()
      return v.kind === "scalar" ? { kind: "scalar", value: neg(v.value) } : { kind: "matrix", value: map(v.value, neg) }
    }
    if (peek() === "+") { pos++; return unary() }
    return postfix()
  }
  function postfix(): Value {
    let v = primary()
    for (;;) {
      if (peek() === "'") { pos++; v = transposed(v); continue }
      if (peek() !== "^") return v
      pos++
      const m = /^(T|t|-1|\d{1,2})/.exec(src.slice(pos))
      if (!m) throw new Fail("Después de ^ escribe T, -1 o un exponente entero.")
      pos += m[0].length
      if (m[0] === "T" || m[0] === "t") v = transposed(v)
      else if (m[0] === "-1") {
        if (v.kind === "scalar") { if (isZero(v.value)) throw new Fail("0 no tiene inverso."); v = { kind: "scalar", value: div(ONE, v.value) } }
        else {
          if (v.value.length !== v.value[0].length) throw new Fail("Solo las matrices cuadradas tienen inversa.")
          const inv = inverse(v.value).inverse
          if (!inv) throw new Fail("La matriz es singular: no tiene inversa.")
          v = record("Matriz inversa", { kind: "matrix", value: inv })
        }
      } else {
        const k = Number(m[0])
        if (k > MAX_POWER) throw new Fail(`El exponente máximo es ${MAX_POWER}.`)
        if (v.kind === "scalar") { let r = ONE; for (let i = 0; i < k; i++) r = mul(r, v.value); v = { kind: "scalar", value: r } }
        else {
          if (v.value.length !== v.value[0].length) throw new Fail("Solo se pueden elevar matrices cuadradas.")
          let r = identity(v.value.length)
          for (let i = 0; i < k; i++) r = multiply(r, v.value)
          v = record(`Potencia ${k}`, { kind: "matrix", value: r })
        }
      }
    }
  }
  const transposed = (v: Value): Value => (v.kind === "scalar" ? v : record("Traspuesta", { kind: "matrix", value: transpose(v.value) }))
  function primary(): Value {
    skip()
    const c = peek()
    if (c === "(") {
      pos++
      const v = additive()
      skip()
      if (peek() !== ")") throw new Fail("Falta cerrar un paréntesis.")
      pos++
      return v
    }
    const number = /^(\d+(?:[.,]\d+)?)/.exec(src.slice(pos))
    if (number) {
      pos += number[0].length
      // Fracción «1/2» solo si va número/número sin espacios.
      const frac = /^\/(\d+)(?![\d\w(])/.exec(src.slice(pos))
      if (frac && !/[A-H(]/.test(src[pos + frac[0].length] ?? "")) { pos += frac[0].length; return { kind: "scalar", value: parseFraction(`${number[0]}/${frac[1]}`) ?? ZERO } }
      const f = parseFraction(number[0])
      if (!f) throw new Fail(`No entiendo «${number[0]}».`)
      return { kind: "scalar", value: f }
    }
    if (c === "I") { pos++; throw new Fail("La identidad se escribe I solo junto a un tamaño: usa una matriz con 1 en la diagonal.") }
    if (/[A-H]/.test(c)) {
      pos++
      const m = env[c]
      if (!m) throw new Fail(`La matriz ${c} no está definida.`)
      return { kind: "matrix", value: m }
    }
    throw new Fail(c ? `No entiendo «${c}».` : "La expresión está incompleta.")
  }

  try {
    const value = additive()
    skip()
    if (pos < src.length) throw new Fail(`No entiendo «${src.slice(pos, pos + 10)}».`)
    return { ok: true, value, steps }
  } catch (e) {
    if (e instanceof Fail) return { ok: false, error: e.message }
    throw e
  }
}

export const sameValue = (a: Value, b: Value) => (a.kind === "scalar" && b.kind === "scalar" ? equals(a.value, b.value) : a.kind === "matrix" && b.kind === "matrix" && same(a.value, b.value) && a.value.every((r, i) => r.every((x, j) => equals(x, b.value[i][j]))))
export { fraction }
