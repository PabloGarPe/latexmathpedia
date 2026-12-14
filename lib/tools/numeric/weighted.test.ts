// Referencias: los ejemplos resueltos y las tablas de los apuntes de RNEDO (Tema 1), los nodos y pesos cerrados
// de las tablas de cuadratura y, para Newton-Cotes, el sistema de Vandermonde resuelto con fracciones en Python.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { fraction, fractionText } from "../algebra/fraction.ts"
import { compileTimeField, compileField } from "./expression.ts"
import { gaussRule, stabilityConstant } from "./gauss.ts"
import { quadratureStep, solveWithRule, STEP_RULES, referenceValue } from "./quadrature-step.ts"
import { noiseExperiment, ruleFor, stabilitySweep } from "./stability.ts"
import { applyRule, hasInteriorNode, orthogonalPolynomials, weightedIntegral, weightedRule, WEIGHTS } from "./weighted.ts"

const close = (actual: number, expected: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} ≠ ${expected}`)

const rule = (...args: Parameters<typeof weightedRule>) => {
  const result = weightedRule(...args)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}

// La integral del principio del tema: x²·ln(1 + x²) con peso de Chebyshev.
const example = (x: number) => x * x * Math.log(1 + x * x)

describe("polinomios ortogonales", () => {
  const coefficients = (id: Parameters<typeof orthogonalPolynomials>[0], n: number) => orthogonalPolynomials(id, n).polynomials[n].map(fractionText)
  test("mónicos clásicos", () => {
    assert.deepEqual(coefficients("legendre", 2), ["-1/3", "0", "1"])
    assert.deepEqual(coefficients("legendre", 3), ["0", "-3/5", "0", "1"])
    assert.deepEqual(coefficients("chebyshev1", 2), ["-1/2", "0", "1"])
    assert.deepEqual(coefficients("chebyshev1", 3), ["0", "-3/4", "0", "1"])
    assert.deepEqual(coefficients("chebyshev2", 3), ["0", "-1/2", "0", "1"])
    assert.deepEqual(coefficients("laguerre", 2), ["2", "-4", "1"])
    assert.deepEqual(coefficients("hermite", 3), ["0", "-3/2", "0", "1"])
    assert.deepEqual(coefficients("unidad", 2), ["1/6", "-1", "1"])
  })
  test("proyecciones de Gram-Schmidt", () => {
    assert.deepEqual(orthogonalPolynomials("legendre", 2).projections[2].map(fractionText), ["1/3", "0"])
  })
})

describe("fórmulas con peso y nodos prefijados", () => {
  test("Gauss-Chebyshev: pesos π/n", () => {
    const result = rule("chebyshev1", 3, [])
    close(result.nodes[2].x, Math.sqrt(3) / 2)
    for (const node of result.nodes) close(node.weight, Math.PI / 3)
    assert.equal(result.degree, 5)
  })
  test("la tabla de los apuntes: n = 1 … 6", () => {
    close(weightedIntegral("chebyshev1", example), 0.8608, 1e-4)
    const values = [0, 0.6369, 0.879, 0.8588, 0.8611, 0.8608]
    values.forEach((value, i) => close(applyRule(rule("chebyshev1", i + 1, []), example), value, 6e-5))
  })
  test("Gauss-Laguerre y Gauss-Hermite", () => {
    const laguerre = rule("laguerre", 2, [])
    close(laguerre.nodes[0].x, 2 - Math.SQRT2)
    close(laguerre.nodes[0].weight, (2 + Math.SQRT2) / 4)
    close(weightedIntegral("laguerre", (x) => x ** 3), 6, 1e-8)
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
    assert.ok(hasInteriorNode("legendre", [fraction(0)]))
    assert.ok(!hasInteriorNode("legendre", [fraction(-1), fraction(1)]))
  })
  test("el grado es n + m − 1 para cualquier peso", () => {
    for (const id of Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]) assert.equal(rule(id, 5, []).degree, 9, id)
  })
})

describe("estabilidad", () => {
  test("las constantes de la tabla de los apuntes, en [0, 1]", () => {
    const rows = stabilitySweep(21, 0, 1, () => 1)
    for (const [n, constant] of [[9, 1.45], [11, 3.06], [13, 7.53], [17, 58.5], [21, 544]] as const) {
      const row = rows.find((item) => item.n === n)!
      close(row.cotes, constant, 4e-3)
      close(row.gauss, 1)
    }
  })
  test("valores exactos en [−1, 1]", () => {
    const rows = stabilitySweep(11, -1, 1, () => 1)
    close(rows.find((row) => row.n === 9)!.cotes, 13714 / 4725)
    close(rows.find((row) => row.n === 11)!.cotes, 152921 / 24948)
  })
  test("Runge: Newton-Cotes no converge", () => {
    const rows = stabilitySweep(21, -1, 1, (x) => 1 / (1 + 25 * x * x))
    for (const [n, error] of [[9, 0.25], [13, 0.61], [21, 5.9]] as const) close(rows.find((row) => row.n === n)!.cotesError, error, 0.02)
    assert.ok(rows.find((row) => row.n === 21)!.gaussError < 1e-3)
  })
  test("el peor ruido alcanza la cota: 1,544 con 21 nodos", () => {
    const nodes = ruleFor("newton-cotes", 21, 0, 1)
    const result = noiseExperiment(nodes, () => 1, 0.001, 7)
    close(result.worstValue, 1.544, 1e-3)
    assert.ok(Math.abs(result.randomError) <= result.worstError)
    close(result.worstError, 0.001 * stabilityConstant(nodes))
  })
})

describe("de cuadratura a método", () => {
  const field = compileField("x - y")
  assert.ok(field.ok)
  const exact = (t: number) => t - 1 + 2 * Math.exp(-t)
  test("se puede escribir con t", () => {
    const timed = compileTimeField("t - y + 0*tan(t)*sqrt(t)")
    assert.ok(timed.ok)
    close(timed.value.value(2, 0.5), 1.5)
    assert.match(timed.value.tex, /^t-y/)
  })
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
