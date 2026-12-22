// Matrices y sistemas a LaTeX: toma una matriz o un sistema «a lo bruto» y lo escribe como pmatrix, bmatrix…, sistema con cases/aligned o matriz ampliada.
import { fractionTex, parseFraction, isZero, ZERO, add, neg, sub, type Fraction } from "../algebra/fraction.ts"

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }
export const ENVIRONMENTS = ["pmatrix", "bmatrix", "Bmatrix", "vmatrix", "Vmatrix", "matrix", "smallmatrix"] as const
export type MatrixEnvironment = (typeof ENVIRONMENTS)[number]

const MAX = 12

// Una fila por línea; los valores van separados por espacios, «;» o tabuladores (la coma es decimal). Se conserva el texto de cada celda.
export function parseRaw(text: string): Parsed<string[][]> {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.replace(/\|/g, " ").trim()).filter(Boolean)
  if (!lines.length) return { ok: false, error: "Escribe la matriz, una fila por línea." }
  if (lines.length > MAX) return { ok: false, error: `Como mucho ${MAX} filas.` }
  const rows = lines.map((l) => l.split(/[\s;\t]+/).filter(Boolean))
  const width = rows[0].length
  if (width > MAX) return { ok: false, error: `Como mucho ${MAX} columnas.` }
  const bad = rows.findIndex((r) => r.length !== width)
  if (bad >= 0) return { ok: false, error: `Fila ${bad + 1}: todas las filas necesitan ${width} valores.` }
  return { ok: true, value: rows }
}

// Un valor a LaTeX: «1/2» → \frac{1}{2}, «-3,5» → -3{,}5, «sqrt(2)» → \sqrt{2}, «pi» → \pi, «x1» → x_1, «a^2» → a^2.
export function cellTex(raw: string): string {
  let s = raw.replace(/−/g, "-")
  s = s.replace(/sqrt\(([^()]*)\)/gi, "\\sqrt{$1}")
  s = s.replace(/(^|[^\\a-z])(pi|alpha|beta|gamma|delta|lambda|mu|theta|sigma|omega)\b/gi, (_, p, w) => `${p}\\${w.toLowerCase()}`)
  s = s.replace(/(-?\w+)\/(\w+)/g, (_, a, b) => `${a.startsWith("-") ? "-" : ""}\\frac{${a.replace(/^-/, "")}}{${b}}`)
  s = s.replace(/(\d),(\d)/g, "$1{,}$2")
  s = s.replace(/\b([a-zA-Z])(\d+)\b/g, "$1_{$2}")
  s = s.replace(/\^(\w+)/g, "^{$1}")
  s = s.replace(/<=/g, "\\le ").replace(/>=/g, "\\ge ")
  return s
}

export function matrixLatex(rows: string[][], env: MatrixEnvironment, augmentAt: number | null = null): string {
  const body = rows.map((r) => r.map(cellTex).join(" & ")).join(" \\\\\n  ")
  if (augmentAt != null && augmentAt > 0 && augmentAt < rows[0].length) {
    const spec = `${"c".repeat(augmentAt)}|${"c".repeat(rows[0].length - augmentAt)}`
    const [open, close] = env === "bmatrix" ? ["[", "]"] : env === "vmatrix" ? ["|", "|"] : ["(", ")"]
    return `\\left${open}\\begin{array}{${spec}}\n  ${body}\n\\end{array}\\right${close}`
  }
  return `\\begin{${env}}\n  ${body}\n\\end{${env}}`
}

// ---- Sistemas de ecuaciones --------------------------------------------------------------------------------------------------------------

export type Equation = { terms: Map<string, Fraction>; constant: Fraction }
export type System = { variables: string[]; equations: Equation[]; coefficients: Fraction[][]; constants: Fraction[] }

