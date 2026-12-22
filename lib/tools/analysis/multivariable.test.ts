import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { classifyHessian, criticalPoints, directional, gradientNodes, hessianNodes, implicitFunction, inverseFunction, parseScalar, taylor2, valueAt, evalMatrix } from "./multivariable.ts"

const parse = (text: string, vars: string[]) => {
  const r = parseScalar(text, vars)
  assert.ok(r.ok, text)
  return r.value
}
const close = (a: number, b: number, tol = 1e-8) => assert.ok(Math.abs(a - b) < tol, `${a} ≉ ${b}`)

suite("diferenciación en ℝⁿ", () => {
  const V = ["x", "y"]
  test("gradiente y hessiana de x²y + sin(y)", () => {
    const f = parse("x^2*y + sin(y)", V)
    const g = gradientNodes(f, V).map((n) => valueAt(n, V, [2, 1]))
    close(g[0], 4)
    close(g[1], 4 + Math.cos(1))
    const h = evalMatrix(hessianNodes(f, V), V, [2, 1])
    close(h[0][0], 2)
    close(h[0][1], 4)
    close(h[1][0], 4) // teorema de Schwarz
    close(h[1][1], -Math.sin(1))
  })
  test("derivada direccional", () => {
    const d = directional([3, 4], [1, 0])!
    close(d.value, 3)
    close(d.norm, 5)
    close(directional([3, 4], [3, 4])!.value, 5)
    assert.equal(directional([1, 1], [0, 0]), null)
  })
  test("Taylor de orden 2 de exp(x+y) en el origen", () => {
    const t = taylor2(parse("exp(x+y)", V), V, [0, 0])
    close(t.f0, 1)
    close(t.at([0.1, 0.1]), 1 + 0.2 + 0.5 * 0.04 * 1 * 1 * 1 + 0, 1e-12) // 1 + (x+y) + (x+y)²/2
    assert.ok(Math.abs(t.at([0.01, 0.01]) - Math.exp(0.02)) < 1e-5)
  })
})

suite("extremos", () => {
  const V = ["x", "y"]
  test("x² + y² − 2x: mínimo en (1, 0)", () => {
    const c = criticalPoints(parse("x^2 + y^2 - 2*x", V), V, 5)
    assert.equal(c.length, 1)
    assert.deepEqual(c[0].point.map((v) => Math.round(v * 1e6) / 1e6), [1, 0])
    assert.equal(c[0].kind, "mínimo relativo")
  })
  test("x³ − 3x + y²: mínimo en (1,0) y silla en (−1,0)", () => {
    const c = criticalPoints(parse("x^3 - 3*x + y^2", V), V, 5)
    assert.equal(c.length, 2)
    assert.equal(c.find((p) => p.point[0] < 0)!.kind, "punto de silla")
    assert.equal(c.find((p) => p.point[0] > 0)!.kind, "mínimo relativo")
  })
  test("x⁴ + y⁴: hessiana nula, no concluyente", () => {
    const c = criticalPoints(parse("x^4 + y^4", V), V, 3)
    assert.equal(c[0].kind, "no concluyente")
  })
  test("clasificación directa", () => {
    assert.equal(classifyHessian([[2, 0], [0, -2]]).kind, "punto de silla")
    assert.equal(classifyHessian([[-2, 0], [0, -3]]).kind, "máximo relativo")
  })
  test("tres variables: x² + y² + z² − xy", () => {
    const W = ["x", "y", "z"]
    const c = criticalPoints(parse("x^2+y^2+z^2-x*y", W), W, 3)
    assert.equal(c.length, 1)
    assert.equal(c[0].kind, "mínimo relativo")
  })
})

suite("función implícita e inversa", () => {
  test("circunferencia: dy/dx = −x/y", () => {
    const r = implicitFunction(parse("x^2 + y^2 - 25", ["x", "y"]), ["x", "y"], [3, 4])
    close(r.value, 0)
    close(r.derivatives![0], -3 / 4)
    assert.equal(implicitFunction(parse("x^2 + y^2 - 25", ["x", "y"]), ["x", "y"], [5, 0]).applicable, false)
  })
  test("esfera en tres variables: z_x = −x/z, z_y = −y/z", () => {
    const r = implicitFunction(parse("x^2+y^2+z^2-14", ["x", "y", "z"]), ["x", "y", "z"], [1, 2, 3])
    close(r.derivatives![0], -1 / 3)
    close(r.derivatives![1], -2 / 3)
  })
  test("coordenadas polares: det = r", () => {
    const V = ["x", "y"]
    const r = inverseFunction([parse("x*cos(y)", V), parse("x*sin(y)", V)], V, [2, 0.5])
    close(r.determinant, 2)
    close(r.inverse![0][0], Math.cos(0.5))
    assert.equal(inverseFunction([parse("x*cos(y)", V), parse("x*sin(y)", V)], V, [0, 0.5]).inverse, null)
  })
})
