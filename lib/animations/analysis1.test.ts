import assert from "node:assert/strict"
import { test } from "node:test"
import { area, cell, CROSSINGS, curvature, CUTS, directional, eigen, errorOverDistance, heading, heightsAt, HILL, landing, magnified, MAPS, quadratic, quadraticLevel, roll, shapeOf, solveY, VALLEYS, widestX, ZOOMED, type CrossId, type CutId, type Field, type Hessian, type MapId, type ValleyId, type Vec } from "./analysis1.ts"

const near = (value: number, expected: number, tolerance = 1e-9) => assert.ok(Math.abs(value - expected) <= tolerance, `${value} no es ${expected}`)
const slopes = (f: Field, x: number, y: number, h = 1e-5): Vec => [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)]
const POINTS: Vec[] = [[0.3, -0.4], [-0.7, 0.2], [0.9, 0.6]]

test("al acercarse, el error entre la distancia se va a 0 solo en la superficie lisa", () => {
  const { f, slope } = ZOOMED.lisa
  slopes(f, 0, 0).forEach((value, i) => near(slope[i], value, 1e-9))
  assert.ok(errorOverDistance(f, slope, 1) > 0.3)
  assert.ok(errorOverDistance(f, slope, 1 / 32) < 0.03)
  for (const id of ["pliegue", "pico"] as const) {
    near(ZOOMED[id].f(0, 0), 0)
    assert.ok(errorOverDistance(ZOOMED[id].f, ZOOMED[id].slope, 1 / 1024) > 0.8)
  }
  // Ningún plano salva el pico: siempre queda al menos ese error.
  for (let a = -1; a <= 1; a += 0.25) for (let b = -1; b <= 1; b += 0.25) assert.ok(errorOverDistance(ZOOMED.pico.f, [a, b], 1e-4) > 0.94)
  near(magnified(f, 4)(0.8, -0.4), 4 * f(0.2, -0.1))
})

test("las derivadas según una dirección son las del plano solo si la función es diferenciable", () => {
  const plane = (id: CutId, degrees: number) => { const [u, v] = heading(degrees); return CUTS[id].plane[0] * u + CUTS[id].plane[1] * v }
  for (const degrees of [0, 30, 90, 135, 170]) near(directional("lisa", degrees)!, plane("lisa", degrees), 1e-6)
  for (const degrees of [0, 90, 180]) near(directional("enganosa", degrees)!, 0)
  near(directional("enganosa", 45)!, Math.SQRT1_2, 1e-9)
  near(directional("enganosa", 135)!, Math.SQRT1_2, 1e-9)
  // El ejemplo de los apuntes: parciales 0 y ninguna otra.
  assert.deepEqual([0, 90, 180].map((degrees) => directional("cruz", degrees)), [0, 0, 0])
  assert.equal(directional("cruz", 45), null)
})

test("los gradientes son las derivadas y se anulan en los puntos críticos", () => {
  for (const { f, gradient } of [HILL, ...Object.values(VALLEYS)]) for (const [x, y] of POINTS) slopes(f, x, y).forEach((value, i) => near(gradient(x, y)[i], value, 1e-7))
  for (const { gradient, minima, saddles } of Object.values(VALLEYS)) for (const [x, y] of [...minima, ...saddles]) near(Math.hypot(...gradient(x, y)), 0)
})

test("los valores propios son la mayor y la menor curvatura, en direcciones perpendiculares", () => {
  const forms: Hessian[] = [{ a: 6, b: -3, c: 6 }, { a: 16, b: -4, c: 2 }, { a: 2, b: 4, c: 2 }, { a: -1, b: 0.3, c: 0.5 }]
  for (const form of forms) {
    const { high, low, angle } = eigen(form)
    near(high + low, form.a + form.c)
    near(high * low, form.a * form.c - form.b ** 2, 1e-9)
    near(curvature(form, angle), high)
    near(curvature(form, angle + 90), low)
    for (let degrees = 0; degrees < 180; degrees += 7) assert.ok(curvature(form, degrees) <= high + 1e-9 && curvature(form, degrees) >= low - 1e-9)
    for (const height of [0.4, 1, -0.7]) for (const { x, y } of quadraticLevel(form, height).flat()) near(quadratic(form, x, y) / 2, height, 1e-6)
  }
  // Las hessianas de los apuntes.
  assert.deepEqual([eigen(forms[0]).high, eigen(forms[0]).low, eigen(forms[0]).angle], [9, 3, 135])
  near(eigen(forms[1]).high, 9 + Math.sqrt(65))
})

