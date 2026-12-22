import assert from "node:assert/strict"
import { test } from "node:test"
import {
  applyWeights, degreeFrom, EXACT_TOLERANCE, equispacedNodes, gaussNodes, interpolate, interpolatoryWeights, MIN_GAP, monicFrom,
  monomialErrors, moveNode, noisyResults, prescribedRule, unitRule,
} from "./quadrature.ts"

const close = (actual: number, expected: number, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`)
const degree = (nodes: number[]) => degreeFrom(monomialErrors(nodes, interpolatoryWeights(nodes), 2 * nodes.length))

test("los pesos conocidos: punto medio, trapecio, Simpson y Gauss de dos nodos", () => {
  const cases: [number[], number[]][] = [[[0], [2]], [[-1, 1], [1, 1]], [[-1, 0, 1], [1 / 3, 4 / 3, 1 / 3]], [[-1 / Math.sqrt(3), 1 / Math.sqrt(3)], [1, 1]]]
  for (const [nodes, weights] of cases) interpolatoryWeights(nodes).forEach((weight, i) => close(weight, weights[i]))
})

test("grado de precisión: n − 1 con nodos cualesquiera, el de los apuntes en los equidistantes y 2n − 1 en Gauss", () => {
  assert.deepEqual([1, 2, 3].map((n) => degree(equispacedNodes(n))), [1, 1, 3])
  assert.deepEqual([1, 2, 3].map((n) => degree(gaussNodes(n))), [1, 3, 5])
  assert.equal(degree([-0.8, 0.1, 0.5]), 2)
})

test("la tabla de los apuntes para la exponencial", () => {
  const exact = Math.E - 1 / Math.E
  const error = (nodes: number[]) => Math.abs(applyWeights(nodes, interpolatoryWeights(nodes), Math.exp) - exact)
  close(error([0]), 0.3504, 5e-5)
  close(error([-1, 1]), 0.7358, 5e-5)
  close(error(gaussNodes(2)), 0.0077, 5e-5)
  close(error([-1, 0, 1]), 0.0117, 5e-5)
})

test("el interpolador pasa por los puntos y su integral es el valor de la fórmula", () => {
  const nodes = [-0.9, 0.2, 0.7]
  const values = nodes.map(Math.cos)
  nodes.forEach((node, i) => close(interpolate(nodes, values, node), values[i]))
  const cells = 2000
  const area = Array.from({ length: cells }, (_, i) => (interpolate(nodes, values, -1 + (2 * i + 1) / cells) * 2) / cells).reduce((a, b) => a + b)
  close(area, applyWeights(nodes, interpolatoryWeights(nodes), Math.cos), 1e-6)
})

test("los nodos no se adelantan, no salen del intervalo y encajan en Gauss", () => {
  assert.deepEqual(moveNode([-0.5, 0.5], 0, 3), [0.5 - MIN_GAP, 0.5])
  assert.deepEqual(moveNode([-0.5, 0.5], 1, 3), [-0.5, 1])
  close(moveNode([-0.5, 0.5], 1, 0.57)[1], 1 / Math.sqrt(3), 1e-12)
})

test("cada extremo fijado cuesta un grado, y los nodos libres dan un polinomio ortogonal", () => {
  for (let n = 2; n <= 6; n++) {
    for (const [left, right] of [[false, false], [true, false], [false, true], [true, true]]) {
      const { rule, free, degree: expected } = prescribedRule(n, left, right)
      const nodes = rule.map((node) => node.x)
      const errors = monomialErrors(nodes, rule.map((node) => node.weight), expected + 1)
      assert.equal(degreeFrom(errors), expected)
      assert.equal(expected, 2 * n - 1 - Number(left) - Number(right))
      assert.ok(errors[expected + 1] > EXACT_TOLERANCE)
      assert.ok(rule.every((node) => node.weight > 0) && free.every((x) => Math.abs(x) < 1))
      free.forEach((x) => close(monicFrom(free, x), 0))
    }
  }
})

test("Newton-Cotes: con 8 y 10 nodos no hay pesos negativos, con 9 y desde 11 sí", () => {
  const negative = (n: number) => unitRule("newton-cotes", n).some((node) => node.weight < 0)
  assert.deepEqual([7, 8, 9, 10, 11, 12, 13, 14, 15].map(negative), [false, false, true, false, true, true, true, true, true])
  assert.ok(Array.from({ length: 14 }, (_, i) => unitRule("gauss", i + 2)).every((rule) => rule.every((node) => node.weight > 0)))
})

test("el ruido no pasa de K·δ y es el mismo con la misma semilla", () => {
  const rule = unitRule("newton-cotes", 13)
  const bound = 0.01 * rule.reduce((sum, node) => sum + Math.abs(node.weight), 0)
  const results = noisyResults(rule, 0.01, 200, 7)
  assert.ok(results.every((value) => Math.abs(value) <= bound))
  assert.deepEqual(results, noisyResults(rule, 0.01, 200, 7))
  assert.ok(Math.max(...results.map(Math.abs)) > 3 * Math.max(...noisyResults(unitRule("gauss", 13), 0.01, 200, 7).map(Math.abs)))
})
