import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { derive } from "./derivation-steps.ts"
import { evaluate, constant, parseExpression } from "./expression.ts"
import { analyze, parseFunctions } from "./graph.ts"

const fns = (...t: string[]) => {
  const r = parseFunctions(t)
  assert.ok(r.ok)
  return r.value
}

suite("calculadora gráfica", () => {
  const w = { x0: -4, x1: 4, y0: -6, y1: 6 }
  test("raíces de x^2 - 2", () => {
    const roots = analyze(fns("x^2-2"), w).filter((s) => s.kind === "raíz").map((s) => s.x).sort((a, b) => a - b)
    assert.equal(roots.length, 2)
    assert.ok(Math.abs(roots[0] + Math.SQRT2) < 1e-9 && Math.abs(roots[1] - Math.SQRT2) < 1e-9)
  })
  test("extremos de x^3 - 3x", () => {
    const s = analyze(fns("x^3-3*x"), w)
    const max = s.find((p) => p.kind === "máximo")!
    const min = s.find((p) => p.kind === "mínimo")!
    assert.ok(Math.abs(max.x + 1) < 1e-6 && Math.abs(max.y - 2) < 1e-6)
    assert.ok(Math.abs(min.x - 1) < 1e-6 && Math.abs(min.y + 2) < 1e-6)
  })
  test("intersecciones de x y x^2", () => {
    const xs = analyze(fns("x", "x^2"), w).filter((p) => p.kind === "intersección").map((p) => p.x).sort((a, b) => a - b)
    assert.equal(xs.length, 2)
    assert.ok(Math.abs(xs[0]) < 1e-9 && Math.abs(xs[1] - 1) < 1e-9)
  })
  test("sin(x) tiene raíces en múltiplos de π y 1/x no tiene ninguna", () => {
    const roots = analyze(fns("sin(x)"), { x0: -7, x1: 7, y0: -2, y1: 2 }).filter((p) => p.kind === "raíz")
    assert.equal(roots.length, 5)
    assert.equal(analyze(fns("1/x"), w).filter((p) => p.kind === "raíz").length, 0)
  })
  test("tan no confunde sus polos con raíces", () => {
    const roots = analyze(fns("tan(x)"), { x0: -1.5, x1: 1.5, y0: -5, y1: 5 }).filter((p) => p.kind === "raíz")
    assert.equal(roots.length, 1)
  })
  test("acepta «y = …» y «f(x) = …»", () => {
    assert.ok(parseFunctions(["y = x^2", "f(x) = sin(x)"]).ok)
  })
})

suite("derivadas con pasos", () => {
  // Se contrasta con derivadas por diferencias centradas sobre funciones variadas.
  const cases = ["x^2*sin(x)", "ln(x^2+1)", "exp(2*x)/x", "sqrt(1+x^2)", "x^x", "atan(x)*cos(x)", "(x^3-1)/(x^2+1)", "tan(x)^2", "2^x*x", "abs(x)*x"]
  test("la derivada simbólica coincide con la numérica", () => {
    for (const c of cases) {
      const d = derive(c, "x", 1)
      assert.ok(d.ok, c)
      const f = parseExpression(c, ["x"], "")
      assert.ok(f.ok)
      for (const x of [0.37, 0.9, 1.4]) {
        const h = 1e-6
        const numeric: number = (evaluate(f.value, constant(x + h)).v - evaluate(f.value, constant(x - h)).v) / (2 * h)
        const symbolic: number = evaluate(d.value.result, constant(x)).v
        assert.ok(Math.abs(numeric - symbolic) < 1e-5 * Math.max(1, Math.abs(numeric)), `${c} en ${x}: ${numeric} ${symbolic}`)
      }
    }
  })
  test("derivada de orden n y parcial", () => {
    const d3 = derive("x^5", "x", 3)
    assert.ok(d3.ok)
    assert.equal(evaluate(d3.value.result, constant(2)).v, 240)
    assert.equal(d3.value.chain.length, 3)
    const p = derive("x^2*y^3", "y", 1)
    assert.ok(p.ok)
    assert.equal(evaluate(p.value.result, constant(2), constant(3)).v, 108)
  })
  test("anota la regla de cada nodo", () => {
    const d = derive("x*sin(x^2)", "x", 1)
    assert.ok(d.ok)
    const rules = d.value.steps.map((s) => s.rule)
    assert.ok(rules.includes("Regla del producto") && rules.includes("Regla de la cadena"))
    assert.ok(!derive("x", "w", 1).ok && !derive("x", "x", 9).ok && !derive("2*", "x", 1).ok)
  })
})
