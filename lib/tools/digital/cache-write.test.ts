import { test } from "node:test"
import assert from "node:assert/strict"
import { averageTime, simulateCacheWrite } from "./cache-write.ts"
import { simulateCache, type CacheConfig } from "./cache.ts"

// Ejemplo de los apuntes: 8 líneas de 4 bytes, correspondencia directa (32 B), direcciones de 8 bits.
const direct: CacheConfig = { addressBits: 8, cacheBytes: 32, blockBytes: 4, ways: 1, policy: "lru" }
const W = { policy: "back", allocate: true } as const

test("solo lecturas: mismos aciertos que el simulador de lecturas", () => {
  const addresses = [0x4e, 0x4f, 0xce, 0x4e, 0x10, 0x14, 0x4e]
  const a = simulateCache(direct, addresses)!
  const b = simulateCacheWrite(direct, addresses.map((address) => ({ address, write: false })), W)!
  assert.equal(b.hits, a.hits)
  assert.deepEqual(b.accesses.map((x) => x.hit), a.accesses.map((x) => x.hit))
  assert.equal(b.blockReads, a.misses)
})

test("diferida (apuntes): 4Dh escribe FFh con acierto y deja el bloque sucio; leer EEh expulsa 4Ch y lo escribe", () => {
  const r = simulateCacheWrite(direct, [{ address: 0x4c, write: false }, { address: 0x4d, write: true }, { address: 0xee, write: false }], W)!
  assert.equal(r.accesses[1].hit, true)
  assert.equal(r.accesses[1].dirtyAfter, true)
  assert.deepEqual(r.accesses[2].evicted, { tag: 0b010, dirty: true })
  assert.equal(r.blockWrites, 1)
  assert.equal(r.blockReads, 2)
})

test("directa: cada escritura va a memoria; sin asignación el fallo no trae el bloque", () => {
  const through = simulateCacheWrite(direct, [{ address: 0x10, write: true }, { address: 0x10, write: false }, { address: 0x10, write: true }], { policy: "through", allocate: false })!
  assert.deepEqual(through.accesses.map((a) => a.hit), [false, false, true])
  assert.equal(through.wordWrites, 2 + 0)
  assert.equal(through.blockReads, 1)
  const withAllocate = simulateCacheWrite(direct, [{ address: 0x10, write: true }, { address: 0x10, write: true }], { policy: "through", allocate: true })!
  assert.equal(withAllocate.blockReads, 1)
  assert.equal(withAllocate.wordWrites, 2)
})

test("tiempo medio", () => {
  const t = averageTime(10, 4, 1, 50)
  assert.equal(t.total, 210)
  assert.equal(t.average, 21)
})