test("las hessianas de las funciones de los apuntes son las que se dibujan", () => {
  const hessian = (id: ValleyId, x: number, y: number) => {
    const h = 1e-5
    const { gradient } = VALLEYS[id]
    const [right, left, up, down] = [gradient(x + h, y), gradient(x - h, y), gradient(x, y + h), gradient(x, y - h)]
    return [(right[0] - left[0]) / (2 * h), (up[0] - down[0]) / (2 * h), (right[1] - left[1]) / (2 * h), (up[1] - down[1]) / (2 * h)]
  }
  hessian("sinpuerto", 1, 0).forEach((value, i) => near(value, [16, -4, -4, 2][i], 1e-6))
  hessian("escape", 1, 0).forEach((value, i) => near(value, [6, -3, -3, 6][i], 1e-6))
})

test("cada forma cuadrática tiene su nombre, también en la frontera", () => {
  const cases: [number, number, number, string][] = [[1, 0, 0.6, "cuenco"], [-1, 0.2, -0.6, "cumbre"], [0.8, 0, -0.8, "silla"], [0, 0.5, 0, "silla"], [0.8, 0.4, 0.2, "canal"], [-0.8, 0.4, -0.2, "lomo"], [0, 0, 0, "llano"]]
  for (const [a, b, c, name] of cases) assert.equal(shapeOf({ a, b, c }), name)
})

test("las canicas bajan siempre y acaban en un mínimo o se escapan", () => {
  for (const id of ["puerto", "sinpuerto", "escape"] as const) {
    const valley = VALLEYS[id]
    for (const start of [[1.6, 0.7], [-1.4, -0.6], [0.4, -0.9]] as Vec[]) {
      const path = roll(valley, start)
      for (let i = 1; i < path.length; i++) assert.ok(valley.f(...path[i]) <= valley.f(...path[i - 1]) + 1e-3, `${id} sube en ${path[i]}`)
    }
  }
  assert.equal(landing(VALLEYS.puerto, roll(VALLEYS.puerto, [-0.3, 0.8])), 0)
  assert.equal(landing(VALLEYS.sinpuerto, roll(VALLEYS.sinpuerto, [0.4, 0.8])), 1)
  assert.equal(landing(VALLEYS.escape, roll(VALLEYS.escape, [1.8, 0.4])), 0)
  assert.equal(landing(VALLEYS.escape, roll(VALLEYS.escape, [-1.2, 0])), -1)
  // El mínimo local de los apuntes no es global.
  assert.ok(VALLEYS.escape.f(-3, 0) < VALLEYS.escape.f(1, 0))
})

test("alrededor de cada punto de la circunferencia hay ventana, menos en (±1, 0)", () => {
  assert.deepEqual([heightsAt(0.6, 0.8, 0.3), heightsAt(0.9, 0, 0.5), heightsAt(1.1, 0, 0.5)], [1, 2, 0])
  for (let degrees = 5; degrees < 360; degrees += 5) {
    if (degrees === 180) continue
    const at = heading(degrees)
    for (const h of [0.1, 0.3, 0.6]) assert.ok(widestX(at, Math.min(h, Math.abs(at[1])), 1e-4) > 0, `${degrees}° con h = ${h}`)
  }
  assert.equal(widestX(heading(5), 0.3), 0)
  for (const a of [1, -1]) for (const h of [0.6, 0.3, 0.01]) assert.equal(widestX([a, 0], h), 0)
})

test("si F cambia de signo entre los bordes, hay una y, y la pendiente es la de la fórmula", () => {
  for (const [id, x] of [["circulo", 0.6], ["quinto", 1.3], ["quinto", -2]] as [CrossId, number][]) {
    const y = solveY(id, x)!
    near(CROSSINGS[id].F(x, y), 0, 1e-12)
    near((solveY(id, x + 1e-5)! - solveY(id, x - 1e-5)!) / 2e-5, -CROSSINGS[id].Fx(x, y) / CROSSINGS[id].Fy(x, y), 1e-6)
  }
  near(solveY("circulo", 0.6)!, 0.8, 1e-12)
  near(solveY("quinto", 2)!, 1, 1e-12)
  assert.equal(solveY("circulo", 1.05), null)
  for (let x = CROSSINGS.quinto.x[0]; x <= CROSSINGS.quinto.x[1]; x += 0.1) assert.notEqual(solveY("quinto", x), null)
})

test("el jacobiano es el cambio de área y los gemelos caen en el mismo sitio", () => {
  for (const id of ["pliegue", "vuelta"] as MapId[]) {
    const { F, det, twin, safe } = MAPS[id]
    for (const p of POINTS) {
      near(area(cell(p, 1e-3).map((q) => F(...q))) / 1e-6, det(...p), 1e-3)
      F(...twin(...p)).forEach((value, i) => near(value, F(...p)[i], 1e-12))
      assert.ok(Math.hypot(twin(...p)[0] - p[0], twin(...p)[1] - p[1]) >= safe(...p))
    }
  }
  near(area(cell([0.2, 0.1], 0.5)), 0.25)
})
