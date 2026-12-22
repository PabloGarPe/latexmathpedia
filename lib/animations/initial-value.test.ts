import assert from "node:assert/strict"
import { test } from "node:test"
import { solutionThrough } from "../tools/numeric/isoclines.ts"
import { blowUp, branch, CONE_EXAMPLES, FIELD_EXAMPLES, methodSteps, outsideCone, pendulumEnergy, pendulumStep, sineFlow, STEP_END, stepField, stepSolution, type Rule } from "./initial-value.ts"

const close = (actual: number, expected: number, tolerance: number) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`)
const slope = (y: (t: number) => number, t: number) => (y(t + 1e-5) - y(t - 1e-5)) / 2e-5

test("y' = t + y: la curva que pasa por un punto es C·eᵗ − t − 1", () => {
  const window = { t: [-2.2, 2.2] as [number, number], y: [-2.2, 2.2] as [number, number] }
  for (const { x, y } of solutionThrough(FIELD_EXAMPLES[0].f, 0, 0.5, window)) close(y, 1.5 * Math.exp(x) - x - 1, 1e-6)
})

test("el péndulo conserva la energía y para ángulos pequeños es el coseno", () => {
  let state = { angle: 2.8, speed: 0 }
  const energy = pendulumEnergy(state)
  for (let i = 0; i < 5000; i++) state = pendulumStep(state, 0.01)
  close(pendulumEnergy(state), energy, 1e-6)
  let small = { angle: 0.01, speed: 0 }
  for (let i = 0; i < 300; i++) small = pendulumStep(small, 0.01)
  close(small.angle, 0.01 * Math.cos(3), 1e-6)
})

test("cada área es lo que sube el método, y el orden es 1, 1 y 2", () => {
  const order: Record<Rule, number> = { izquierda: 1, derecha: 1, trapecio: 2 }
  for (const rule of ["izquierda", "derecha", "trapecio"] as const) {
    for (const { h, from, to, left, right } of methodSteps(rule, 4)) close(to - from, (h * (left + right)) / 2, 1e-12)
    const error = (count: number) => Math.abs(methodSteps(rule, count).at(-1)!.to - stepSolution(STEP_END))
    close(Math.log2(error(200) / error(400)), order[rule], 0.05)
  }
  close(slope(stepSolution, 0.7), stepField(stepSolution(0.7)), 1e-8)
})

test("el cono: el seno nunca se sale con L = 1; y² y √|y| se salen con cualquier L", () => {
  const [sine, square, root] = CONE_EXAMPLES.map((example) => example.f)
  for (let at = -6; at <= 6; at += 0.37) for (let y = -6; y <= 6; y += 0.11) assert.equal(outsideCone(sine, at, 1, y), false)
  for (const L of [1, 5, 50]) {
    assert.ok(outsideCone(square, L, L, L + 1))
    assert.ok(outsideCone(root, 0, L, 1 / (4 * L * L)))
  }
})

test("√|y| tiene una solución por cada instante de despegue, y la de y² explota en 1/η", () => {
  for (const c of [0, 1, 2.5]) for (const t of [0.5, 1.7, 3]) close(slope((s) => branch(s, c), t), Math.sqrt(branch(t, c)), 1e-5)
  close(slope((t) => blowUp(t, 0.5), 1), blowUp(1, 0.5) ** 2, 1e-6)
  assert.equal(blowUp(2, 0.5), Infinity)
  for (const eta of [-1.5, 0.4, 2.6]) {
    close(sineFlow(0, eta), eta, 1e-12)
    close(slope((t) => sineFlow(t, eta), 1.3), Math.sin(sineFlow(1.3, eta)), 1e-8)
  }
})
