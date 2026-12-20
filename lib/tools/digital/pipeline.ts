// Cauce segmentado de MIPS64 de los apuntes de Arquitectura de Computadores (IF, ID, EX, MEM, WB).
// Convenciones del curso:
//  - IF e ID son en orden. El banco de registros se escribe en la primera mitad de WB y se lee en la
//    segunda mitad de ID, así que un consumidor puede estar en ID el mismo ciclo que el WB del productor.
//  - Sin rutas de reenvío, un dato se espera en ID (la etapa se repite). Con rutas, la espera es en EX.
//  - Un salto condicional se resuelve en MEM (evaluación clásica, 3 ciclos de penalización) o en ID
//    (evaluación agresiva, 1 ciclo); los incondicionales, siempre en ID.
//  - Unidades de ejecución multiciclo (EXB: multiplicación y división de enteros; EXF: coma flotante)
//    con terminación fuera de orden. Con excepciones precisas, MEM y WB son en orden.
//  - Sin renombrado, una escritura no puede llegar a WB antes que la anterior al mismo registro (WAW).
// Las instrucciones se planifican en el orden en que se ejecutan: cada una solo depende de las anteriores.

import { dependencies, liveDest, liveSources, regName, trace, type Dependency, type Instr, type Reg } from "./mips.ts"

export type ForwardMode = "none" | "exex" | "memex" | "basic" | "all"
export type BranchEval = "mem" | "id"
export type Prediction = "none" | "nt" | "bht"

export type PipelineConfig = {
  forwarding: ForwardMode
  branchEval: BranchEval
  prediction: Prediction
  // Estado con el que arranca cada entrada nueva de la BHT (0 a 3; los apuntes usan 01).
  bhtInit: number
  mulLatency: number
  mulPipelined: boolean
  fpLatency: number
  fpPipelined: boolean
  precise: boolean
  rename: boolean
}

// El cauce básico de los apuntes: sin ninguna de las mejoras.
export const BASE_CONFIG: PipelineConfig = {
  forwarding: "none",
  branchEval: "mem",
  prediction: "none",
  bhtInit: 1,
  mulLatency: 4,
  mulPipelined: false,
  fpLatency: 6,
  fpPipelined: true,
  precise: false,
  rename: false,
}

export const ROUTES: Record<ForwardMode, { exex: boolean; memex: boolean; exid: boolean; memid: boolean }> = {
  none: { exex: false, memex: false, exid: false, memid: false },
  exex: { exex: true, memex: false, exid: false, memid: false },
  memex: { exex: false, memex: true, exid: false, memid: false },
  basic: { exex: true, memex: true, exid: false, memid: false },
  all: { exex: true, memex: true, exid: true, memid: true },
}

// Ciclos del transitorio inicial: lo que tarda en llenarse el cauce de 5 etapas.
export const TRANSIENT = 4

export type StallKind = "datos" | "estructural" | "control" | "WAW" | "orden"
export type Stall = { seq: number; kind: StallKind; cycles: number }
export type RouteName = "EX→EX" | "MEM→EX" | "EX→ID" | "MEM→ID"
export type RouteUse = { from: number; to: number; register: string; route: RouteName; fromCycle: number; toCycle: number }
export type Cell = { cycle: number; label: string; wait: boolean }
export type Ghost = { instr: Instr; cells: Cell[] }

export type Timing = {
  seq: number
  instr: Instr
  taken: boolean
  ifStart: number
  idStart: number
  idEnd: number
  exEnter: number
  exRun: number
  exEnd: number
  leave: number
  mem: number
  wb: number
  unit: "A" | "B" | "F"
  latency: number
  stalls: Stall[]
  ghosts: Ghost[]
  restartNext: boolean
  renamed: string | null
}

export type BhtEntry = { index: number; target: number | null; state: number }
export type RenameSummary = { changed: { arch: string; phys: string }[]; free: string[] }

export type PipelineResult = {
  timings: Timing[]
  cycles: number
  count: number
  cpi: number
  cpiSteady: number
  truncated: boolean
  stalls: { kind: StallKind; cycles: number }[]
  stallList: Stall[]
  routes: RouteUse[]
  dependencies: Dependency[]
  bht: BhtEntry[]
  mispredicted: number
  predicted: number
  rename: RenameSummary | null
  usesMulti: boolean
}

