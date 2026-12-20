// Protocolo de coherencia MESI (invalidación de escritura con espionaje) sobre un bloque compartido.

export type MesiState = "M" | "E" | "S" | "I"
export type MesiOp = { cpu: number; write: boolean }
export type BusTransaction = "—" | "BusRd" | "BusRdX" | "BusUpgr"

export type MesiStep = {
  index: number
  cpu: number
  write: boolean
  hit: boolean
  bus: BusTransaction
  writeBack: number | null // CPU que escribe el bloque modificado en memoria
  memoryRead: boolean
  before: MesiState[]
  after: MesiState[]
  note: string
}

export const MAX_CPUS = 8

export const STATE_TABLE: { state: MesiState; name: string; valid: boolean; modified: boolean; coherent: string; others: string }[] = [
  { state: "M", name: "Modificada", valid: true, modified: true, coherent: "No", others: "No" },
  { state: "E", name: "Exclusiva", valid: true, modified: false, coherent: "Sí", others: "No" },
  { state: "S", name: "Compartida", valid: true, modified: false, coherent: "Sí", others: "Sí" },
  { state: "I", name: "Inválida", valid: false, modified: false, coherent: "—", others: "—" },
]

export function simulateMesi(cpus: number, ops: MesiOp[]): MesiStep[] {
  let states: MesiState[] = new Array(cpus).fill("I")
  return ops.map((op, index) => {
    const before = states.slice()
    const next = states.slice()
    const own = states[op.cpu]
    const others = states.map((s, i) => ({ s, i })).filter((x) => x.i !== op.cpu && x.s !== "I")
    let bus: BusTransaction = "—"
    let writeBack: number | null = null
    let memoryRead = false
    let note = ""
    if (!op.write) {
      if (own !== "I") {
        note = `Acierto de lectura en ${own}: sin tráfico.`
      } else {
        bus = "BusRd"
        const modified = others.find((x) => x.s === "M")
        if (modified) {
          writeBack = modified.i
          next[modified.i] = "S"
          note = `Fallo de lectura: P${modified.i + 1} escribe el bloque modificado en memoria y ambas pasan a S.`
        } else if (others.length) {
          memoryRead = true
          for (const x of others) next[x.i] = "S"
          note = "Fallo de lectura: hay copias, el bloque se carga en S y las demás pasan a S."
        } else {
          memoryRead = true
          note = "Fallo de lectura sin otras copias: se carga en E."
        }
        next[op.cpu] = others.length ? "S" : "E"
      }
    } else if (own === "M") {
      note = "Escritura sobre M: sin tráfico."
    } else if (own === "E") {
      next[op.cpu] = "M"
      note = "Escritura sobre E: pasa a M sin tráfico en el bus."
    } else if (own === "S") {
      bus = "BusUpgr"
      for (const x of others) next[x.i] = "I"
      next[op.cpu] = "M"
      note = "Escritura sobre S: se invalidan las demás copias y pasa a M."
    } else {
      bus = "BusRdX"
      const modified = others.find((x) => x.s === "M")
      if (modified) writeBack = modified.i
      else memoryRead = true
      for (const x of others) next[x.i] = "I"
      next[op.cpu] = "M"
      note = modified ? `Fallo de escritura: P${modified.i + 1} escribe el bloque en memoria, se invalida y pasa a M en P${op.cpu + 1}.` : "Fallo de escritura: se lee el bloque, se invalidan las demás copias y pasa a M."
    }
    states = next
    return { index, cpu: op.cpu, write: op.write, hit: own !== "I", bus, writeBack, memoryRead, before, after: next.slice(), note }
  })
}

// Orden «P1 L, P2 E, P1 E…»: letra L/R (lectura) o E/W (escritura).
export function parseOps(text: string, cpus: number): { ok: true; ops: MesiOp[] } | { ok: false; error: string } {
  const ops: MesiOp[] = []
  for (const token of text.split(/[\s,;]+/).filter(Boolean)) {
    const m = /^P?(\d+)[:\-·]?([LRWE])$/i.exec(token)
    if (!m) return { ok: false, error: `«${token.slice(0, 16)}» no vale: escribe P1L, P2E (L lectura, E escritura).` }
    const cpu = Number(m[1]) - 1
    if (cpu < 0 || cpu >= cpus) return { ok: false, error: `P${m[1]} no existe: hay ${cpus} procesadores.` }
    ops.push({ cpu, write: /[WE]/i.test(m[2]) })
  }
  if (ops.length === 0) return { ok: false, error: "Escribe al menos un acceso." }
  if (ops.length > 60) return { ok: false, error: "Como mucho 60 accesos." }
  return { ok: true, ops }
}
