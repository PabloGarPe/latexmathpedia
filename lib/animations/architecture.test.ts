import { test } from "node:test"
import assert from "node:assert/strict"
import { amdahl, idealPipeline } from "../tools/digital/ac-performance.ts"
import { assembly, branch, conflict, finished, hazard, improve, PARTS, SIZE, visit, walk } from "./architecture.ts"

test("cadena: el ciclo es la etapa más lenta y los tiempos, los de los apuntes", () => {
  const { clock, apart, chained } = assembly([20, 10, 5], 5)
  assert.deepEqual([clock, apart.latency, chained.latency], [20, 35, 60])
  const ideal = idealPipeline(3, 5, 20, 35)
  assert.equal(chained.latency + 4 * chained.period, ideal.pipelined)
  assert.equal(apart.items[4][2].end, ideal.sequential)
  assert.equal(assembly([10, 10, 10, 5], 5).clock, 10)
  // Nunca hay dos productos en la misma etapa.
  for (const line of [apart, chained]) for (const stage of [0, 1, 2]) line.items.forEach((item, i) => i > 0 && assert.ok(item[stage].start >= line.items[i - 1][stage].end))
  assert.deepEqual([0, 34, 35, 69, 70, 1000].map((t) => finished(apart, 5, t)), [0, 0, 1, 1, 2, 5])
  assert.deepEqual([59, 60, 80, 140].map((t) => finished(chained, 5, t)), [0, 1, 2, 5])
})

test("cauce: detenciones de los apuntes con y sin reenvío", () => {
  const cost = (["libre", "alu", "carga"] as const).map((id) => [false, true].map((forwarding) => [hazard(id, forwarding).cycles, hazard(id, forwarding).stalls]))
  assert.deepEqual(cost, [[[9, 0], [9, 0]], [[11, 2], [9, 0]], [[11, 2], [10, 1]]])
  assert.deepEqual(hazard("alu", true).route, { from: [0, 3], to: [1, 4] })
  assert.deepEqual(hazard("carga", true).route, { from: [0, 4], to: [1, 5] })
  assert.equal(hazard("alu", false).route, null)
})

test("salto: suponer que no salta sale gratis si se acierta y cuesta lo mismo que esperar si se falla", () => {
  assert.deepEqual([branch(false, false), branch(true, false), branch(false, true), branch(true, true)].map(({ cycles }) => cycles), [12, 9, 9, 9])
  assert.deepEqual(branch(true, true).rows.map(({ discarded }) => discarded), [false, true, true, true, false])
  assert.ok([false, true].every((guess) => branch(guess, true).stalls === 3))
})

test("matriz: cada recorrido visita todo una vez y la tasa de aciertos es la esperada", () => {
  for (const order of ["filas", "columnas"] as const) assert.equal(new Set(Array.from({ length: SIZE * SIZE }, (_, i) => visit(order, i))).size, 64)
  const hits = (order: "filas" | "columnas", lines: number) => walk(order, lines, 63).hits
  assert.deepEqual([hits("filas", 4), hits("columnas", 4), hits("filas", 8), hits("columnas", 8)], [48, 0, 48, 48])
  for (let step = 0; step < 64; step++) {
    const { cached, current } = walk("columnas", 4, step)
    assert.ok(cached.size <= 4 && cached.has(Math.floor(current / 4)))
  }
})

test("conflicto: dos bloques de la misma línea se echan en directa y conviven con dos vías", () => {
  const count = (blocks: number[], ways: number) => conflict(blocks, ways).hits.filter(Boolean).length
  assert.deepEqual([count([3, 11, 3, 11, 3, 11], 1), count([3, 11, 3, 11, 3, 11], 2)], [0, 4])
  assert.deepEqual([count([3, 11, 19, 3, 11, 19], 1), count([3, 11, 19, 3, 11, 19], 2)], [0, 0])
  assert.equal(count([3, 4, 3, 4], 1), 2)
  assert.deepEqual(conflict([3, 11], 1).sets[3], [11])
  assert.deepEqual(conflict([3, 11], 2).sets[3], [3, 11])
})

test("Amdahl: los dos ejemplos de los apuntes y el límite", () => {
  for (const { id, time } of PARTS) for (const speedup of [1, 2, 3, 10]) {
    const reference = amdahl([{ name: id, fraction: time / 100, speedup }])
    assert.ok("speedup" in reference && Math.abs(reference.speedup - improve(id, speedup).speedup) < 1e-12)
  }
  assert.ok(Math.abs(improve("cpu", 3).total - 260 / 3) < 1e-9)
  assert.deepEqual([improve("es", 2).total, improve("cpu", Infinity).total], [80, 80])
})
