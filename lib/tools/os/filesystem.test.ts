import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { compareMethods, indexBlocksFor, inodeAccesses, inodeMaxBytes, inodeZones, pointersPerBlock } from "./filesystem.ts"

// UNIX clásico: 12 punteros directos y uno indirecto simple, doble y triple. Con bloques de 1 KiB y punteros
// de 4 bytes caben 256 punteros por bloque y el máximo es (12 + 256 + 256² + 256³) bloques = 17 247 252 480 bytes.
const unix1k = { blockSize: 1024, pointerSize: 4, direct: 12, diskBlocks: 2 ** 32 }
const unix4k = { blockSize: 4096, pointerSize: 4, direct: 12, diskBlocks: 2 ** 32 }

describe("sistemas de ficheros", () => {
  test("punteros por bloque y tamaño máximo", () => {
    assert.equal(pointersPerBlock(unix1k), 256)
    assert.equal(inodeMaxBytes(unix1k).bytes, 17_247_252_480)
    assert.equal(inodeMaxBytes(unix4k).bytes, (12 + 1024 + 1024 ** 2 + 1024 ** 3) * 4096)
  })

  test("las zonas empiezan donde acaba la anterior", () => {
    const zones = inodeZones(unix1k)
    assert.deepEqual(zones.map((z) => z.first), [0, 12, 268, 65_804])
    assert.deepEqual(zones.map((z) => z.accesses), [1, 2, 3, 4])
  })

  test("accesos a disco según el bloque", () => {
    assert.equal(inodeAccesses(unix1k, 0), 1)
    assert.equal(inodeAccesses(unix1k, 11), 1)
    assert.equal(inodeAccesses(unix1k, 12), 2)
    assert.equal(inodeAccesses(unix1k, 268), 3)
    assert.equal(inodeAccesses(unix1k, 65_804), 4)
    assert.equal(inodeAccesses(unix1k, 17_000_000), null)
  })

  test("bloques de índice de un fichero", () => {
    assert.equal(indexBlocksFor(unix1k, 12), 0)
    assert.equal(indexBlocksFor(unix1k, 13), 1)
    assert.equal(indexBlocksFor(unix1k, 12 + 256), 1)
    // Un bloque más: el indirecto doble (1 bloque) y su primer indirecto (1).
    assert.equal(indexBlocksFor(unix1k, 12 + 256 + 1), 3)
    assert.equal(indexBlocksFor(unix1k, 12 + 256 + 256 * 256), 1 + 1 + 256)
    assert.equal(indexBlocksFor(unix1k, 17_000_000 + 1_000_000), null)
  })

  test("el tamaño de puntero limita lo que se puede numerar", () => {
    const limited = inodeMaxBytes({ blockSize: 1024, pointerSize: 1, direct: 12, diskBlocks: 2 ** 32 })
    assert.equal(limited.blocks, 256)
    assert.equal(limited.limitedBy, "pointer-size")
  })

  test("comparación: byte en el bloque 3 de un fichero de 10 KiB", () => {
    const disk = { blockSize: 1024, pointerSize: 4, direct: 12, diskBlocks: 1000 }
    const rows = Object.fromEntries(compareMethods(disk, 10 * 1024, 3 * 1024 + 5).map((r) => [r.method, r]))
    assert.equal(rows.contiguous.accesses, 1)
    // Enlazada: caben 1020 bytes de datos por bloque; el byte 3077 está en el bloque 3 → 4 accesos.
    assert.equal(rows.linked.accesses, 4)
    assert.equal(rows.linked.dataBlocks, Math.ceil(10240 / 1020))
    assert.equal(rows.fat.accesses, 1)
    assert.equal(rows.fat.extraBlocks, Math.ceil((1000 * 4) / 1024))
    assert.equal(rows.indexed.accesses, 1)
    assert.equal(rows.indexed.extraBlocks, 0)
  })

  test("un byte fuera del fichero no se puede leer", () => {
    const disk = { blockSize: 1024, pointerSize: 4, direct: 12, diskBlocks: 1000 }
    assert.equal(compareMethods(disk, 1000, 5000).every((r) => r.accesses === null), true)
  })
})
