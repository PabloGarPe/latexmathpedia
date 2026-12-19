// Sistemas de ficheros: asignación contigua, enlazada (con o sin FAT) e indexada con i-nodos (punteros directos
// y indirectos simples, dobles y triples). Tamaños en bytes; los números de bloque caben en `pointerSize` bytes.

export type FsParams = {
  blockSize: number
  pointerSize: number
  // Punteros directos del i-nodo.
  direct: number
  // Bloques del disco.
  diskBlocks: number
}

export type Zone = { name: string; first: number; blocks: number; accesses: number }

export const pointersPerBlock = (p: FsParams) => Math.floor(p.blockSize / p.pointerSize)

// Zonas del i-nodo en orden: cuántos bloques de datos alcanza cada una y cuántos accesos a disco cuesta leer
// uno de ellos (con el i-nodo ya en memoria: directo 1, simple 2, doble 3, triple 4).
export function inodeZones(p: FsParams): Zone[] {
  const q = pointersPerBlock(p)
  const sizes = [
    { name: "Directos", blocks: p.direct, accesses: 1 },
    { name: "Indirecto simple", blocks: q, accesses: 2 },
    { name: "Indirecto doble", blocks: q * q, accesses: 3 },
    { name: "Indirecto triple", blocks: q * q * q, accesses: 4 },
  ]
  let first = 0
  return sizes.map((zone) => {
    const out = { ...zone, first }
    first += zone.blocks
    return out
  })
}

// Un número de bloque necesita `pointerSize` bytes: como mucho 2^(8p) bloques direccionables.
export const addressableBlocks = (p: FsParams) => Math.min(2 ** (8 * p.pointerSize), Number.MAX_SAFE_INTEGER)

export function inodeMaxBlocks(p: FsParams) {
  return inodeZones(p).reduce((sum, zone) => sum + zone.blocks, 0)
}

// Tamaño máximo de un fichero con i-nodos: lo que alcanzan los punteros, sin pasar de los bloques que se pueden
// numerar ni de los del disco.
export function inodeMaxBytes(p: FsParams) {
  const blocks = Math.min(inodeMaxBlocks(p), addressableBlocks(p), p.diskBlocks)
  return { blocks, bytes: blocks * p.blockSize, limitedBy: blocks === inodeMaxBlocks(p) ? ("pointers" as const) : blocks === addressableBlocks(p) ? ("pointer-size" as const) : ("disk" as const) }
}

// Bloques de índice (indirectos) que necesita un fichero de `blocks` bloques de datos; null si no cabe.
export function indexBlocksFor(p: FsParams, blocks: number): number | null {
  const q = pointersPerBlock(p)
  let remaining = blocks - p.direct
  let index = 0
  if (remaining <= 0) return 0
  const single = Math.min(remaining, q)
  index += 1
  remaining -= single
  if (remaining > 0) {
    const double = Math.min(remaining, q * q)
    index += 1 + Math.ceil(double / q)
    remaining -= double
  }
  if (remaining > 0) {
    const triple = Math.min(remaining, q * q * q)
    index += 1 + Math.ceil(triple / (q * q)) + Math.ceil(triple / q)
    remaining -= triple
  }
  return remaining > 0 ? null : index
}

// Accesos a disco para leer el bloque de datos número `k` (empezando en 0), con el i-nodo en memoria.
export function inodeAccesses(p: FsParams, k: number): number | null {
  const zone = inodeZones(p).find((z) => k >= z.first && k < z.first + z.blocks)
  return zone ? zone.accesses : null
}

export type MethodRow = {
  method: "contiguous" | "linked" | "fat" | "indexed"
  label: string
  // Bloques de datos del fichero y bloques extra de gestión (índices); null si el fichero no cabe.
  dataBlocks: number | null
  extraBlocks: number | null
  maxBytes: number
  // Accesos a disco para leer el byte pedido.
  accesses: number | null
  // Texto corto que explica el recuento.
  how: string
  // Bytes perdidos en el último bloque.
  wasted: number
}

export function compareMethods(p: FsParams, fileBytes: number, readByte: number): MethodRow[] {
  const B = p.blockSize
  const usableLinked = B - p.pointerSize
  const rows: MethodRow[] = []

  const contiguousBlocks = Math.ceil(fileBytes / B)
  rows.push({
    method: "contiguous",
    label: "Contigua",
    dataBlocks: contiguousBlocks <= p.diskBlocks ? contiguousBlocks : null,
    extraBlocks: 0,
    maxBytes: p.diskBlocks * B,
    accesses: readByte < fileBytes && contiguousBlocks <= p.diskBlocks ? 1 : null,
    how: "Se calcula el bloque (inicio + k): 1 acceso",
    wasted: contiguousBlocks * B - fileBytes,
  })

  const linkedBlocks = usableLinked > 0 ? Math.ceil(fileBytes / usableLinked) : null
  const linkedK = usableLinked > 0 ? Math.floor(readByte / usableLinked) : 0
  rows.push({
    method: "linked",
    label: "Enlazada",
    dataBlocks: linkedBlocks != null && linkedBlocks <= p.diskBlocks ? linkedBlocks : null,
    extraBlocks: 0,
    maxBytes: Math.max(usableLinked, 0) * p.diskBlocks,
    accesses: linkedBlocks != null && readByte < fileBytes ? linkedK + 1 : null,
    how: `Hay que seguir la cadena desde el primer bloque: k + 1 accesos (k = ${linkedK})`,
    wasted: linkedBlocks != null ? linkedBlocks * usableLinked - fileBytes : 0,
  })

  rows.push({
    method: "fat",
    label: "Enlazada con FAT",
    dataBlocks: contiguousBlocks <= p.diskBlocks ? contiguousBlocks : null,
    extraBlocks: Math.ceil((p.diskBlocks * p.pointerSize) / B),
    maxBytes: p.diskBlocks * B,
    accesses: readByte < fileBytes && contiguousBlocks <= p.diskBlocks ? 1 : null,
    how: "La cadena se recorre en la FAT (en memoria): 1 acceso al disco, k en memoria",
    wasted: contiguousBlocks * B - fileBytes,
  })

  const indexedBlocks = Math.ceil(fileBytes / B)
  const index = indexBlocksFor(p, indexedBlocks)
  const k = Math.floor(readByte / B)
  const limit = inodeMaxBytes(p)
  rows.push({
    method: "indexed",
    label: "Indexada (i-nodo)",
    dataBlocks: index != null && indexedBlocks <= limit.blocks ? indexedBlocks : null,
    extraBlocks: index != null && indexedBlocks <= limit.blocks ? index : null,
    maxBytes: limit.bytes,
    accesses: readByte < fileBytes && indexedBlocks <= limit.blocks ? inodeAccesses(p, k) : null,
    how: "Directo 1 acceso; indirecto simple 2, doble 3, triple 4 (i-nodo en memoria)",
    wasted: indexedBlocks * B - fileBytes,
  })
  return rows
}

export const formatBytes = (bytes: number): string => {
  const units = ["B", "KiB", "MiB", "GiB", "TiB", "PiB"]
  let value = bytes
  let i = 0
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024
    i++
  }
  return `${Number.isInteger(value) ? value : value.toLocaleString("es-ES", { maximumFractionDigits: 2 })} ${units[i]}`
}
