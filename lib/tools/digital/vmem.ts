// Memoria virtual con paginación por demanda y TLB (Arquitectura de Computadores, tema 3).

export type Replacement = "lru" | "fifo"

export type VMemConfig = {
  virtualBits: number
  physicalBits: number
  pageBytes: number
  tlbEntries: number
  policy: Replacement
}

export type Access = { address: number; write: boolean }

export type VMemStep = {
  index: number
  address: number
  write: boolean
  page: number
  offset: number
  tlb: "acierto" | "fallo"
  pageTable: "presente" | "fallo de página" | "—"
  frame: number
  physical: number
  evicted: { page: number; dirty: boolean } | null
  tlbAfter: { page: number; frame: number }[]
  residentAfter: { page: number; frame: number; dirty: boolean }[]
}

export type VMemResult = {
  offsetBits: number
  pageBits: number
  frameBits: number
  pages: number
  frames: number
  steps: VMemStep[]
  tlbHits: number
  tlbMisses: number
  faults: number
  writeBacks: number
}

export const MAX_VIRTUAL_BITS = 48

export function layout(config: VMemConfig) {
  const offsetBits = Math.log2(config.pageBytes)
  return { offsetBits, pageBits: config.virtualBits - offsetBits, frameBits: config.physicalBits - offsetBits }
}

export function validate(config: VMemConfig): string | null {
  if (!Number.isInteger(Math.log2(config.pageBytes)) || config.pageBytes < 2) return "El tamaño de página debe ser una potencia de 2."
  if (config.virtualBits > MAX_VIRTUAL_BITS || config.physicalBits > MAX_VIRTUAL_BITS) return `Como mucho ${MAX_VIRTUAL_BITS} bits.`
  const { offsetBits, pageBits, frameBits } = layout(config)
  if (pageBits < 1) return "La página es más grande que el espacio virtual."
  if (frameBits < 0 || frameBits > 20) return "Con ese espacio físico hay demasiados marcos (máximo 2²⁰) o ninguno."
  if (offsetBits > config.physicalBits) return "La página es más grande que la memoria física."
  if (!Number.isInteger(config.tlbEntries) || config.tlbEntries < 0 || config.tlbEntries > 64) return "La TLB tiene entre 0 y 64 entradas."
  return null
}

export function simulateVMem(config: VMemConfig, accesses: Access[], initial: Map<number, number> = new Map()): VMemResult {
  const { offsetBits, pageBits, frameBits } = layout(config)
  const frames = 2 ** frameBits
  type Res = { page: number; frame: number; dirty: boolean; loaded: number; used: number }
  const resident = new Map<number, Res>()
  const free: number[] = []
  const taken = new Set<number>(initial.values())
  for (let f = 0; f < frames; f++) if (!taken.has(f)) free.push(f)
  let clock = 0
  for (const [page, frame] of initial) resident.set(page, { page, frame, dirty: false, loaded: clock++, used: 0 })
  let tlb: { page: number; frame: number; stamp: number; loaded: number }[] = []
  const result: VMemResult = { offsetBits, pageBits, frameBits, pages: 2 ** pageBits, frames, steps: [], tlbHits: 0, tlbMisses: 0, faults: 0, writeBacks: 0 }

  accesses.forEach((access, index) => {
    clock += 1
    const page = Math.floor(access.address / config.pageBytes)
    const offset = access.address % config.pageBytes
    let tlbResult: VMemStep["tlb"] = "fallo"
    let table: VMemStep["pageTable"] = "—"
    let evicted: VMemStep["evicted"] = null
    const hit = tlb.find((e) => e.page === page)
    let entry = resident.get(page)
    if (hit && entry) {
      tlbResult = "acierto"
      result.tlbHits += 1
      hit.stamp = clock
    } else {
      result.tlbMisses += 1
      if (entry) table = "presente"
      else {
        table = "fallo de página"
        result.faults += 1
        let frame: number | undefined = free.shift()
        if (frame == null) {
          const victims = [...resident.values()]
          const victim = victims.reduce((a, b) => (config.policy === "lru" ? (b.used < a.used ? b : a) : b.loaded < a.loaded ? b : a))
          resident.delete(victim.page)
          tlb = tlb.filter((e) => e.page !== victim.page)
          evicted = { page: victim.page, dirty: victim.dirty }
          if (victim.dirty) result.writeBacks += 1
          frame = victim.frame
        }
        entry = { page, frame, dirty: false, loaded: clock, used: clock }
        resident.set(page, entry)
      }
      if (config.tlbEntries > 0) {
        if (tlb.length >= config.tlbEntries) {
          const victim = tlb.reduce((a, b) => (config.policy === "lru" ? (b.stamp < a.stamp ? b : a) : b.loaded < a.loaded ? b : a))
          tlb = tlb.filter((e) => e !== victim)
        }
        tlb.push({ page, frame: entry!.frame, stamp: clock, loaded: clock })
      }
    }
    entry = resident.get(page)!
    entry.used = clock
    if (access.write) entry.dirty = true
    result.steps.push({
      index,
      address: access.address,
      write: access.write,
      page,
      offset,
      tlb: tlbResult,
      pageTable: tlbResult === "acierto" ? "—" : table,
      frame: entry.frame,
      physical: entry.frame * config.pageBytes + offset,
      evicted,
      tlbAfter: tlb.map((e) => ({ page: e.page, frame: e.frame })),
      residentAfter: [...resident.values()].sort((a, b) => a.frame - b.frame).map((r) => ({ page: r.page, frame: r.frame, dirty: r.dirty })),
    })
  })
  return result
}

// Tiempo efectivo de acceso con TLB: acierto → t_tlb + t_mem; fallo → t_tlb + (niveles · t_mem) + t_mem;
// con fallos de página, cada uno suma `faultTime`.
export function effectiveAccessTime(tlbHit: number, tlbTime: number, memTime: number, levels: number, faultRate = 0, faultTime = 0): number {
  const hit = tlbTime + memTime
  const miss = tlbTime + levels * memTime + memTime
  return (1 - faultRate) * (tlbHit * hit + (1 - tlbHit) * miss) + faultRate * faultTime
}

// Traducción anidada con paginación de `levels` niveles en el huésped y en el anfitrión: referencias a memoria
// de un fallo de TLB completo, (g + 1)·(h + 1) − 1 con g niveles invitado y h niveles anfitrión.
export const nestedReferences = (guestLevels: number, hostLevels: number) => (guestLevels + 1) * (hostLevels + 1) - 1

// Condición de las cachés virtualmente indexadas y físicamente etiquetadas sin sinónimos: el índice cabe en el
// desplazamiento de página si página ≥ tamaño de la caché / vías.
export function viptWithoutAliases(pageBytes: number, cacheBytes: number, ways: number) {
  const perWay = cacheBytes / ways
  return { perWay, ok: pageBytes >= perWay, minWays: Math.ceil(cacheBytes / pageBytes) }
}
