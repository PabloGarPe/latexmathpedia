import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { compileField, compileOfX, parseExpression, type Node } from "../numeric/expression.ts"
import { crossSection, doubleIntegral, polarIntegral, type DoubleReport, type InnerVariable, type Region } from "./double-integral.ts"
import { analyseSeries, indexToPair, pairToIndex, settle, type SeriesReport } from "./double-series.ts"
import { ballArea, conjugate, equivalence, holder, lpNorm, midpointNorm, minkowski } from "./lp-spaces.ts"
import { dominating, numericDerivative, parametricDerivative, parametricIntegral, type Parametric } from "./parametric.ts"
import { vectorNorm } from "../numeric/vector-norms.ts"

const near = (actual: number, expected: number, tolerance = 1e-7) => assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} ≠ ${expected}`)
const field = (text: string) => {
  const result = compileField(text)
  assert.ok(result.ok)
  return result.value
}
const curve = (text: string) => {
  const result = compileOfX(text)
  assert.ok(result.ok)
  return (x: number) => result.value.value(x, 0)
}
const region = (inner: InnerVariable, from: number, to: number, low: string, high: string): Region => ({ inner, from, to, low: curve(low), high: curve(high) })
const { PI, E, log } = Math

suite("integrales dobles", () => {
  // Ejercicios de Fubini de la hoja, con el valor recalculado a mano (1.6 y 2.8 corrigen los apuntes).
  const cases: [string, string, Region, number][] = [
    ["1.1", "x^2*y", region("y", 0, 1, "0", "1"), 1 / 6],
    ["1.2", "x^2/(1+y^2)", region("y", 0, 1, "0", "1"), PI / 12],
    ["1.3", "ln(x)*y", region("y", 1, E, "1", "e"), (E * E - 1) / 2],
    ["1.4 (no acotada)", "ln(x)*y", region("y", 0, 1, "0", "1"), -1 / 2],
    ["1.6", "x*ln(x*y)", region("y", 2, 3, "1", "2"), 3 * log(2) + 4.5 * log(3) - 15 / 4],
    ["1.7", "exp(x^2) - exp(y^2)", region("y", 0, 1, "0", "1"), 0],
    ["2.1 (infinita en y = 0)", "x/sqrt(y)", region("y", 0, 1, "0", "x"), 4 / 5],
    ["2.2", "x", region("y", 0, 1, "0", "exp(x)"), 1],
    ["2.3", "x^2/y^2", region("y", 1, 2, "1/x", "x"), 9 / 4],
    ["2.4", "exp(x/y)", region("x", 0, 1, "0", "x^2"), 1 / 2],
    ["2.5", "x*y^2", region("y", 0, 1, "-x", "x"), 2 / 15],
    ["2.6", "x*y", region("y", 0, 1, "x^2", "x"), 1 / 24],
    ["2.8", "12-3x-4y", region("y", 0, 1, "(1-sqrt(x))^2", "1-(1-sqrt(1-x))^2"), 17 / 3],
  ]
  for (const [name, f, set, value] of cases) {
    test(`ejercicio ${name}: los dos órdenes`, () => {
      const report = doubleIntegral(field(f), set) as DoubleReport
      assert.ok(!("error" in report), JSON.stringify(report))
      assert.equal(report.value.status, "finita")
      near(report.value.value, value, 1e-6)
      assert.equal(report.swapped!.status, "finita")
      near(report.swapped!.value, value, 1e-6)
      assert.equal(report.absolute.status, "finita")
    })
  }

  test("sin f ∈ L₁ los dos órdenes pueden dar distinto: ±π/4", () => {
    const report = doubleIntegral(field("(x^2-y^2)/(x^2+y^2)^2"), region("y", 0, 1, "0", "1")) as DoubleReport
    assert.deepEqual([report.value.status, report.swapped!.status], ["finita", "finita"])
    near(report.value.value, PI / 4, 1e-8)
    near(report.swapped!.value, -PI / 4, 1e-8)
    assert.notEqual(report.absolute.status, "finita")
  })

  test("secciones en el otro orden y recintos mal puestos", () => {
    const [[low, high]] = crossSection(region("y", 0, 1, "x^2", "x"), 0.25)
    near(low, 0.25)
    near(high, 0.5)
    // Una sección con dos trozos.
    assert.equal(crossSection(region("y", -1, 1, "0", "x^2"), 0.25).length, 2)
    assert.ok("error" in doubleIntegral(field("x"), region("y", 0, 1, "x", "x^2")))
    assert.ok("error" in doubleIntegral(field("ln(y)"), region("y", 0, 1, "-1", "1")))
  })

  const polar = (f: string, from: number, to: number, high: string, a = 1, b = 1) => {
    const result = polarIntegral(field(f), { a, b, from, to, low: () => 0, high: curve(high) })
    assert.ok(!("error" in result), JSON.stringify(result))
    return result
  }
  test("cambio a polares y a elípticas", () => {
    near(polar("cos(x^2+y^2)", 0, 2 * PI, "(pi/2)^(1/4)").value.value, PI * Math.sin(Math.sqrt(PI / 2)), 1e-6)
    near(polar("x*(x^2+y^2)", PI / 6, PI / 3, "2").value.value, ((Math.sqrt(3) - 1) * 32) / 10, 1e-6)
    near(polar("asin(x^2+y^2)", 0, PI / 2, "sqrt(sin(x))").value.value, 1 - PI / 4, 1e-5)
    const ellipse = polar("sqrt(1-x^2/4-y^2/9)", 0, 2 * PI, "1", 2, 3)
    near(ellipse.value.value, (2 * PI * 6) / 3, 1e-5)
    near(ellipse.area.value, 6 * PI, 1e-6)
  })
  test("la gaussiana en todo el plano", () => near(polar("exp(-x^2-y^2)", 0, 2 * PI, "40").value.value, PI, 1e-6))
})

const node = (text: string, variables: string[]): Node => {
  const result = parseExpression(text, variables, "")
  assert.ok(result.ok)
  return result.value
}
const parametric = (f: string, from: string | 1 | -1, to: string | 1 | -1): Parametric => ({
  integrand: node(f, ["x", "t"]),
  from: typeof from === "string" ? { node: node(from, ["t"]) } : { infinite: from },
  to: typeof to === "string" ? { node: node(to, ["t"]) } : { infinite: to },
})

suite("derivación bajo el signo integral", () => {
  test("log(1 + t·sen²x)/sen²x: F(t) = π(√(1+t) − 1)", () => {
    const problem = parametric("ln(1+t*sin(x)^2)/sin(x)^2", "0", "pi/2")
    near(parametricIntegral(problem, 1).value, PI * (Math.SQRT2 - 1))
    near(parametricDerivative(problem, 1).total, PI / (2 * Math.SQRT2))
    near(dominating(problem, 0, 1).integral.value, PI / 2)
  })
  test("(1 − e^(−t·x²))/x² en [0, ∞): F(t) = √(πt)", () => {
    const problem = parametric("(1-exp(-t*x^2))/x^2", "0", 1)
    near(parametricIntegral(problem, 2).value, Math.sqrt(2 * PI), 1e-5)
    near(parametricDerivative(problem, 2).total, Math.sqrt(PI / 2) / 2)
    // En t ≥ 1/2 domina e^(−x²/2), con integral √(π/2); desde t = 0 no hay función sumable que domine.
    near(dominating(problem, 0.5, 2).integral.value, Math.sqrt(PI / 2), 1e-5)
    assert.equal(dominating(problem, 0, 2).integral.status, "diverge")
  })
  test("límites variables: la fórmula coincide con las diferencias", () => {
    for (const [f, a, b] of [["x*t", "0", "t"], ["exp(-t*x)", "t", "t^2"], ["sin(x*t)", "-t", "1+t"]]) {
      const problem = parametric(f, a, b)
      for (const t of [1.3, 2]) near(parametricDerivative(problem, t).total, numericDerivative(problem, t), 1e-6)
    }
    // d/dt ∫₀ᵗ xt dx = 3t²/2
    near(parametricDerivative(parametric("x*t", "0", "t"), 2).total, 6)
  })
})

suite("espacios L_p", () => {
  test("1/√x está en L_1 y no en L_2", () => {
    const f = (x: number) => 1 / Math.sqrt(x)
    near(lpNorm(f, 0, 1, 1).value, 2)
    assert.equal(lpNorm(f, 0, 1, 2).value, Infinity)
    assert.equal(lpNorm(f, 0, 1, Infinity).value, Infinity)
    assert.equal(lpNorm(f, 1, Infinity, 2).value, Infinity)
    near(lpNorm(f, 1, Infinity, 4).value, 1)
  })
  test("normas conocidas", () => {
    for (const p of [1, 1.5, 2, 3, 10]) near(lpNorm((x) => x, 0, 1, p).value, (1 / (p + 1)) ** (1 / p))
    near(lpNorm((x) => x, 0, 1, Infinity).value, 1)
    near(lpNorm(Math.sin, 0, 2 * PI, 2).value, Math.sqrt(PI))
    near(lpNorm(Math.sin, 0, 7, Infinity).value, 1)
    near(lpNorm((x) => Math.exp(-x), 0, Infinity, 2).value, Math.SQRT1_2)
  })
  test("Hölder y Minkowski, con sus igualdades", () => {
    assert.deepEqual([conjugate(1), conjugate(Infinity), conjugate(2), conjugate(3)], [Infinity, 1, 2, 1.5])
    const f = (x: number) => x
    for (const p of [1, 1.5, 2, 4, Infinity]) {
      assert.ok(holder(f, (x) => 1 - x * x, 0, 1, p).holds)
      assert.ok(minkowski(f, (x) => Math.cos(3 * x), 0, 2, p).holds)
      assert.ok(minkowski(f, (x) => 2 * x, 0, 1, p).equality)
    }
    // Igualdad si |g|^{p*} es proporcional a |f|^p.
    assert.ok(holder(f, (x) => x * x, 0, 1, 3).equality)
    assert.ok(!holder(f, (x) => x * x, 0, 1, 2).equality)
  })
  test("constantes de equivalencia: se cumplen siempre y se alcanzan", () => {
    const exponents = [0.5, 1, 1.5, 2, 4, Infinity]
    for (const p of exponents) {
      for (const q of exponents) {
        const { low, high } = equivalence(p, q, 2)
        let [smallest, largest] = [Infinity, 0]
        for (let i = 0; i <= 720; i++) {
          const v = [Math.cos((PI * i) / 360), Math.sin((PI * i) / 360)]
          const ratio = vectorNorm(v, p) / vectorNorm(v, q)
          smallest = Math.min(smallest, ratio)
          largest = Math.max(largest, ratio)
        }
        near(smallest, low, 1e-6)
        near(largest, high, 1e-6)
      }
    }
  })
  test("áreas de las bolas y convexidad", () => {
    near(ballArea(1), 2)
    near(ballArea(2), PI)
    assert.equal(ballArea(Infinity), 4)
    near(midpointNorm(1), 1)
    assert.ok(midpointNorm(0.5) > 1 && midpointNorm(3) < 1)
  })
})

suite("series dobles", () => {
  test("la enumeración diagonal es biyectiva", () => {
    const seen = new Set<string>()
    for (let k = 1; k <= 5050; k++) {
      const { i, j } = indexToPair(k)
      assert.ok(i >= 1 && j >= 1)
      assert.equal(pairToIndex(i, j), k)
      seen.add(`${i},${j}`)
    }
    // Las 100 primeras diagonales, enteras.
    assert.equal(seen.size, 5050)
    assert.ok(seen.has("1,100") && seen.has("100,1"))
  })
  const run = (term: (n: number, m: number) => number) => analyseSeries(term) as SeriesReport
  test("términos ≥ 0: todas las maneras de sumar dan lo mismo", () => {
    const report = run((n, m) => 1 / (2 ** n * 3 ** m))
    for (const limit of [report.square, report.byRows, report.byColumns, report.byDiagonals, report.absolute]) near(limit.value, 0.5, 1e-6)
    near(run((n, m) => 1 / (n * m) ** 2).square.value, (PI * PI / 6) ** 2, 1e-3)
    assert.equal(run((n, m) => 1 / (n + m) ** 2).square.kind, "diverge")
  })
  test("sin convergencia absoluta, filas y columnas pueden dar distinto", () => {
    const report = run((n, m) => (n === m ? 1 : m === n + 1 ? -1 : 0))
    assert.equal(report.byRows.value, 0)
    assert.equal(report.byColumns.value, 1)
    assert.equal(report.absolute.kind, "diverge")
  })
  test("settle", () => {
    assert.equal(settle([1, 2, 3]).kind, "diverge")
    near(settle([1, 1.5, 1.75]).value, 2)
  })
})
