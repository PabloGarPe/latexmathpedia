// Referencias: soluciones exactas de libro y derivadas calculadas a mano.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { compileField, compileTimeField } from "./expression.ts"
import { lipschitzStudy, trajectory } from "./lipschitz.ts"
import { compileHighOrder, primesToNames, solveHighOrder } from "./ode-systems.ts"

const close = (actual: number, expected: number, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} ≠ ${expected}`)

const equation = (text: string, order: number) => {
  const result = compileHighOrder(text, order)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}

const field = (text: string) => {
  const result = compileField(text)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}

describe("reducción de orden", () => {
  test("las primas se leen como derivadas", () => {
    assert.equal(primesToNames("2z't + z″ + z").replace(/\s+/g, " ").trim(), "2 y1 t + y2 + y")
    assert.equal(equation("x - y'^2 + 3y''y", 3).value(1, [2, 3, 4]), 1 - 9 + 24)
  })
  test("no admite derivadas del orden de la ecuación", () => {
    const result = compileHighOrder("y'' + y", 2)
    assert.ok(!result.ok && /hasta orden 1/.test(result.error))
  })
  test("escribe la última ecuación del sistema en u", () => {
    assert.match(equation("-z - z'", 2).systemTex, /y_\{1\}.*y_\{2\}/)
  })
  test("seno, amortiguado y seno hiperbólico", () => {
    const sine = solveHighOrder(equation("-y", 2).value, 0, [0, 1], 2, 200)
    close(sine.points.at(-1)!.u[0], Math.sin(2))
    close(sine.points.at(-1)!.u[1], Math.cos(2))
    close(solveHighOrder(equation("-2y' - y", 2).value, 0, [1, 0], 3, 300).points.at(-1)!.u[0], 4 * Math.exp(-3))
    close(solveHighOrder(equation("y'", 3).value, 0, [0, 1, 0], 1, 100).points.at(-1)!.u[0], Math.sinh(1))
  })
})

describe("los ejemplos de los apuntes (Tema 2)", () => {
  test("la ecuación de tercer orden", () => {
    const example = equation("z'' - t z + exp(t)", 3)
    // y₃′ = y₃ − t·y₁ + eᵗ
    close(example.value(2, [3, 5, 7]), 7 - 2 * 3 + Math.exp(2))
    assert.match(example.systemTex, /y_\{3\}-ty_\{1\}/)
    assert.equal(example.tex.startsWith("z''-tz"), true)
  })
  test("las cuatro funciones", () => {
    const study = (text: string) => {
      const result = compileTimeField(text)
      assert.ok(result.ok)
      return lipschitzStudy(result.value, 0, 1)
    }
    const sine = study("t + sin(y)")
    assert.equal(sine.kind, "global")
    close(sine.strips.at(-1)!.bound, 1, 1e-4)
    for (const text of ["y^2", "t^2 + y^2"]) {
      const result = study(text)
      assert.equal(result.kind, "local", text)
      for (const strip of result.strips) close(strip.bound, 2 * strip.radius)
    }
    assert.equal(study("sqrt(abs(y))").kind, "ninguna")
  })
})

describe("condición de Lipschitz", () => {
  const study = (text: string) => lipschitzStudy(field(text), 0, 1)
  test("globales, con su constante", () => {
    for (const [text, constant] of [["x - y", 1], ["sin(y)", 1], ["x*abs(y)", 1], ["sqrt(1 + y^2)", 1], ["atan(3y)", 3], ["5", 0]] as const) {
      const result = study(text)
      assert.equal(result.kind, "global", text)
      close(result.strips.at(-1)!.bound, constant, 1e-4)
    }
  })
  test("solo locales", () => {
    for (const text of ["y^2", "x*y^3", "exp(y)", "sin(y^2)", "y*ln(1 + y^2)"]) assert.equal(study(text).kind, "local", text)
    close(study("y^2").strips[1].bound, 20)
  })
  test("no lipschitzianas", () => {
    for (const text of ["sqrt(abs(y))", "cbrt(y)", "y*ln(abs(y))", "1/y"]) assert.equal(study(text).kind, "ninguna", text)
  })
  test("la solución de y′ = y² explota en x = 1", () => {
    close(trajectory(field("y^2"), 0, 1, 2).blowUp!, 1, 0.02)
  })
  test("y′ = √|y|: desde 0 no se mueve y desde 10⁻⁶ sí", () => {
    assert.equal(trajectory(field("sqrt(abs(y))"), 0, 0, 2).points.at(-1)!.y, 0)
    close(trajectory(field("sqrt(abs(y))"), 0, 1e-6, 2).points.at(-1)!.y, 1, 0.01)
  })
})
