import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { integrate, lebesgueIntegral, signChanges, type F } from "./quadrature.ts"

const near = (actual: number, expected: number, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} ≠ ${expected}`)

suite("cuadratura tanh-sinh", () => {
  const exact: [string, F, number, number, number][] = [
    ["x²", (x) => x * x, 0, 3, 9],
    ["sen", Math.sin, 0, Math.PI, 2],
    ["1/√x", (x) => 1 / Math.sqrt(x), 0, 1, 2],
    ["log x", Math.log, 0, 1, -1],
    ["x^-0,9", (x) => x ** -0.9, 0, 1, 10],
    ["1/(1+x)²", (x) => (1 + x) ** -2, 0, Infinity, 1],
    ["e^-x²", (x) => Math.exp(-x * x), -Infinity, Infinity, Math.sqrt(Math.PI)],
    ["1/(1+x²)", (x) => 1 / (1 + x * x), -Infinity, 0, Math.PI / 2],
    ["(1-e^-x²)/x²", (x) => (x === 0 ? 1 : -Math.expm1(-x * x) / (x * x)), 0, Infinity, Math.sqrt(Math.PI)],
    ["x^-1,1", (x) => x ** -1.1, 1, Infinity, 10],
    ["log(1+sen²)/sen²", (x) => Math.log1p(Math.sin(x) ** 2) / Math.sin(x) ** 2, 0, Math.PI / 2, Math.PI * (Math.SQRT2 - 1)],
  ]
  for (const [name, f, a, b, value] of exact) {
    test(name, () => {
      const result = integrate(f, a, b)
      assert.equal(result.status, "finita")
      near(result.value, value, 1e-8)
    })
  }

  test("singularidad en el extremo derecho y polo dentro del intervalo", () => {
    near(integrate((x) => 1 / Math.sqrt(1 - x), 0, 1).value, 2, 1e-6)
    near(integrate((x) => 1 / Math.sqrt(Math.abs(x)), -1, 1).value, 4)
  })

  test("detecta las divergentes, con su signo", () => {
    for (const [f, a, b, value] of [
      [(x) => 1 / x, 0, 1, Infinity],
      [(x) => 1 / x, 1, Infinity, Infinity],
      [(x) => -1 / (x * x), 0, 1, -Infinity],
      [() => 1, 0, Infinity, Infinity],
      [(x) => 1 / Math.sqrt(x), 1, Infinity, Infinity],
      [(x) => 1 / (1 - x), 0, 1, Infinity],
    ] as [F, number, number, number][]) {
      const result = integrate(f, a, b)
      assert.equal(result.status, "diverge")
      assert.equal(result.value, value)
    }
  })

  test("∞ − ∞ y fuera del dominio no están definidas", () => {
    assert.equal(integrate((x) => 1 / x, -1, 1).status, "indefinida")
    assert.equal(integrate(Math.sqrt, -1, 1).status, "indefinida")
  })

  test("no da por finita la que no se puede decidir", () => {
    assert.notEqual(integrate((x) => 1 / (x * Math.log(1 / x)), 0, 0.5).status, "finita")
    assert.equal(integrate((x) => Math.sin(x) / x, 1, Infinity).status, "dudosa")
    assert.notEqual(integrate((x) => Math.sin(1 / x) / x, 0, 1).status, "diverge")
  })

  test("colas x^(−1−1/n): valen n, y 1/x y 1/(x·ln²x) no se confunden con ellas", () => {
    for (const n of [10, 50, 100, 1000, 10000]) {
      const result = integrate((x) => x ** (-1 - 1 / n), 1, Infinity)
      assert.equal(result.status, "finita")
      near(result.value / n, 1, 1e-6)
    }
    assert.equal(integrate((x) => 1 / x, 1, Infinity).status, "diverge")
    assert.notEqual(integrate((x) => 1 / (x * Math.log(x)), 2, Infinity).status, "finita")
  })

  test("sen(1/x) está acotada: converge", () => {
    // Referencia: Simpson con 4·10⁶ nodos tras el cambio u = 1/x (∫₁^∞ sen u/u² du = sen 1 − Ci 1).
    near(integrate((x) => Math.sin(1 / x), 0, 1).value, Math.sin(1) - 0.3374039229009681, 2e-3)
  })

  test("partes positiva y negativa", () => {
    const { plus, minus, total, absolute } = lebesgueIntegral(Math.sin, 0, 2 * Math.PI)
    near(plus.value, 2)
    near(minus.value, 2)
    near(total.value, 0)
    near(absolute.value, 4)
    assert.equal(signChanges(Math.sin, 0.5, 7).length, 2)
  })
})
