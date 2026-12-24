import assert from "node:assert/strict"
import { test } from "node:test"
import { circleOn, flatArea, globe, inflation, mercatorLat, mercatorY, moveShape, PROJECTIONS, realArea, roundTriangle, shortWay, type Spot } from "./maps.ts"
import { LAND, SHAPES } from "./world.ts"

const near = (a: number, b: number, tolerance: number) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ${b}`)
test("los contornos tienen el tamaño de verdad", () => {
  const known = { groenlandia: 2_166_000, espana: 506_000, finlandia: 338_000, madagascar: 587_000 }
  for (const [name, area] of Object.entries(known)) near(realArea(SHAPES[name as keyof typeof SHAPES]) / area, 1, 0.06)
  const africa = LAND.map(realArea).sort((a, b) => b - a)
  assert.ok(africa[0] > 80e6)
  assert.ok(LAND.flat().every(([lon, lat]) => Math.abs(lon) <= 191 && Math.abs(lat) <= 90))
})
test("mover una forma por la esfera no cambia su tamaño y en Mercator sí", () => {
  const home: Spot = [-41, 74]
  const moved = moveShape(SHAPES.groenlandia, home, [20, 0])
  near(realArea(moved) / realArea(SHAPES.groenlandia), 1, 0.02)
  near(inflation(moved), 1, 0.06)
  assert.ok(inflation(SHAPES.groenlandia) > 9)
  moveShape(SHAPES.groenlandia, home, home).forEach(([lon, lat], i) => { near(lon, SHAPES.groenlandia[i][0], 1e-6); near(lat, SHAPES.groenlandia[i][1], 1e-6) })
  near(mercatorLat(mercatorY(63)), 63, 1e-9)
})
test("cada mapa conserva lo que dice", () => {
  const spots: Spot[] = [[0, 0], [60, 40], [-120, 65], [100, -40]]
  const areas = spots.map((spot) => flatArea(circleOn(spot, 4, 90).map(PROJECTIONS.areas)))
  areas.forEach((area) => near(area / areas[0], 1, 0.002))
  for (const spot of spots) {
    // Mercator: un círculo pequeño sigue siendo un círculo, igual de ancho que de alto.
    const ring = circleOn(spot, 0.5, 72).map(PROJECTIONS.mercator)
    const size = (k: 0 | 1) => Math.max(...ring.map((p) => p[k])) - Math.min(...ring.map((p) => p[k]))
    near(size(0) / size(1), 1, 0.01)
    near(flatArea(ring) / flatArea(circleOn([0, 0], 0.5, 72).map(PROJECTIONS.mercator)), 1 / Math.cos((spot[1] * Math.PI) / 180) ** 2, 0.02)
  }
  near(PROJECTIONS.areas([180, 0])[0], Math.PI, 1e-9)
})
test("los ángulos de un triángulo en la esfera suman de más", () => {
  near(roundTriangle(90).angle, 90, 1e-9)
  near(roundTriangle(2).angle, 60, 0.02)
  const { corners } = roundTriangle(70)
  const sides = [0, 1, 2].map((i) => { const [p, q] = [globe(corners[i]), globe(corners[(i + 1) % 3])]; return Math.acos(p.x * q.x + p.y * q.y + p.z * q.z) * 180 / Math.PI })
  sides.forEach((side) => near(side, 70, 1e-6))
  const way = shortWay(corners[0], corners[1])
  way.at(-1)!.forEach((value, i) => near(value, corners[1][i], 1e-6))
})
