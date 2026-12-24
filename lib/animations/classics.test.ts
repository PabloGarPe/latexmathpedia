import assert from "node:assert/strict"
import test from "node:test"
import { area, bellFit, BOARD, CELLS, cardMistakes, dropBalls, firstTouch, fourTriangles, HILL, holes, isDark, mostDominoes, PEGS, pile, SIDE, squaresOnSides, touching, wild, wildBranch, wildCrossings, wildNear } from "./classics.ts"

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`)

test("los triángulos resbalan sin cambiar y los huecos miden lo mismo", () => {
  for (const a of [1.5, 3, 4.2, 5.5]) {
    const { tilted, straight } = holes(a)
    close(area(tilted), a * a + (SIDE - a) ** 2)
    close(straight.reduce((sum, square) => sum + area(square), 0), area(tilted))
    for (const t of [0, 0.2, 0.5, 0.8, 1]) {
      const triangles = fourTriangles(a, t)
      for (const triangle of triangles) {
        close(area(triangle), (a * (SIDE - a)) / 2)
        for (const value of triangle.flat()) assert.ok(value >= -1e-9 && value <= SIDE + 1e-9)
      }
    }
    // Al acabar, los triángulos caen fuera de los dos cuadrados: ningún centro está dentro.
    for (const triangle of fourTriangles(a, 1)) {
      const [x, y] = [0, 1].map((k) => triangle.reduce((sum, point) => sum + point[k], 0) / 3)
      assert.ok((x < a && y < SIDE - a) || (x > a && y > SIDE - a))
    }
  }
})

test("cuadrados sobre los lados: solo cuadran con el ángulo recto", () => {
  const at = (degrees: number) => squaresOnSides(degrees)
  close(at(90).longArea, 25)
  assert.deepEqual(at(90).short.map((square) => Math.round(area(square))), [9, 16])
  assert.ok(at(60).longArea < 25 && at(120).longArea > 25)
  close(at(60).longArea, 13)
})

test("la recta que sube toca donde la pendiente es la suya", () => {
  const [low, high] = [HILL.slope(HILL.from), HILL.slope(HILL.to)]
  for (let k = 1; k < 20; k++) {
    const slope = low + ((high - low) * k) / 20
    const { x, intercept } = firstTouch(slope)
    assert.ok(x > HILL.from && x < HILL.to)
    close(HILL.slope(x), slope, 1e-5)
    for (let i = 0; i <= 100; i++) assert.ok(HILL.f((4 * i) / 100) >= slope * ((4 * i) / 100) + intercept - 1e-9)
  }
})

test("la derivada que no se calma pasa por todas las alturas en cualquier ventana", () => {
  close(wild(0.3), (((0.3 + 1e-6) ** 2) * Math.sin(1 / (0.3 + 1e-6)) - (0.3 - 1e-6) ** 2 * Math.sin(1 / (0.3 - 1e-6))) / 2e-6, 1e-4)
  for (const window of [0.25, 0.025, 0.0025]) for (const height of [-0.9, 0, 0.9]) {
    const branch = wildBranch(window, wildNear(window))
    assert.ok(wildCrossings(branch, height).length >= 2, `${window} ${height}`)
    for (const x of wildCrossings(branch, height)) assert.ok(x > 0 && x <= window)
  }
})

test("tablero: caben 30 fichas y sobran dos casillas del mismo color", () => {
  const dominoes = mostDominoes()
  const used = new Set(dominoes.flat())
  assert.equal(CELLS.length, BOARD * BOARD - 2)
  assert.equal(dominoes.length, 30)
  assert.equal(used.size, 60)
  for (const [a, b] of dominoes) assert.ok(touching(a, b) && CELLS.includes(a) && CELLS.includes(b))
  const rest = CELLS.filter((cell) => !used.has(cell))
  assert.equal(rest.length, 2)
  assert.equal(isDark(rest[0]), isDark(rest[1]))
  assert.ok(!touching(0, 9) && !touching(7, 8))
})

test("cartas", () => {
  assert.deepEqual(cardMistakes([true, false, false, true]), { missing: [], extra: [] })
  assert.deepEqual(cardMistakes([true, false, true, false]), { missing: [3], extra: [2] })
})

test("Galton: lo que cae se parece a la binomial", () => {
  const balls = dropBalls(0.5)
  const bins = pile(balls, balls.length)
  assert.equal(bins.length, PEGS + 1)
  assert.equal(bins.reduce((a, b) => a + b, 0), balls.length)
  close(bins.reduce((sum, count, k) => sum + count * k, 0) / balls.length, 6, 0.35)
  assert.deepEqual(pile(balls, 0), Array(13).fill(0))
})

test("la campana se ajusta al subir n, y antes con media barra", () => {
  const fit = bellFit(100, 0.4)
  close(fit.bars.reduce((a, b) => a + b, 0), 1, 1e-10)
  close(fit.sd, Math.sqrt(24))
  assert.ok(fit.corrected < 0.005 && fit.plain > 0.03)
  assert.ok(bellFit(100, 0.02).corrected > 0.04)
  for (const n of [10, 40]) assert.ok(bellFit(n * 4, 0.3).corrected < bellFit(n, 0.3).corrected)
})
