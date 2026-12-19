import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { parsePageTable, parseReferences, simulatePages, translate } from "./paging.ts"

const SILBERSCHATZ = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1]
const BELADY = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]

// Cifras publicadas en «Operating System Concepts» (cadena de 20 referencias y 3 marcos) y la anomalía de Belady.
describe("reemplazo de páginas", () => {
  test("FIFO, LRU y óptimo con 3 marcos: 15, 12 y 9 fallos", () => {
    assert.equal(simulatePages(SILBERSCHATZ, 3, "fifo").faults, 15)
    assert.equal(simulatePages(SILBERSCHATZ, 3, "lru").faults, 12)
    assert.equal(simulatePages(SILBERSCHATZ, 3, "opt").faults, 9)
  })

  test("anomalía de Belady con FIFO: 9 fallos con 3 marcos y 10 con 4", () => {
    assert.equal(simulatePages(BELADY, 3, "fifo").faults, 9)
    assert.equal(simulatePages(BELADY, 4, "fifo").faults, 10)
  })

  test("los marcos no se desplazan y se ve qué página sale", () => {
    const run = simulatePages([1, 2, 3, 4], 3, "fifo")
    assert.deepEqual(run.steps.map((s) => s.frames), [[1, null, null], [1, 2, null], [1, 2, 3], [4, 2, 3]])
    assert.equal(run.steps[3].evicted, 1)
    assert.equal(run.steps[0].evicted, null)
  })

  test("reloj: la manecilla da la segunda oportunidad", () => {
    const run = simulatePages([1, 2, 3, 1, 4], 3, "clock")
    assert.deepEqual(run.steps[4].frames, [4, 2, 3])
    assert.deepEqual(run.steps[4].useBits, [1, 0, 0])
    assert.equal(run.steps[4].hand, 1)
    assert.equal(run.faults, 4)
  })

  test("reloj sobre la cadena de 20 referencias: entre óptimo y FIFO", () => {
    const faults = simulatePages(SILBERSCHATZ, 3, "clock").faults
    assert.ok(faults >= 9 && faults <= 15, String(faults))
  })

  test("con tantos marcos como páginas distintas solo hay fallos de primer acceso", () => {
    for (const alg of ["fifo", "lru", "opt", "clock"] as const) assert.equal(simulatePages(SILBERSCHATZ, 6, alg).faults, 6, alg)
  })

  test("el óptimo nunca pierde contra los demás", () => {
    for (let frames = 1; frames <= 6; frames++) {
      const opt = simulatePages(SILBERSCHATZ, frames, "opt").faults
      for (const alg of ["fifo", "lru", "clock"] as const) assert.ok(opt <= simulatePages(SILBERSCHATZ, frames, alg).faults)
    }
  })

  test("lectura de referencias", () => {
    assert.deepEqual(parseReferences("1, 2;3  4"), { ok: true, value: [1, 2, 3, 4] })
    for (const bad of ["", "1 a", "-1", "1.5"]) assert.equal(parseReferences(bad).ok, false, bad)
  })
})

describe("traducción de direcciones", () => {
  const table = parsePageTable("0 5\n1 -\n2 9", 4)

  test("página, desplazamiento y dirección física", () => {
    assert.ok(table.ok)
    // Páginas de 1024 bytes: 2100 = 2·1024 + 52 → marco 9 → 9·1024 + 52.
    assert.deepEqual(translate(2100, 1024, table.value), { logical: 2100, page: 2, offset: 52, frame: 9, physical: 9268, status: "ok" })
    assert.equal(translate(5, 1024, table.value).physical, 5 * 1024 + 5)
  })

  test("fallo de página si no está en memoria o no hay entrada", () => {
    assert.ok(table.ok)
    assert.equal(translate(1100, 1024, table.value).status, "fault")
    assert.equal(translate(3500, 1024, table.value).status, "fault")
  })

  test("errores de la tabla", () => {
    for (const bad of ["0", "0 a", "9 1", "0 1\n0 2"]) assert.equal(parsePageTable(bad, 4).ok, false, bad)
  })
})
