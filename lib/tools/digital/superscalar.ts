// Emisión múltiple en orden (Arquitectura de Computadores, tema 2): procesador superescalar de anchura W que emite hasta W instrucciones
// por ciclo **en el orden del programa** sobre el camino dinámico (los saltos se siguen de verdad, con predicción perfecta). Una instrucción
// se emite cuando sus operandos están listos (con reenvío: ciclo de emisión del productor + su latencia), no la bloquea una escritura
// pendiente al mismo registro (WAW), queda hueco en su unidad (memoria, enteros, coma flotante, saltos) y todas las anteriores ya se
// han emitido (en el mismo ciclo o antes). Un solo salto por ciclo.
import { liveDest, liveSources, regName, trace, type Instr } from "./mips.ts"

export type Latencies = { alu: number; load: number; store: number; multiply: number; fp: number; branch: number }
export type Resources = { width: number; memoryPorts: number; integerUnits: number; fpUnits: number }

export const DEFAULT_LATENCIES: Latencies = { alu: 1, load: 2, store: 1, multiply: 4, fp: 4, branch: 1 }
export const DEFAULT_RESOURCES: Resources = { width: 2, memoryPorts: 1, integerUnits: 2, fpUnits: 1 }

export type Why = { reason: "RAW" | "WAW" | "recurso" | "orden" | "ninguna"; detail: string }
export type Issued = { seq: number; instr: Instr; cycle: number; slot: number; ready: number; why: Why }
export type ScheduleResult = { issued: Issued[]; cycles: number; ipc: number; truncated: boolean }

const latencyOf = (instr: Instr, l: Latencies) =>
  instr.kind === "load" ? l.load : instr.kind === "store" ? l.store : instr.kind === "branch" || instr.kind === "jump" ? l.branch : instr.unit === "B" ? l.multiply : instr.unit === "F" ? l.fp : l.alu

export function schedule(program: Instr[], resources: Resources, latencies: Latencies, initial: Map<number, bigint> = new Map()): ScheduleResult {
  const { entries, truncated } = trace(program, initial)
  const ready = new Map<string, number>() // registro → ciclo en que su valor está disponible
  const writeDone = new Map<string, number>() // registro → ciclo en que termina la última escritura
  const issued: Issued[] = []
  let cycle = 1
  let used = { slots: 0, memory: 0, integer: 0, fp: 0, branch: 0 }
  const fresh = () => (used = { slots: 0, memory: 0, integer: 0, fp: 0, branch: 0 })
  for (let seq = 0; seq < entries.length; seq++) {
    const instr = entries[seq].instr
    const lat = latencyOf(instr, latencies)
    // Primer ciclo en que sus operandos y su escritura permiten emitirla.
    let earliest = 1
    let rawBy = ""
    for (const src of liveSources(instr)) {
      const r = ready.get(regName(src)) ?? 1
      if (r > earliest) (earliest = r, (rawBy = regName(src)))
    }
    const dest = liveDest(instr)
    let wawBy = ""
    if (dest) {
      const done = writeDone.get(regName(dest)) ?? 0
      if (done + 1 - lat > earliest) (earliest = done + 1 - lat, (wawBy = regName(dest)))
    }
    const start = cycle
    // En orden: nunca antes que la anterior.
    let c = Math.max(cycle, earliest)
    if (c > cycle) fresh()
    let why: Why = { reason: "ninguna", detail: "" }
    for (;;) {
      if (c > cycle) (cycle = c, fresh())
      const isMem = instr.kind === "load" || instr.kind === "store"
      const isBranch = instr.kind === "branch" || instr.kind === "jump"
      const isFp = instr.unit === "F"
      const fits = used.slots < resources.width && (!isMem || used.memory < resources.memoryPorts) && (isMem || isBranch || isFp || instr.kind === "nop" ? true : used.integer < resources.integerUnits) && (!isFp || used.fp < resources.fpUnits) && (!isBranch || used.branch < 1)
      if (fits) {
        used.slots++
        if (isMem) used.memory++
        else if (isBranch) used.branch++
        else if (isFp) used.fp++
        else if (instr.kind !== "nop") used.integer++
        break
      }
      c++
      why = { reason: "recurso", detail: used.slots >= resources.width ? "el ciclo ya tiene W instrucciones" : isMem ? "no queda puerto de memoria" : isBranch ? "solo un salto por ciclo" : isFp ? "no queda unidad de coma flotante" : "no queda ALU de enteros" }
    }
    if (why.reason === "ninguna") {
      if (earliest > start && c === earliest) why = wawBy && earliest !== (ready.get(rawBy) ?? 0) ? { reason: "WAW", detail: `espera a que termine la escritura anterior en ${wawBy}` } : { reason: "RAW", detail: `espera el valor de ${rawBy || "un operando"}` }
      else if (c > start) why = { reason: "orden", detail: "emisión en orden" }
    }
    issued.push({ seq, instr, cycle, slot: used.slots, ready: earliest, why })
    if (dest) {
      ready.set(regName(dest), cycle + lat)
      writeDone.set(regName(dest), cycle + lat - 1)
    }
  }
  const cycles = issued.length === 0 ? 0 : issued[issued.length - 1].cycle
  return { issued, cycles, ipc: cycles === 0 ? 0 : issued.length / cycles, truncated }
}
