// Referencias: nodos y pesos cerrados de las tablas de cuadratura y, para Newton-Cotes, el sistema de
// Vandermonde resuelto con fracciones en Python.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { fraction, fractionText } from "../algebra/fraction.ts"
import { compileField } from "./expression.ts"
import { gaussRule, stabilityConstant } from "./gauss.ts"
import { quadratureStep, solveWithRule, STEP_RULES, referenceValue } from "./quadrature-step.ts"
import { noiseExperiment, ruleFor, stabilitySweep } from "./stability.ts"
import { orthogonalPolynomials, weightedRule, WEIGHTS } from "./weighted.ts"

const close = (actual: number, expected: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} ≠ ${expected}`)

const rule = (...args: Parameters<typeof weightedRule>) => {
  const result = weightedRule(...args)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}

describe("polinomios ortogonales", () => {
  const coefficients = (id: Parameters<typeof orthogonalPolynomials>[0], n: number) => orthogonalPolynomials(id, n).polynomials[n].map(fractionText)
  test("mónicos clásicos", () => {
    assert.deepEqual(coefficients("legendre", 3), ["0", "-3/5", "0", "1"])
    assert.deepEqual(coefficients("chebyshev1", 3), ["0", "-3/4", "0", "1"])
    assert.deepEqual(coefficients("chebyshev2", 3), ["0", "-1/2", "0", "1"])
    assert.deepEqual(coefficients("laguerre", 2), ["2", "-4", "1"])
    assert.deepEqual(coefficients("hermite", 3), ["0", "-3/2", "0", "1"])
    assert.deepEqual(coefficients("unidad", 2), ["1/6", "-1", "1"])
  })
})

describe("fórmulas con peso y nodos prefijados", () => {
  test("Gauss-Chebyshev: pesos π/n", () => {
    const result = rule("chebyshev1", 3, [])
    close(result.nodes[2].x, Math.sqrt(3) / 2)
    for (const node of result.nodes) close(node.weight, Math.PI / 3)
    assert.equal(result.degree, 5)
  })
  test("Gauss-Laguerre y Gauss-Hermite", () => {
    const laguerre = rule("laguerre", 2, [])
    close(laguerre.nodes[0].x, 2 - Math.SQRT2)
    close(laguerre.nodes[0].weight, (2 + Math.SQRT2) / 4)
    const hermite = rule("hermite", 3, [])
    close(hermite.nodes[2].x, Math.sqrt(1.5))
    close(hermite.nodes[1].weight, (2 * Math.sqrt(Math.PI)) / 3)
  })
  test("fijando extremos salen Radau y Lobatto", () => {
    for (const [fixed, family] of [[[fraction(-1)], "radau-izquierda"], [[fraction(-1), fraction(1)], "lobatto"]] as const) {
      const result = rule("legendre", 4, [...fixed])
      gaussRule(family, 4).forEach((node, i) => {
        close(result.nodes[i].x, node.x)
        close(result.nodes[i].weight, node.weight)
      })
      assert.equal(result.degree, 2 * 4 - 1 - fixed.length)
    }
  })
  test("todos fijos: Simpson", () => {
    const result = rule("legendre", 3, [fraction(-1), fraction(0), fraction(1)])
    close(result.nodes[1].weight, 4 / 3)
    assert.equal(result.degree, 3)
  })
  test("el grado es 2n − 1 − m para cualquier peso", () => {
    for (const id of Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]) assert.equal(rule(id, 5, []).degree, 9, id)
  })
})

describe("estabilidad", () => {
  test("Newton-Cotes crece y Gauss no", () => {
    const rows = stabilitySweep(21, -1, 1)
    for (const row of rows) close(row.gauss, 2)
    close(rows.find((row) => row.n === 9)!.cotes, 13714 / 4725)
    close(rows.find((row) => row.n === 11)!.cotes, 152921 / 24948)
    assert.ok(rows.at(-1)!.cotes > 500)
  })
  test("el error del ruido está acotado por ε·Σ|w|", () => {
    const nodes = ruleFor("newton-cotes", 11, 0, 1)
    const result = noiseExperiment(nodes, Math.sin, 0.01, 7)
    assert.ok(Math.abs(result.randomError) <= result.worstError)
    close(result.worstError, 0.01 * stabilityConstant(nodes))
  })
})

describe("de cuadratura a método", () => {
  const field = compileField("x - y")
  assert.ok(field.ok)
  const exact = (t: number) => t - 1 + 2 * Math.exp(-t)
  test("un paso de cada regla", () => {
    close(quadratureStep("izquierda", field.value, 0, 1, 0.5)!, 0.5)
    close(quadratureStep("derecha", field.value, 0, 1, 0.5)!, 1.25 / 1.5)
    close(quadratureStep("trapecio", field.value, 0, 1, 0.5)!, 0.875 / 1.25)
    close(quadratureStep("punto-medio", field.value, 0, 1, 0.5)!, 0.875 / 1.25)
  })
  test("orden observado", () => {
    close(referenceValue(field.value, 0, 1, 1)!, exact(1))
    for (const { id, order } of STEP_RULES) {
      const error = (n: number) => Math.abs(solveWithRule(id, field.value, 0, 1, 1, n)! - exact(1))
      close(Math.log2(error(40) / error(80)), order, 0.05)
    }
  })
})