const unitLabel = (unit: "A" | "B" | "F", usesMulti: boolean) => (unit === "A" ? (usesMulti ? "EXA" : "EX") : unit === "B" ? "EXB" : "EXF")

// Las casillas del cronograma de una instrucción: la etapa repetida es la detención.
export function timingCells(t: Timing, usesMulti: boolean, config: PipelineConfig): Cell[] {
  const cells: Cell[] = []
  const label = unitLabel(t.unit, usesMulti)
  const pipelined = (t.unit === "B" && config.mulPipelined) || (t.unit === "F" && config.fpPipelined)
  for (let c = t.ifStart; c < t.idStart; c++) cells.push({ cycle: c, label: "IF", wait: c < t.idStart - 1 })
  for (let c = t.idStart; c <= t.idEnd; c++) cells.push({ cycle: c, label: "ID", wait: c < t.idEnd })
  for (let c = t.exEnter; c < t.exRun; c++) cells.push({ cycle: c, label, wait: true })
  for (let c = t.exRun; c <= t.exEnd; c++) cells.push({ cycle: c, label: pipelined && t.latency > 1 ? `${label}${c - t.exRun + 1}` : label, wait: false })
  for (let c = t.exEnd + 1; c <= t.leave; c++) cells.push({ cycle: c, label, wait: true })
  cells.push({ cycle: t.mem, label: "MEM", wait: false })
  cells.push({ cycle: t.wb, label: "WB", wait: false })
  return cells
}

// ---- Renombrado de registros --------------------------------------------------------------------
// Cola FIFO de físicos libres (rr32…rr63 y rf32…rf63) y tabla simbólico → físico. Un físico vuelve a
// la cola cuando ya no está asociado a ningún simbólico y todas las instrucciones que lo leen han
// pasado por WB.

type FreeEvent = { time: number; phys: string; seq: number }

class Renamer {
  table = new Map<string, string>()
  initial = new Map<string, string>()
  consumers = new Map<string, number[]>()
  free: FreeEvent[] = []
  seq = 0

  constructor() {
    for (let n = 0; n < 32; n++) {
      this.table.set(`r${n}`, `rr${n}`)
      this.table.set(`f${n}`, `rf${n}`)
    }
    this.initial = new Map(this.table)
    for (let n = 32; n < 64; n++) this.free.push({ time: 0, phys: `rr${n}`, seq: this.seq++ })
    for (let n = 32; n < 64; n++) this.free.push({ time: 0, phys: `rf${n}`, seq: this.seq++ })
  }

  physOf(reg: Reg): string {
    return this.table.get(regName(reg))!
  }

  private pool(file: "r" | "f") {
    const prefix = file === "r" ? "rr" : "rf"
    return this.free.filter((e) => e.phys.startsWith(prefix))
  }

  // Primer instante ≥ `from` en el que hay un físico libre.
  availableAt(from: number, file: "r" | "f"): number {
    const times = this.pool(file).map((e) => e.time)
    if (times.length === 0) return from
    return times.some((t) => t <= from) ? from : Math.min(...times)
  }

  addConsumer(phys: string, wb: number) {
    this.consumers.set(phys, [...(this.consumers.get(phys) ?? []), wb])
  }

  rename(dest: Reg, at: number): string {
    const candidates = this.pool(dest.file).filter((e) => e.time <= at).sort((a, b) => a.time - b.time || a.seq - b.seq)
    const chosen = candidates[0] ?? this.pool(dest.file).sort((a, b) => a.time - b.time || a.seq - b.seq)[0]
    this.free.splice(this.free.indexOf(chosen), 1)
    const old = this.physOf(dest)
    this.table.set(regName(dest), chosen.phys)
    this.free.push({ time: Math.max(at, ...(this.consumers.get(old) ?? [0])), phys: old, seq: this.seq++ })
    return chosen.phys
  }
}

// ---- Simulación -----------------------------------------------------------------------------------

type Choice = { reg: Reg; producer: Timing; route: RouteName }

