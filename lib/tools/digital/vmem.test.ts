import { test } from "node:test"
import assert from "node:assert/strict"
import { effectiveAccessTime, nestedReferences, simulateVMem, validate, viptWithoutAliases, type VMemConfig } from "./vmem.ts"

const base: VMemConfig = { virtualBits: 32, physicalBits: 20, pageBytes: 4096, tlbEntries: 2, policy: "lru" }

test("reparto de bits: 32 virtuales, 4 KiB y 20 físicos = 20 + 12 y 8 + 12", () => {
  const r = simulateVMem(base, [])
  assert.equal(r.offsetBits, 12)
  assert.equal(r.pageBits, 20)
  assert.equal(r.frameBits, 8)
  assert.equal(validate(base), null)
})

test("el ejemplo de los apuntes: página 80001h en el marco 02h da 025ABh", () => {
  const r = simulateVMem(base, [{ address: 0x800015ab, write: false }], new Map([[0x80001, 2]]))
  assert.equal(r.steps[0].physical, 0x025ab)
  assert.equal(r.faults, 0)
})

test("fallos de página con LRU y escritura de la página sucia", () => {
  const config = { ...base, physicalBits: 14 } // 4 marcos de 4 KiB
  const addr = (page: number) => page * 4096
  const seq = [0, 1, 2, 3, 0, 4].map((p, i) => ({ address: addr(p), write: i === 0 }))
  const r = simulateVMem(config, seq)
  assert.equal(r.frames, 4)
  assert.equal(r.faults, 5)
  // Al cargar la 4 se expulsa la 1 (la 0 se tocó después): limpia.
  assert.deepEqual(r.steps[5].evicted, { page: 1, dirty: false })
  const fifo = simulateVMem({ ...config, policy: "fifo" }, seq)
  assert.deepEqual(fifo.steps[5].evicted, { page: 0, dirty: true })
  assert.equal(fifo.writeBacks, 1)
})

test("TLB: acierto en el segundo acceso a la misma página y expulsión LRU", () => {
  const seq = [0, 0, 1, 2, 0].map((p) => ({ address: p * 4096, write: false }))
  const r = simulateVMem(base, seq)
  assert.deepEqual(r.steps.map((s) => s.tlb), ["fallo", "acierto", "fallo", "fallo", "fallo"])
  assert.equal(r.tlbHits, 1)
})

test("tiempo efectivo de acceso, traducción anidada y condición V/P", () => {
  assert.ok(Math.abs(effectiveAccessTime(0.9, 1, 100, 1) - (1 + 0.9 * 100 + 0.1 * 200)) < 1e-9)
  assert.equal(nestedReferences(4, 4), 24)
  assert.equal(nestedReferences(1, 1), 3)
  assert.deepEqual(viptWithoutAliases(4096, 32768, 8), { perWay: 4096, ok: true, minWays: 8 })
  assert.equal(viptWithoutAliases(4096, 32768, 4).ok, false)
})
