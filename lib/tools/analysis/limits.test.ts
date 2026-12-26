// Pruebas de los límites numéricos contra una tabla de límites conocidos de cualquier libro de cálculo.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { classify, computeLimit, parseLimitFunction, parseTarget, snap, type Behaviour } from "./limits.ts"

function limit(f: string, point: string) {
  const node = parseLimitFunction(f)
  const target = parseTarget(point)
  assert.ok(node.ok && target.ok, `${f} en ${point}`)
  return computeLimit(node.ok ? node.value : (null as never), target.ok ? target.value : (null as never))
}
function expectFinite(f: string, point: string, expected: number) {
  const { overall } = limit(f, point)
  assert.equal(overall.type, "finite", `${f} en ${point}: ${JSON.stringify(overall)}`)
  assert.ok(Math.abs((overall as Extract<Behaviour, { type: "finite" }>).value - expected) < 1e-4 * Math.max(1, Math.abs(expected)), `${f} en ${point}: ${JSON.stringify(overall)} ≠ ${expected}`)
}
function expectInfinite(f: string, point: string, sign: 1 | -1) {
  const { overall } = limit(f, point)
  assert.deepEqual(overall, { type: "infinite", sign }, `${f} en ${point}`)
}
function expectNone(f: string, point: string) {
  const { overall } = limit(f, point)
  assert.equal(overall.type, "none", `${f} en ${point}: ${JSON.stringify(overall)}`)
}

suite("límites finitos", () => {
  const table: [string, string, number][] = [
    ["sin(x)/x", "0", 1],
    ["(1-cos(x))/x^2", "0", 0.5],
    ["(x^2-1)/(x-1)", "1", 2],
    ["(exp(x)-1)/x", "0", 1],
    ["ln(1+x)/x", "0", 1],
    ["(sqrt(x+1)-1)/x", "0", 0.5],
    ["tan(x)/x", "0", 1],
    ["(x^3-8)/(x-2)", "2", 12],
    ["x*ln(x)", "0", 0],
    ["x^x", "0", 1],
    ["(1+x)^(1/x)", "0", Math.E],
    ["(1+1/x)^x", "+inf", Math.E],
    ["(1+2/x)^x", "inf", Math.exp(2)],
    ["(x^3+2*x)/(2*x^3-1)", "inf", 0.5],
    ["sqrt(x^2+x)-x", "inf", 0.5],
    ["ln(x)/x", "inf", 0],
    ["exp(-x)", "inf", 0],
    ["atan(x)", "inf", Math.PI / 2],
    ["atan(x)", "-inf", -Math.PI / 2],
    ["(3*x^2+1)/(x^2+5)", "-inf", 3],
    ["x*sin(1/x)", "inf", 1],
    ["x^2*sin(1/x)", "0", 0],
    ["(sin(x)-x)/x^3", "0", -1 / 6],
    ["(exp(x)-1-x)/x^2", "0", 0.5],
  ]
  for (const [f, point, expected] of table) test(`${f} cuando x → ${point}`, () => expectFinite(f, point, expected))
})

suite("límites infinitos y que no existen", () => {
  test("a +∞ o −∞", () => {
    expectInfinite("exp(x)/x^2", "+inf", 1)
    expectInfinite("x^3", "-inf", -1)
    expectInfinite("ln(x)", "+inf", 1)
    expectInfinite("1/x^2", "0", 1)
    expectInfinite("ln(x)", "0", -1)
    expectInfinite("(x^2+1)/(x+1)", "+inf", 1)
  })
  test("no existen", () => {
    expectNone("1/x", "0")
    expectNone("abs(x)/x", "0")
    expectNone("sin(1/x)", "0")
    expectNone("sin(x)", "+inf")
    expectNone("cos(x)", "inf")
  })
})

suite("indeterminaciones y L'Hôpital", () => {
  test("se nombra la forma", () => {
    assert.equal(limit("sin(x)/x", "0").form, "0/0")
    assert.equal(limit("exp(x)/x^2", "inf").form, "∞/∞")
    assert.equal(limit("x*ln(x)", "0").form, "0·∞")
    assert.equal(limit("sqrt(x^2+x)-x", "inf").form, "∞−∞")
    assert.equal(limit("(1+1/x)^x", "inf").form, "1^∞")
    assert.equal(limit("x^x", "0").form, "0^0")
    assert.equal(limit("(x^2-1)/(x-1)", "2").form, null)
  })
  test("pasos de L'Hôpital hasta salir de la indeterminación", () => {
    const sin = limit("sin(x)/x", "0")
    assert.equal(sin.steps.length, 1)
    assert.ok(sin.steps[0].behaviour.type === "finite" && Math.abs(sin.steps[0].behaviour.value - 1) < 1e-6)
    const exp = limit("exp(x)/x^2", "inf")
    assert.equal(exp.steps.length, 2, "dos aplicaciones: e^x/(2x) y e^x/2")
    assert.deepEqual(exp.steps[1].behaviour, { type: "infinite", sign: 1 })
    const cos = limit("(1-cos(x))/x^2", "0")
    assert.equal(cos.steps.length, 2)
  })
})

suite("ayudas", () => {
  test("snap reconoce racionales y constantes", () => {
    assert.equal(snap(0.5000001).nice, "1/2")
    assert.equal(snap(-0.1666667).nice, "-1/6")
    assert.equal(snap(2.718281).nice, "e")
    assert.equal(snap(1.5707963).nice, "π/2")
    assert.equal(snap(0.123456).nice, null)
  })
  test("classify: sucesiones sencillas", () => {
    assert.equal(classify([1, 1, 1, 1, 1]).type, "finite")
    assert.deepEqual(classify([10, 100, 1e3, 1e4, 1e5]), { type: "infinite", sign: 1 })
    assert.equal(classify([NaN, NaN, NaN]).type, "undefined")
  })
  test("parseTarget", () => {
    assert.deepEqual(parseTarget("+∞"), { ok: true, value: { kind: "inf", sign: 1 } })
    assert.deepEqual(parseTarget("-inf"), { ok: true, value: { kind: "inf", sign: -1 } })
    assert.deepEqual(parseTarget("1/2"), { ok: true, value: { kind: "finite", value: 0.5 } })
    assert.equal(parseTarget("hola").ok, false)
    assert.equal(parseTarget("").ok, false)
  })
})