function parseSide(side: string): Parsed<Equation> {
  const s = side.replace(/−/g, "-").replace(/\s+/g, "").replace(/\*/g, "")
  if (!s) return { ok: false, error: "Falta un miembro de la ecuación." }
  const terms = new Map<string, Fraction>()
  let constant = ZERO
  const re = /([+-]?)((?:\d+(?:[.,]\d+)?(?:\/\d+)?)?)([a-zA-Z](?:_?\d+)?)?/y
  let i = 0
  while (i < s.length) {
    re.lastIndex = i
    const m = re.exec(s)
    if (!m || m[0] === "") return { ok: false, error: `No entiendo «${s.slice(i, i + 8)}».` }
    i = re.lastIndex
    const [, signText, num, variable] = m
    if (!num && !variable) return { ok: false, error: `No entiendo «${s.slice(Math.max(0, i - 2), i + 4)}».` }
    let value = num ? parseFraction(num) : parseFraction("1")
    if (!value) return { ok: false, error: `No entiendo «${num}».` }
    if (signText === "-") value = neg(value)
    if (variable) {
      const key = variable.replace("_", "")
      terms.set(key, add(terms.get(key) ?? ZERO, value))
    } else constant = add(constant, value)
  }
  return { ok: true, value: { terms, constant } }
}

export function parseSystem(text: string): Parsed<System> {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean)
  if (!lines.length) return { ok: false, error: "Escribe las ecuaciones, una por línea (2x + 3y = 5)." }
  if (lines.length > MAX) return { ok: false, error: `Como mucho ${MAX} ecuaciones.` }
  const equations: Equation[] = []
  for (const [i, line] of lines.entries()) {
    const parts = line.split("=")
    if (parts.length !== 2) return { ok: false, error: `Ecuación ${i + 1}: debe tener un único «=».` }
    const left = parseSide(parts[0])
    const right = parseSide(parts[1])
    if (!left.ok) return { ok: false, error: `Ecuación ${i + 1}: ${left.error}` }
    if (!right.ok) return { ok: false, error: `Ecuación ${i + 1}: ${right.error}` }
    // Todo lo que tiene variable pasa a la izquierda y los números a la derecha.
    const terms = new Map(left.value.terms)
    for (const [k, v] of right.value.terms) terms.set(k, sub(terms.get(k) ?? ZERO, v))
    equations.push({ terms, constant: sub(right.value.constant, left.value.constant) })
  }
  const variables = [...new Set(equations.flatMap((e) => [...e.terms.keys()]))].sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
  if (!variables.length) return { ok: false, error: "No hay incógnitas." }
  return { ok: true, value: { variables, equations, coefficients: equations.map((e) => variables.map((v) => e.terms.get(v) ?? ZERO)), constants: equations.map((e) => e.constant) } }
}

const varTex = (v: string) => v.replace(/^([a-zA-Z])(\d+)$/, "$1_{$2}")

// Una ecuación ordenada: «2x_{1} - y = 5», sin coeficientes 1 ni términos nulos.
export function equationTex(system: System, i: number): string {
  let out = ""
  system.variables.forEach((v, j) => {
    const c = system.coefficients[i][j]
    if (isZero(c)) return
    const negative = c.n < BigInt(0)
    const magnitude = fractionTex(negative ? neg(c) : c)
    const coef = magnitude === "1" ? "" : magnitude
    out += out ? (negative ? " - " : " + ") : negative ? "-" : ""
    out += `${coef}${varTex(v)}`
  })
  return `${out || "0"} = ${fractionTex(system.constants[i])}`
}

export function systemLatex(system: System, style: "cases" | "aligned" | "array"): string {
  const lines = system.equations.map((_, i) => equationTex(system, i))
  if (style === "cases") return `\\begin{cases}\n  ${lines.join(" \\\\\n  ")}\n\\end{cases}`
  if (style === "aligned") {
    // Alineado por el signo «=».
    return `\\left\\{\\begin{aligned}\n  ${lines.map((l) => l.replace(" = ", " &= ")).join(" \\\\\n  ")}\n\\end{aligned}\\right.`
  }
  const rows = system.coefficients.map((r, i) => [...r.map(fractionTex), fractionTex(system.constants[i])])
  return matrixLatex(rows, "pmatrix", system.variables.length)
}

export const vectorTex = (names: string[]) => `\\begin{pmatrix}${names.map(varTex).join(" \\\\ ")}\\end{pmatrix}`
export function matrixFormTex(system: System): string {
  const a = matrixLatex(system.coefficients.map((r) => r.map(fractionTex)), "pmatrix")
  const b = matrixLatex(system.constants.map((c) => [fractionTex(c)]), "pmatrix")
  return `${a}\n${vectorTex(system.variables)} =\n${b}`
}
