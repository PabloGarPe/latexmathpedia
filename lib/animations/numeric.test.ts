import assert from "node:assert/strict"
import { test } from "node:test"
import { cancellation, cobweb, correctDigits, cubic, CUBIC_ROOT, CYCLE, derivativeError, FIXED_POINTS, formulaError, gapAt, nearest, newtonPath, nodalPeak, race, roundingError, rungeFit, tenthSum, toyFloats, wave, waveSlope } from "./numeric.ts"
import { interpolationNodes } from "../tools/numeric/interpolation-extra.ts"

test("la coma flotante de juguete: huecos que se doblan en cada potencia de 2", () => {
  const values = toyFloats(2)
  assert.equal(values.length, 24)
  assert.equal(values.at(-1), 7)
  assert.deepEqual([...values].sort((a, b) => a - b), values)
  assert.deepEqual([0.1, 0.3, 0.6, 1.1, 2.2, 4.5, 7].map((x) => gapAt(values, x)), [0.0625, 0.0625, 0.125, 0.25, 0.5, 1, 1])
  assert.equal(nearest(values, 4.6), 5)
})

test("0,1 + 0,2 cae justo a mitad de camino entre dos números", () => {
  const { a, b, sum, stored, next, gap } = tenthSum()
  const near = (value: number, expected: number) => assert.ok(Math.abs(value - expected) < 0.005, `${value} ${expected}`)
  near(a, 0.555)
  near(b, 1.11)
  near(gap, 5.551)
  near(sum, (stored + next) / 2)
  near(next - stored, gap)
})

test("al restar se pierden cifras y sin restar no", () => {
  const good = [0, 2, 4, 6].map((k) => cancellation(2 * 10 ** k).good)
  assert.deepEqual([...good].sort((x, y) => y - x), good)
  assert.equal(cancellation(2e8).difference, 0)
  for (let k = 0; k <= 8; k++) {
    const { rewritten, exact } = cancellation(2 * 10 ** k)
    assert.ok(Math.abs(rewritten - exact) / exact < 1e-7)
  }
})

test("los cuatro métodos llegan al mismo cero, cada uno a su ritmo", () => {
  assert.ok(Math.abs(cubic(CUBIC_ROOT)) < 1e-14)
  for (const method of ["biseccion", "fijo", "secante", "newton"] as const) assert.ok(Math.abs(race(method, 60)[59] - CUBIC_ROOT) < 1e-14, method)
  const digits = (["biseccion", "fijo", "secante", "newton"] as const).map((method) => correctDigits(race(method, 6)[5]))
  assert.deepEqual([...digits].sort((x, y) => x - y), digits)
})

test("Newton sobre x³ − x: llega, da vueltas o sale disparado", () => {
  assert.deepEqual(newtonPath(CYCLE).end, { kind: "bucle" })
  assert.ok(Math.abs(CYCLE - wave(CYCLE) / waveSlope(CYCLE) + CYCLE) < 1e-15)
  assert.deepEqual(newtonPath(1 / Math.sqrt(3)).end, { kind: "horizontal" })
  assert.equal(newtonPath(1.4).end.kind, "raiz")
  assert.ok(Math.abs(newtonPath(0.58).points[1]) > 20)
  for (let i = -150; i <= 150; i++) assert.equal(newtonPath(i / 100).end.kind, "raiz", String(i))
})

test("la telaraña entra si la pendiente es menor que 1 y sale si es mayor", () => {
  for (const { g, slope, root, start } of FIXED_POINTS) {
    assert.ok(Math.abs(g(root) - root) < 1e-12)
    const h = 1e-6
    assert.ok(Math.abs((g(root + h) - g(root - h)) / (2 * h) - slope(root)) < 1e-6)
    assert.equal(Math.abs(cobweb(g, start, 60).x - root) < 1e-6, Math.abs(slope(root)) < 1)
  }
})

test("Runge: con nodos iguales el error crece y con Chebyshev baja", () => {
  assert.ok(rungeFit("equiespaciados", 21).error > 50 * rungeFit("equiespaciados", 11).error / 2)
  assert.ok(rungeFit("chebyshev", 21).error < 0.02)
  for (let n = 2; n <= 7; n++) assert.ok(Math.abs(nodalPeak(interpolationNodes("chebyshev", -1, 1, n)) - 2 ** (1 - n)) < 1e-4)
})

test("derivar: el error sigue la V de la fórmula y el redondeo", () => {
  for (const id of ["progresiva-2", "centrada-3"] as const) {
    for (const h of [1e-1, 1e-2, 1e-3]) assert.ok(Math.abs(derivativeError(id, h) / formulaError(id, h) - 1) < 0.05)
    for (const h of [1e-11, 1e-12, 1e-13, 1e-14]) assert.ok(derivativeError(id, h) < 2 * roundingError(id, h))
  }
})
