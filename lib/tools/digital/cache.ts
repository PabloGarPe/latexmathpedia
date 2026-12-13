// Memoria caché: partición de la dirección y simulación de aciertos y fallos (LRU o FIFO).

export type CacheConfig = {
  addressBits: number
  cacheBytes: number
  blockBytes: number
  // Vías por conjunto: 1 es correspondencia directa; cacheBytes/blockBytes, totalmente asociativa.
  ways: number
  policy: "lru" | "fifo"
}

export const MAX_LINES = 4096

const isPower = (n: number) => Number.isInteger(n) && n > 0 && Number.isInteger(Math.log2(n))

export function cacheLayout({ addressBits, cacheBytes, blockBytes, ways }: CacheConfig): { ok: true; value: { lines: number; sets: number; offset: number; index: number; tag: number } } | { ok: false; error: string } {
  if (!isPower(blockBytes)) return { ok: false, error: "El tamaño de bloque tiene que ser una potencia de 2." }
  if (!isPower(cacheBytes) || cacheBytes < blockBytes) return { ok: false, error: "El tamaño de la caché tiene que ser una potencia de 2 y caber al menos un bloque." }
  const lines = cacheBytes / blockBytes
  if (lines > MAX_LINES) return { ok: false, error: `Como mucho ${MAX_LINES} líneas.` }
  if (!isPower(ways) || ways > lines) return { ok: false, error: `Las vías tienen que ser una potencia de 2 entre 1 y ${lines}.` }
  const sets = lines / ways
  const offset = Math.log2(blockBytes)
  const index = Math.log2(sets)
  const tag = addressBits - offset - index
  if (tag < 0) return { ok: false, error: `Con ${addressBits} bits de dirección no llega: hacen falta al menos ${offset + index}.` }
  return { ok: true, value: { lines, sets, offset, index, tag } }
}

export type Access = { address: number; block: number; tag: number; set: number; offset: number; hit: boolean; way: number; evicted: number | null }

export function simulateCache(config: CacheConfig, addresses: number[]) {
  const layout = cacheLayout(config)
  if (!layout.ok) return null
  const { sets, offset: offsetBits } = layout.value
  // Cada vía guarda la etiqueta y cuándo se usó (LRU) o entró (FIFO).
  const cache: ({ tag: number; stamp: number } | null)[][] = Array.from({ length: sets }, () => new Array(config.ways).fill(null))
  const blockBytes = 2 ** offsetBits
  const accesses: Access[] = addresses.map((address, time) => {
    const block = Math.floor(address / blockBytes)
    const set = block % sets
    const tag = Math.floor(block / sets)
    const lines = cache[set]
    let way = lines.findIndex((line) => line?.tag === tag)
    const hit = way >= 0
    let evicted: number | null = null
    if (hit) {
      if (config.policy === "lru") lines[way]!.stamp = time
    } else {
      way = lines.indexOf(null)
      if (way < 0) {
        way = lines.reduce((oldest, line, i) => (line!.stamp < lines[oldest]!.stamp ? i : oldest), 0)
        evicted = lines[way]!.tag
      }
      lines[way] = { tag, stamp: time }
    }
    return { address, block, tag, set, offset: address % blockBytes, hit, way, evicted }
  })
  const hits = accesses.filter((access) => access.hit).length
  return { ...layout.value, accesses, hits, misses: accesses.length - hits, contents: cache.map((lines) => lines.map((line) => line?.tag ?? null)) }
}
