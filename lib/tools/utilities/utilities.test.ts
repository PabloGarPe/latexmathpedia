import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { fractionText } from "../algebra/fraction.ts"
import { evaluateMatrixExpression } from "../algebra/matrix-expression.ts"
import { multiply, parseMatrix, transpose, type Matrix } from "../algebra/matrix.ts"
import { matrixLatex, parseRaw, parseSystem, systemLatex, cellTex, equationTex } from "../latex/matrix-latex.ts"
import { escapeLatex, parseGrid, toLatex, type TableOptions } from "../latex/tables.ts"

const M = (t: string): Matrix => {
  const p = parseMatrix(t)
  assert.ok(p.ok)
  return p.value
}
const text = (m: Matrix) => m.map((r) => r.map(fractionText).join(" ")).join(" | ")
const env = { A: M("1 2\n3 4"), B: M("0 1\n1 0"), C: M("1 0 2\n0 1 1") }
const run = (e: string) => evaluateMatrixExpression(e, env)

suite("operaciones con matrices", () => {
  test("combinaciones lineales y productos", () => {
    const r = run("2A - B")
    assert.ok(r.ok && r.value.kind === "matrix" && text(r.value.value) === "2 3 | 5 8")
    const p = run("A B")
    assert.ok(p.ok && p.value.kind === "matrix" && text(p.value.value) === text(multiply(env.A, env.B)))
  })
  test("2A − BᵀC y la regla (AB)ᵀ = BᵀAᵀ", () => {
    const r = run("2A - B^T C")
    assert.ok(!r.ok) // A es 2×2 y BᵀC es 2×3: dimensiones incompatibles
    const left = run("(A B)^T")
    const right = run("B^T A^T")
    assert.ok(left.ok && right.ok && left.value.kind === "matrix" && right.value.kind === "matrix" && text(left.value.value) === text(right.value.value))
  })
  test("potencia, inversa y escalares", () => {
    const sq = run("A^2")
    assert.ok(sq.ok && sq.value.kind === "matrix" && text(sq.value.value) === "7 10 | 15 22")
    const inv = run("A^-1")
    assert.ok(inv.ok && inv.value.kind === "matrix" && text(inv.value.value) === "-2 1 | 3/2 -1/2")
    const id = run("A A^-1")
    assert.ok(id.ok && id.value.kind === "matrix" && text(id.value.value) === "1 0 | 0 1")
    const half = run("A/2 + 1/2 A")
    assert.ok(half.ok && half.value.kind === "matrix" && text(half.value.value) === "1 2 | 3 4")
  })
  test("errores claros", () => {
    assert.ok(!run("A + C").ok && !run("C^2").ok && !run("Z").ok && !run("(A").ok && !run("A+1").ok)
    const sing = evaluateMatrixExpression("A^-1", { A: M("1 2\n2 4") })
    assert.ok(!sing.ok && /singular/.test(sing.error))
  })
  test("traspuesta de una matriz rectangular", () => {
    const r = run("C^T")
    assert.ok(r.ok && r.value.kind === "matrix" && text(r.value.value) === text(transpose(env.C)))
  })
})

const opts: TableOptions = { style: "booktabs", align: "c", header: true, verticalLines: false, caption: "", label: "", escape: true, centering: false, mergeMarker: "<" }

suite("tablas LaTeX", () => {
  test("separadores y comillas", () => {
    const tab = parseGrid("a\tb\n1\t2")
    assert.ok(tab.ok && tab.value[1][1] === "2")
    const csv = parseGrid('x;"y;z"\n1;2')
    assert.ok(csv.ok && csv.value[0][1] === "y;z")
    assert.ok(!parseGrid("").ok)
  })
  test("booktabs con cabecera y escape de caracteres especiales", () => {
    const g = parseGrid("Nombre;Nota\nA&B;5%")
    assert.ok(g.ok)
    const out = toLatex(g.value, opts)
    assert.match(out, /\\toprule/)
    assert.match(out, /\\midrule/)
    assert.match(out, /\\bottomrule/)
    assert.match(out, /A\\&B & 5\\%/)
    assert.match(out, /\\textbf\{Nombre\}/)
    assert.equal(escapeLatex("a_b#c"), "a\\_b\\#c")
  })
  test("celdas combinadas y tabla flotante", () => {
    const g = parseGrid("Título;<;<\n1;2;3")
    assert.ok(g.ok)
    const out = toLatex(g.value, { ...opts, caption: "Datos", label: "tab:d" })
    assert.match(out, /\\multicolumn\{3\}\{c\}\{\\textbf\{Título\}\}/)
    assert.match(out, /\\caption\{Datos\}/)
    assert.match(out, /\\label\{tab:d\}/)
    assert.match(out, /\\begin\{table\}/)
  })
  test("tabular con líneas verticales y cada fila con tantas celdas como columnas", () => {
    const g = parseGrid("a;b;c\n1;2")
    assert.ok(g.ok)
    const out = toLatex(g.value, { ...opts, style: "tabular", verticalLines: true })
    assert.match(out, /\{\|c\|c\|c\|\}/)
    for (const line of out.split("\n").filter((l) => l.endsWith("\\\\") && !l.startsWith("\\"))) assert.equal(line.split("&").length, 3)
  })
})

suite("matrices y sistemas a LaTeX", () => {
  test("entornos y matriz ampliada", () => {
    const r = parseRaw("1 2 3\n4 5 6")
    assert.ok(r.ok)
    assert.match(matrixLatex(r.value, "pmatrix"), /\\begin\{pmatrix\}\n {2}1 & 2 & 3 \\\\\n {2}4 & 5 & 6\n\\end\{pmatrix\}/)
    assert.match(matrixLatex(r.value, "bmatrix"), /bmatrix/)
    assert.match(matrixLatex(r.value, "pmatrix", 2), /\{cc\|c\}/)
    assert.ok(!parseRaw("1 2\n3").ok)
  })
  test("celdas: fracciones, raíces y subíndices", () => {
    assert.equal(cellTex("1/2"), "\\frac{1}{2}")
    assert.equal(cellTex("-1/2"), "-\\frac{1}{2}")
    assert.equal(cellTex("sqrt(2)"), "\\sqrt{2}")
    assert.equal(cellTex("3,5"), "3{,}5")
    assert.equal(cellTex("x1"), "x_{1}")
    assert.equal(cellTex("pi"), "\\pi")
  })
  test("el sistema se normaliza y se convierte en matriz ampliada", () => {
    const s = parseSystem("2x + 3y = 5\nx - y = 1\n3 = y + 2z")
    assert.ok(s.ok)
    assert.deepEqual(s.value.variables, ["x", "y", "z"])
    assert.equal(s.value.coefficients.map((r) => r.map(fractionText).join(" ")).join(" | "), "2 3 0 | 1 -1 0 | 0 -1 -2")
    assert.equal(s.value.constants.map(fractionText).join(" "), "5 1 -3")
    assert.equal(equationTex(s.value, 1), "x - y = 1")
    assert.match(systemLatex(s.value, "cases"), /\\begin\{cases\}/)
    assert.match(systemLatex(s.value, "aligned"), /&=/)
    assert.match(systemLatex(s.value, "array"), /\{ccc\|c\}/)
  })
  test("incógnitas a ambos lados y errores", () => {
    const s = parseSystem("x + y = y + 3")
    assert.ok(s.ok && s.value.coefficients[0].map(fractionText).join(" ") === "1 0" && fractionText(s.value.constants[0]) === "3")
    assert.ok(!parseSystem("x + y").ok && !parseSystem("x = = 2").ok && !parseSystem("2 = 2").ok)
  })
})