export function simulate(program: Instr[], config: PipelineConfig, initial: Map<number, bigint> = new Map()): PipelineResult {
  const routes = ROUTES[config.forwarding]
  const { entries, truncated } = trace(program, initial)
  const latencyOf = { A: 1, B: Math.max(1, config.mulLatency), F: Math.max(1, config.fpLatency) }
  const usesMulti = entries.some((e) => e.instr.unit !== "A")
  const timings: Timing[] = []
  const lastWriter = new Map<string, Timing>()
  const memUsed = new Set<number>()
  const lastLeave = { A: 0, B: 0, F: 0 }
  const lastRun = { A: 0, B: 0, F: 0 }
  const bht = new Map<number, { target: number | null; state: number }>()
  const routeUses: RouteUse[] = []
  const renamer = config.rename ? new Renamer() : null
  let redirectReady = 0
  let mispredicted = 0
  let predicted = 0
  let lastMem = 0

  entries.forEach(({ instr, taken }, seq) => {
    const prev = timings[seq - 1] as Timing | undefined
    const unit = instr.unit
    const latency = latencyOf[unit]
    const pipelinedUnit = (unit === "B" && config.mulPipelined) || (unit === "F" && config.fpPipelined)
    const stalls: Stall[] = []

    // 1. Captura (IF) y entrada en ID.
    const normalFetch = prev ? prev.idStart : 1
    const effective = Math.max(normalFetch, redirectReady)
    const ifStart = prev?.restartNext ? effective : normalFetch
    const idStart = prev ? Math.max(prev.idEnd + 1, effective + 1) : 2
    if (prev && idStart > prev.idEnd + 1) prev.stalls.push({ seq: prev.seq, kind: "control", cycles: idStart - (prev.idEnd + 1) })
    redirectReady = 0

    // 2. Operandos: del banco de registros (se espera en ID) o por una ruta de reenvío (se espera en EX).
    let idEnd = idStart
    let routeNeed = 0
    const choices: Choice[] = []
    const branchInId = instr.kind === "branch" && config.branchEval === "id"
    const seen = new Set<string>()
    for (const reg of liveSources(instr)) {
      const name = regName(reg)
      if (seen.has(name)) continue
      seen.add(name)
      const producer = lastWriter.get(name)
      if (!producer) continue
      const isLoad = producer.instr.kind === "load"
      // `need`: primer ciclo en el que la instrucción puede usar el dato (en ID si el salto se evalúa
      // allí, en EX en los demás casos).
      const options: { need: number; route: RouteName | null }[] = [{ need: branchInId ? producer.wb : producer.wb + 1, route: null }]
      if (branchInId) {
        if (routes.exid && !isLoad) options.push({ need: producer.leave + 1, route: "EX→ID" })
        if (routes.memid) options.push({ need: producer.mem + 1, route: "MEM→ID" })
      } else {
        if (routes.exex && !isLoad) options.push({ need: producer.leave + 1, route: "EX→EX" })
        if (routes.memex) options.push({ need: producer.mem + 1, route: "MEM→EX" })
      }
      const best = options.reduce((a, b) => (b.need < a.need ? b : a))
      if (branchInId) idEnd = Math.max(idEnd, best.need)
      else if (best.route == null) idEnd = Math.max(idEnd, producer.wb)
      else routeNeed = Math.max(routeNeed, best.need)
      if (best.route) choices.push({ reg, producer, route: best.route })
    }
    const dataEnd = idEnd

    // 3. Emisión en orden y unidad de ejecución libre (se espera en ID).
    if (prev) idEnd = Math.max(idEnd, prev.exRun)
    idEnd = Math.max(idEnd, (pipelinedUnit ? lastRun[unit] + 1 : lastLeave[unit] + 1) - 1)

    // 4. Renombrado: hace falta un físico libre para el destino.
    const dest = liveDest(instr)
    if (renamer && dest) idEnd = Math.max(idEnd, renamer.availableAt(idEnd, dest.file))

    // 5. Ejecución. Una sola etapa MEM: si el hueco está ocupado, se espera en ID.
    let exEnter = idEnd + 1
    let exRun = Math.max(exEnter, routeNeed)
    while (memUsed.has(exRun + latency)) {
      idEnd += 1
      exEnter = idEnd + 1
      exRun = Math.max(exEnter, routeNeed)
    }
    const exEnd = exRun + latency - 1
    const natural = exEnd + 1
    // Terminación en orden (excepciones precisas) y escrituras al mismo registro en orden (WAW).
    const orderFloor = config.precise ? lastMem + 1 : 0
    let wawFloor = 0
    if (!renamer && dest) {
      const writer = lastWriter.get(regName(dest))
      if (writer) wawFloor = writer.mem + 1
    }
    let mem = Math.max(natural, orderFloor, wawFloor)
    while (memUsed.has(mem)) mem += 1
    const leave = mem - 1
    const wb = mem + 1

    // Renombrado efectivo (segunda mitad del último ciclo de ID).
    let renamed: string | null = null
    if (renamer) {
      const phys = new Map<string, string>()
      for (const reg of liveSources(instr)) {
        const p = renamer.physOf(reg)
        phys.set(regName(reg), p)
        renamer.addConsumer(p, wb)
      }
      const fresh = dest ? renamer.rename(dest, idEnd) : null
      const reads = new Map(phys)
      let first = true
      renamed = instr.text.replace(/\$?\b([rf])(\d{1,2})\b/g, (match, file: string, n: string) => {
        const reg = { file: file as "r" | "f", n: Number(n) }
        if (first && instr.dest) {
          first = false
          return dest && fresh ? fresh : `rr${n}`
        }
        first = false
        if (reg.file === "r" && reg.n === 0) return "rr0"
        return reads.get(regName(reg)) ?? match
      })
    }

    // Detenciones (para el informe, no para el cronograma).
    const baseRun = idStart + 1
    const dataRun = Math.max(baseRun, dataEnd + 1, routeNeed)
    if (dataRun > baseRun) stalls.push({ seq, kind: "datos", cycles: dataRun - baseRun })
    const inOrder = prev ? prev.exRun + 1 : 0
    const structural = exRun - Math.max(dataRun, inOrder)
    if (structural > 0) stalls.push({ seq, kind: "estructural", cycles: structural })
    if (mem > natural) {
      if (wawFloor >= orderFloor && wawFloor > natural) stalls.push({ seq, kind: "WAW", cycles: mem - natural })
      else stalls.push({ seq, kind: "orden", cycles: mem - natural })
    }

    const timing: Timing = { seq, instr, taken, ifStart, idStart, idEnd, exEnter, exRun, exEnd, leave, mem, wb, unit, latency, stalls, ghosts: [], restartNext: false, renamed }
    timings.push(timing)
    for (const c of choices) {
      // La ruta solo hace falta si el banco de registros todavía no tenía el dato cuando se leyó.
      if (c.producer.wb <= idEnd) continue
      const toID = c.route.endsWith("ID")
      routeUses.push({
        from: c.producer.seq,
        to: seq,
        register: regName(c.reg),
        route: c.route,
        fromCycle: c.route.startsWith("EX") ? c.producer.leave : c.producer.mem,
        toCycle: toID ? idEnd : exRun,
      })
    }

    memUsed.add(mem)
    lastMem = Math.max(lastMem, mem)
    lastLeave[unit] = Math.max(lastLeave[unit], leave)
    lastRun[unit] = Math.max(lastRun[unit], exRun)
    if (dest) lastWriter.set(regName(dest), timing)

    // 6. Saltos: ¿hay que desviar la captura de la instrucción siguiente?
    if (instr.kind === "branch" || instr.kind === "jump") {
      const resolve = instr.kind === "jump" || config.branchEval === "id" ? idEnd : mem
      let penalty = false
      let guessedTaken = false
      if (instr.kind === "jump") {
        if (config.prediction === "bht") penalty = !bht.has(instr.index)
        else penalty = true
        if (config.prediction === "bht") update(bht, instr, true, config.bhtInit)
        guessedTaken = !penalty
      } else if (config.prediction === "none") {
        penalty = true
      } else if (config.prediction === "nt") {
        penalty = taken
        if (taken) mispredicted += 1
        else predicted += 1
      } else {
        const entry = bht.get(instr.index)
        guessedTaken = entry ? entry.state >= 2 : false
        penalty = guessedTaken !== taken
        if (penalty) mispredicted += 1
        else predicted += 1
        update(bht, instr, taken, config.bhtInit)
      }
      if (penalty) {
        redirectReady = resolve + 1
        const actualNext = taken ? (instr.target ?? instr.index + 1) : instr.index + 1
        // Sin predicción se capta la instrucción de al lado y se espera; con predicción se sigue el camino supuesto.
        const wrongFirst = config.prediction !== "none" && instr.kind === "branch" && guessedTaken ? (instr.target ?? instr.index + 1) : instr.index + 1
        timing.restartNext = actualNext !== wrongFirst
        if (timing.restartNext) timing.ghosts = ghostsFor(program, timing, resolve, config, wrongFirst)
      }
    }
  })

  const cycles = timings.reduce((m, t) => Math.max(m, t.wb), 0)
  const count = timings.length
  const totals = new Map<StallKind, number>()
  const stallList: Stall[] = []
  for (const t of timings) {
    for (const stall of t.stalls) {
      totals.set(stall.kind, (totals.get(stall.kind) ?? 0) + stall.cycles)
      stallList.push(stall)
    }
  }
  stallList.sort((a, b) => a.seq - b.seq)
  const kinds: StallKind[] = ["datos", "estructural", "control", "WAW", "orden"]

  return {
    timings,
    cycles,
    count,
    cpi: count ? cycles / count : 0,
    cpiSteady: count ? (cycles - TRANSIENT) / count : 0,
    truncated,
    stalls: kinds.map((kind) => ({ kind, cycles: totals.get(kind) ?? 0 })),
    stallList,
    routes: routeUses,
    dependencies: dependencies(program),
    bht: [...bht.entries()].map(([index, e]) => ({ index, target: e.target, state: e.state })).sort((a, b) => a.index - b.index),
    mispredicted,
    predicted,
    rename: renamer ? summarizeRename(renamer) : null,
    usesMulti,
  }
}

