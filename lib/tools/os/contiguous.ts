// Asignación contigua de memoria con huecos: primer ajuste, mejor ajuste, peor ajuste y siguiente ajuste.

export type Fit = "first" | "best" | "worst" | "next"
export const FITS: { value: Fit; label: string }[] = [
  { value: "first", label: "Primer ajuste (el primer hueco que cabe)" },
  { value: "best", label: "Mejor ajuste (el hueco más pequeño que cabe)" },
  { value: "worst", label: "Peor ajuste (el hueco más grande)" },
  { value: "next", label: "Siguiente ajuste (como el primero, desde la última asignación)" },
]

export type Block = { start: number; size: number; name: string | null; requested?: number; fixed?: boolean }
export type Op = { kind: "alloc"; name: string; size: number } | { kind: "free"; name: string }
export type Event = {
  op: Op
  ok: boolean
  // Texto breve de lo ocurrido.
  note: string
  blocks: Block[]
  // Memoria libre que había al fallar una petición y no cabía en ningún hueco (fragmentación externa).
  blockedByFragmentation: boolean
}
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const MAX_MEMORY = 1_000_000
export const MAX_OPS = 60

// Estado inicial: números = huecos, «x50» = 50 unidades ocupadas por otro (sistema, procesos que no cambian).
export function parseLayout(text: string): Parsed<Block[]> {
  const tokens = text.split(/[\s,;]+/).filter(Boolean)
  if (tokens.length === 0) return { ok: false, error: "Escribe la memoria inicial, por ejemplo «1000»." }
  const blocks: Block[] = []
  let at = 0
  for (const token of tokens) {
    const match = /^(x)?(\d{1,7})$/i.exec(token)
    if (!match || Number(match[2]) < 1) return { ok: false, error: `«${token.slice(0, 12)}» no vale: un número es un hueco y «x50» un bloque ocupado.` }
    const size = Number(match[2])
    const occupied = !!match[1]
    const last = blocks[blocks.length - 1]
    if (!occupied && last && last.name == null) last.size += size
    else blocks.push({ start: at, size, name: occupied ? "—" : null, fixed: occupied || undefined })
    at += size
  }
  if (at > MAX_MEMORY) return { ok: false, error: `La memoria no puede pasar de ${MAX_MEMORY} unidades.` }
  return { ok: true, value: blocks }
}

// Una línea por operación: «A 212» o «P1 +212» reserva; «P1 -» (o «libera P1») libera.
export function parseOps(text: string): Parsed<Op[]> {
  const ops: Op[] = []
  const lines = text.split(/\r?\n/)
  let auto = 0
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/#.*/, "").trim()
    if (!line) continue
    let match = /^(\S{1,12})\s*[+\s]\s*(\d{1,7})$/.exec(line)
    if (match && Number(match[2]) > 0) {
      ops.push({ kind: "alloc", name: match[1], size: Number(match[2]) })
      continue
    }
    match = /^(\d{1,7})$/.exec(line)
    if (match && Number(match[1]) > 0) {
      ops.push({ kind: "alloc", name: `P${++auto}`, size: Number(match[1]) })
      continue
    }
    match = /^(?:libera\s+|-\s*)?(\S{1,12})(?:\s*-)?$/i.exec(line)
    if (match && /(-|libera)/i.test(line)) {
      ops.push({ kind: "free", name: match[1].replace(/^-/, "") })
      continue
    }
    return { ok: false, error: `Línea ${i + 1}: usa «nombre tamaño» para reservar o «nombre -» para liberar.` }
  }
  if (ops.length === 0) return { ok: false, error: "Escribe al menos una operación." }
  if (ops.length > MAX_OPS) return { ok: false, error: `Como mucho ${MAX_OPS} operaciones.` }
  return { ok: true, value: ops }
}

const holes = (blocks: Block[]) => blocks.filter((b) => b.name == null)

function merge(blocks: Block[]): Block[] {
  const out: Block[] = []
  for (const block of blocks) {
    const last = out[out.length - 1]
    if (last && last.name == null && block.name == null) last.size += block.size
    else out.push({ ...block })
  }
  return out
}

// `unit`: las peticiones se redondean hacia arriba a un múltiplo (tamaño de bloque de asignación): lo que
// sobra dentro del bloque reservado es fragmentación interna.
export function simulateAllocation(initial: Block[], ops: Op[], fit: Fit, unit = 1): Event[] {
  let blocks = initial.map((b) => ({ ...b }))
  let pointer = 0
  const events: Event[] = []
  for (const op of ops) {
    if (op.kind === "free") {
      const index = blocks.findIndex((b) => b.name === op.name && !b.fixed)
      if (index < 0) {
        events.push({ op, ok: false, note: `«${op.name}» no está en memoria.`, blocks: blocks.map((b) => ({ ...b })), blockedByFragmentation: false })
        continue
      }
      blocks[index] = { start: blocks[index].start, size: blocks[index].size, name: null }
      blocks = merge(blocks)
      events.push({ op, ok: true, note: `Se libera «${op.name}».`, blocks: blocks.map((b) => ({ ...b })), blockedByFragmentation: false })
      continue
    }
    if (blocks.some((b) => b.name === op.name && !b.fixed)) {
      events.push({ op, ok: false, note: `«${op.name}» ya está en memoria.`, blocks: blocks.map((b) => ({ ...b })), blockedByFragmentation: false })
      continue
    }
    const size = Math.ceil(op.size / unit) * unit
    const candidates = holes(blocks).filter((h) => h.size >= size)
    let chosen: Block | undefined
    if (fit === "first") chosen = candidates[0]
    else if (fit === "best") chosen = candidates.reduce<Block | undefined>((best, h) => (!best || h.size < best.size ? h : best), undefined)
    else if (fit === "worst") chosen = candidates.reduce<Block | undefined>((best, h) => (!best || h.size > best.size ? h : best), undefined)
    else chosen = candidates.find((h) => h.start >= pointer) ?? candidates[0]
    if (!chosen) {
      const free = holes(blocks).reduce((sum, h) => sum + h.size, 0)
      const fragmented = free >= size
      events.push({
        op,
        ok: false,
        note: fragmented ? `No cabe: hay ${free} libres pero ningún hueco de ${size} (fragmentación externa).` : `No cabe: solo quedan ${free} libres.`,
        blocks: blocks.map((b) => ({ ...b })),
        blockedByFragmentation: fragmented,
      })
      continue
    }
    const index = blocks.indexOf(chosen)
    const placed: Block = { start: chosen.start, size, name: op.name, requested: op.size }
    const rest = chosen.size - size
    blocks.splice(index, 1, placed, ...(rest > 0 ? [{ start: chosen.start + size, size: rest, name: null }] : []))
    pointer = chosen.start + size
    events.push({ op, ok: true, note: `«${op.name}» (${size}) va al hueco que empezaba en ${chosen.start} (de ${chosen.size}).`, blocks: blocks.map((b) => ({ ...b })), blockedByFragmentation: false })
  }
  return events
}

export function memoryStats(blocks: Block[]) {
  const total = blocks.reduce((sum, b) => sum + b.size, 0)
  const free = holes(blocks).reduce((sum, h) => sum + h.size, 0)
  const largest = holes(blocks).reduce((max, h) => Math.max(max, h.size), 0)
  const internal = blocks.reduce((sum, b) => sum + (b.requested != null ? b.size - b.requested : 0), 0)
  return { total, free, used: total - free, largest, holes: holes(blocks).length, external: free - largest, internal }
}
