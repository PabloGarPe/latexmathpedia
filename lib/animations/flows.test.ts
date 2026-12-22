import assert from "node:assert/strict"
import { test } from "node:test"
import { area, compact, CONJUGATIONS, envelope, ESCAPES, exitOf, flow, forced, lagrangeConstant, logistic, matrixWith, oscillation, planarType, rotation, separationBound, snapToBorder, spring, springRoots, square, squareInterval, straighten, straightens, takeOff, type Field, type Vec } from "./flows.ts"

const close = (actual: number, expected: number, tolerance = 1e-6) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`)
const slope = (f: (t: number) => number, t: number, h = 1e-4) => (f(t + h) - f(t - h)) / (2 * h)
const second = (f: (t: number) => number, t: number, h = 1e-3) => (f(t + h) - 2 * f(t) + f(t - h)) / (h * h)

test("el flujo: silla exacta, ψ(t+s) = ψ(s)∘ψ(t), conserva el área si la divergencia es 0 y avisa si se escapa", () => {
  const saddle: Field = (x, y) => [x, -y]
  const pendulum: Field = (x, y) => [y, -Math.sin(x)]
  const [x, y] = flow(saddle, [0.7, 1.2], 1.5)
  close(x, 0.7 * Math.exp(1.5))
  close(y, 1.2 * Math.exp(-1.5))
  const [once, twice] = [flow(pendulum, [1, 0.4], 3), flow(pendulum, flow(pendulum, [1, 0.4], 1.2), 1.8)]
  close(once[0], twice[0])
  close(once[1], twice[1])
  const circle = Array.from({ length: 400 }, (_, i): Vec => [1 + 0.4 * Math.cos((i * Math.PI) / 200), 0.4 * Math.sin((i * Math.PI) / 200)])
  const points = (t: number) => circle.map((p) => flow(pendulum, p, t)).map(([a, b]) => ({ x: a, y: b }))
  close(area(points(5)), area(points(0)), 1e-3)
  assert.ok(Number.isNaN(flow((a) => [a * a, 0], [1, 0], 2)[0]))
})

test("las fórmulas cumplen su ecuación", () => {
  for (const [t0, x0] of [[0.5, 1.2], [-1, -0.7]]) {
    close(square(t0, t0, x0), x0)
    close(slope((t) => square(t, t0, x0), t0 + 0.2), square(t0 + 0.2, t0, x0) ** 2, 1e-5)
    assert.equal(Math.abs(square(squareInterval(t0, x0)[x0 > 0 ? 1 : 0] - Math.sign(x0) * 1e-9, t0, x0)) > 1e7, true)
  }
  const fields = [(t: number, x: number) => -t / x, (_: number, x: number) => x * x, (_: number, x: number) => -x / 2]
  ESCAPES.forEach(({ solution }, i) => close(slope(solution, 0.9), fields[i](0.9, solution(0.9)), 1e-5))
  close(slope(logistic, 0.8), (logistic(0.8) * (3 - logistic(0.8))) / 2, 1e-6)
  close(slope((t) => takeOff(t, 1), 3), Math.cbrt(takeOff(3, 1)) ** 2, 1e-6)
})

test("toda solución que no llega al final sale de cada compacto antes de morir", () => {
  for (const escape of ESCAPES)
    for (const size of [0.3, 0.5, 0.7, 0.9, 0.97]) {
      const [exit, box] = [exitOf(escape, size), compact(size)]
      assert.ok(exit.t < escape.end && exit.t <= box.t + 1e-9)
      close(escape.solution(exit.t), exit.x, 1e-6)
    }
  assert.deepEqual(ESCAPES.map((escape) => exitOf(escape, 0.95).side), ["abajo", "arriba", "derecha"])
})

test("desigualdad fundamental: exacta en x′ = x y en x′ = x + δ, holgada en x′ = −x", () => {
  const t = 1.3
  close(Math.abs(0.4 - 0.9) * Math.exp(t), separationBound(0.5, 0, t))
  const [phi, perturbed] = [0.4 * Math.exp(t), (0.4 + 0.2) * Math.exp(t) - 0.2]
  close(perturbed - phi, separationBound(0, 0.2, t))
  assert.ok(0.5 * Math.exp(-t) < separationBound(0.5, 0, t) / 10)
})

test("el mapa traza-determinante", () => {
  const cases: [number, number, string][] = [[-3, 1, "Nodo atractor"], [3, 1, "Nodo repulsor"], [0, -1, "Silla"], [-1, 2, "Foco atractor"], [0, 2, "Centro"], [-2, 1, "Nodo de transición atractor"], [1, 0, "Recta de puntos singulares"], [0, 0, "Rectas paralelas"]]
  for (const [trace, det, name] of cases) {
    assert.equal(planarType(trace, det).name, name)
    const a = matrixWith(trace, det)
    close(a[0][0] + a[1][1], trace)
    close(a[0][0] * a[1][1] - a[0][1] * a[1][0], det)
  }
  assert.deepEqual(snapToBorder(0.1, 2), [0, 2])
  assert.deepEqual(snapToBorder(2, 1.05), [2, 1])
  assert.deepEqual(snapToBorder(2, 2), [2, 2])
})

test("el muelle y el empujón cumplen su ecuación, y la envolvente la cubre", () => {
  for (const alpha of [0, 0.5, 2, 3]) {
    const x = spring(alpha, 1)
    close(second(x, 1.7) + alpha * slope(x, 1.7) + x(1.7), 0, 1e-4)
    for (const { re, im } of springRoots(alpha, 1)) {
      close(re * re - im * im + alpha * re + 1, 0)
      close(2 * re * im + alpha * im, 0)
    }
  }
  for (const alpha of [0.6, 1, 1.35]) {
    const x = forced(alpha, 1, 0.3)
    close(second(x, 4.2) + x(4.2), 0.3 * Math.cos(alpha * 4.2), 1e-4)
    close(x(0), 0)
    for (let t = 0; t < 40; t += 0.13) assert.ok(Math.abs(x(t)) <= envelope(alpha, 1, 0.3)(t) + 1e-9)
  }
})

test("Sturm: los ceros se alternan, y con más q hay uno entre cada dos", () => {
  close(oscillation(() => 4, 0, 1, 10).zeros[3], (3 * Math.PI) / 2, 1e-4)
  const q = (t: number) => 1 + Math.sin(t) ** 2
  const [a, b] = [oscillation(q, 1, 0, 20).zeros, oscillation(q, Math.cos(1), Math.sin(1), 20).zeros]
  for (let i = 0; i + 1 < a.length; i++) assert.equal(b.filter((zero) => zero > a[i] && zero < a[i + 1]).length, 1)
  const slow = oscillation(() => 1, 0, 1, 20).zeros
  for (let i = 0; i + 1 < slow.length; i++) assert.ok(a.some((zero) => zero > slow[i] && zero < slow[i + 1]))
})

test("h lleva cada solución a otra, al mismo ritmo", () => {
  for (const { h, from, to } of CONJUGATIONS)
    for (const p of [[1.2, 0.3], [-0.5, 1.4], [0.2, -0.9]] as Vec[])
      for (const t of [0.4, 1.1, 2]) {
        const [left, right] = [h(from(p, t)), to(h(p), t)]
        close(left[0], right[0])
        close(left[1], right[1])
      }
})

test("enderezar: en u = 0 es la órbita y en u = 1 son rectas paralelas a f(p)", () => {
  const field: Field = (x, y) => [x * x - 1, x + 0 * y]
  const p: Vec = [0.3, 0.2]
  assert.deepEqual(straighten(field, p, 0, 0, 0), p)
  const [a, b] = [straighten(field, p, -0.4, 0.3, 1), straighten(field, p, 0.5, 0.3, 1)]
  const [fx, fy] = field(...p)
  close((b[0] - a[0]) * fy - (b[1] - a[1]) * fx, 0)
})

test("el entorno se endereza si es pequeño y nunca en un punto singular", () => {
  const saddle: Field = (x, y) => [x, -y]
  assert.equal(straightens(saddle, [0.2, 0.1], 0.2), true)
  assert.equal(straightens(saddle, [0.2, 0.1], 0.5), false)
  assert.equal(straightens(saddle, [0, 0], 0.1), false)
})

test("Lagrange: la constante que depende de t da la solución de la ecuación completa", () => {
  const start: Vec = [0.7, -0.4]
  const x = (i: number) => (t: number) => rotation(lagrangeConstant(start, t), t)[i]
  close(x(0)(0), 0.7)
  close(x(1)(0), -0.4)
  close(slope(x(0), 1.9), x(1)(1.9))
  close(slope(x(1), 1.9), 1 - x(0)(1.9))
})