function update(bht: Map<number, { target: number | null; state: number }>, instr: Instr, taken: boolean, init: number) {
  const entry = bht.get(instr.index) ?? { target: instr.target, state: init }
  entry.state = Math.min(3, Math.max(0, entry.state + (taken ? 1 : -1)))
  bht.set(instr.index, entry)
}

// Instrucciones captadas por el camino equivocado y descartadas al resolverse el salto.
function ghostsFor(program: Instr[], branch: Timing, resolve: number, config: PipelineConfig, first: number): Ghost[] {
  const stages = ["IF", "ID", "EX", "MEM", "WB"]
  const result: Ghost[] = []
  const single = config.prediction === "none" || branch.instr.kind === "jump"
  if (single) {
    // Se capta la de al lado y se queda en IF hasta que se resuelve.
    const instr = program[first]
    if (!instr) return result
    const cells: Cell[] = []
    for (let c = branch.idStart; c <= resolve; c++) cells.push({ cycle: c, label: "IF", wait: false })
    return [{ instr, cells }]
  }
  for (let k = 0; ; k++) {
    const instr = program[first + k]
    const fetch = branch.idStart + k
    if (!instr || fetch > resolve) break
    const cells: Cell[] = []
    for (let s = 0; s < stages.length && fetch + s <= resolve; s++) cells.push({ cycle: fetch + s, label: stages[s], wait: false })
    result.push({ instr, cells })
  }
  return result
}

function summarizeRename(renamer: Renamer): RenameSummary {
  const changed: { arch: string; phys: string }[] = []
  for (const [arch, phys] of renamer.table) if (renamer.initial.get(arch) !== phys) changed.push({ arch, phys })
  changed.sort((a, b) => (a.arch[0] === b.arch[0] ? Number(a.arch.slice(1)) - Number(b.arch.slice(1)) : a.arch < b.arch ? -1 : 1))
  const free = renamer.free
    .slice()
    .sort((a, b) => a.time - b.time || a.seq - b.seq)
    .map((e) => e.phys)
  return { changed, free }
}
