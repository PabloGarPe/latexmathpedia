// Caché con lecturas y escrituras: escritura directa (write-through) o diferida (write-back), con o sin
// asignación en el fallo de escritura, bits de validez y de modificado, y tráfico con la memoria.
// La partición de la dirección y el reemplazo son los de `cache.ts`.

import { cacheLayout, type CacheConfig } from "./cache.ts"

export type WritePolicy = "through" | "back"
export type CacheOp = { address: number; write: boolean }

export type WriteOptions = { policy: WritePolicy; allocate: boolean }

export type WriteAccess = {
  index: number
  address: number
  write: boolean
  set: number
  tag: number
  offset: number
  hit: boolean
  evicted: { tag: number; dirty: boolean } | null
  memory: string // qué pasa con la memoria principal
  dirtyAfter: boolean | null
}

type Line = { tag: number; stamp: number; dirty: boolean }

export function simulateCacheWrite(config: CacheConfig, ops: CacheOp[], options: WriteOptions) {
  const layout = cacheLayout(config)
  if (!layout.ok) return null
  const { sets, offset: offsetBits } = layout.value
  const cache: (Line | null)[][] = Array.from({ length: sets }, () => new Array(config.ways).fill(null))
  const blockBytes = 2 ** offsetBits
  let blockReads = 0
  let blockWrites = 0
  let wordWrites = 0
  const accesses: WriteAccess[] = ops.map((op, index) => {
    const block = Math.floor(op.address / blockBytes)
    const set = block % sets
    const tag = Math.floor(block / sets)
    const lines = cache[set]
    let way = lines.findIndex((line) => line?.tag === tag)
    const hit = way >= 0
    const notes: string[] = []
    let evicted: WriteAccess["evicted"] = null
    if (hit) {
      if (config.policy === "lru") lines[way]!.stamp = index
    } else if (!op.write || options.allocate) {
      way = lines.indexOf(null)
      if (way < 0) {
        way = lines.reduce((oldest, line, i) => (line!.stamp < lines[oldest]!.stamp ? i : oldest), 0)
        evicted = { tag: lines[way]!.tag, dirty: lines[way]!.dirty }
        if (lines[way]!.dirty) {
          blockWrites += 1
          notes.push("escribe el bloque sucio")
        }
      }
      lines[way] = { tag, stamp: index, dirty: false }
      blockReads += 1
      notes.push("lee el bloque")
    } else {
      wordWrites += 1
      notes.push("escribe en memoria sin traer el bloque")
    }
    let dirtyAfter: boolean | null = null
    const line = way >= 0 ? lines[way] : null
    if (op.write && line) {
      if (options.policy === "through") {
        wordWrites += 1
        notes.push("escribe la palabra en memoria")
      } else {
        line.dirty = true
      }
    }
    if (line && options.policy === "back") dirtyAfter = line.dirty
    return { index, address: op.address, write: op.write, set, tag, offset: op.address % blockBytes, hit, evicted, memory: notes.join("; ") || "sin tráfico", dirtyAfter }
  })
  const hits = accesses.filter((a) => a.hit).length
  const dirtyBlocks = cache.flat().filter((l) => l?.dirty).length
  return {
    ...layout.value,
    accesses,
    hits,
    misses: accesses.length - hits,
    blockReads,
    blockWrites,
    wordWrites,
    dirtyBlocks,
    contents: cache.map((lines) => lines.map((l) => (l ? { tag: l.tag, dirty: l.dirty } : null))),
  }
}

// Tiempo medio por acceso: cada acceso paga el de la caché y cada operación con la memoria, el de la memoria.
export function averageTime(accesses: number, memoryOps: number, cacheTime: number, memoryTime: number) {
  const total = accesses * cacheTime + memoryOps * memoryTime
  return { total, average: accesses ? total / accesses : 0 }
}
