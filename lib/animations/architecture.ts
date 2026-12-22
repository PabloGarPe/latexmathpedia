// Cálculos de las animaciones de Arquitectura de Computadores (#677).

import { simulateCache } from "../tools/digital/cache.ts"
import { parseProgram } from "../tools/digital/mips.ts"
import { BASE_CONFIG, simulate, timingCells, type Cell, type PipelineConfig } from "../tools/digital/pipeline.ts"

// --- Cadena de montaje ---

export type Block = { stage: number; start: number; end: number }
// `items` productos por unas etapas. En cadena avanzan todos a la vez, al ritmo de la más lenta.
export function assembly(stages: number[], items: number) {
  const clock = Math.max(...stages)
  const each = stages.reduce((sum, time) => sum + time, 0)
  const before = stages.map((_, i) => stages.slice(0, i).reduce((sum, time) => sum + time, 0))
  const line = (start: (item: number, stage: number) => number): Block[][] =>
    Array.from({ length: items }, (_, item) => stages.map((time, stage) => ({ stage, start: start(item, stage), end: start(item, stage) + time })))
  return {
    clock,
    apart: { items: line((item, stage) => item * each + before[stage]), latency: each, period: each },
    chained: { items: line((item, stage) => (item + stage) * clock), latency: stages.length * clock, period: clock },
  }
}
// Un producto acaba cuando sale de la última etapa: en cadena, al terminar su ciclo.
export const finished = ({ latency, period }: { latency: number; period: number }, items: number, t: number) => (t < latency ? 0 : Math.min(items, Math.floor((t - latency) / period) + 1))

// --- Cauce de cinco etapas ---

export type PipeRow = { text: string; cells: Cell[]; discarded: boolean }
export type PipeRun = { rows: PipeRow[]; cycles: number; stalls: number; route: { from: [number, number]; to: [number, number] } | null }
function runPipeline(source: string, config: PipelineConfig, registers = new Map<number, bigint>()): PipeRun {
  const parsed = parseProgram(source)
  if (!parsed.ok) throw new Error(parsed.errors[0].message)
  const result = simulate(parsed.program, config, registers)
  const rows = result.timings.flatMap((timing) => [
    { text: timing.instr.text, cells: timingCells(timing, result.usesMulti, config), discarded: false },
    ...timing.ghosts.map((ghost) => ({ text: ghost.instr.text, cells: ghost.cells, discarded: true })),
  ])
  const route = result.routes[0]
  return {
    rows,
    cycles: result.cycles,
    stalls: result.stallList.reduce((sum, stall) => sum + stall.cycles, 0),
    // Sin saltos no hay filas descartadas y la fila es el número de instrucción.
    route: route ? { from: [route.from, route.fromCycle], to: [route.to, route.toCycle] } : null,
  }
}

const REST = "\nor r12, r11, r14\nand r15, r16, r17\nxor r18, r19, r20"
export type HazardId = "libre" | "alu" | "carga"
const HAZARDS: Record<HazardId, string> = {
  libre: `dadd r2, r3, r4\ndsub r1, r10, r9${REST}`,
  alu: `dadd r2, r3, r4\ndsub r1, r10, r2${REST}`,
  carga: `ld r2, 120(r3)\ndsub r1, r10, r2${REST}`,
}
export const hazard = (id: HazardId, forwarding: boolean) => runPipeline(HAZARDS[id], { ...BASE_CONFIG, forwarding: forwarding ? "basic" : "none" })

const BRANCH = "beq r4, r5, target\ndadd r9, r0, r7\ndsub r11, r10, r5\nor r12, r5, r14\ntarget: dadd r7, r1, r3"
// El salto de los apuntes. `guess`: se supone que no salta y se sigue; si no, se espera a saberlo.
export const branch = (guess: boolean, taken: boolean) => runPipeline(BRANCH, { ...BASE_CONFIG, prediction: guess ? "nt" : "none" }, new Map([[4, BigInt(1)], [5, BigInt(taken ? 1 : 2)]]))

// --- Caché ---

export const SIZE = 8
export const PER_LINE = 4
export type Order = "filas" | "columnas"
// La posición que se visita en cada paso; la matriz está guardada por filas.
export const visit = (order: Order, step: number) => {
  const [slow, fast] = [Math.floor(step / SIZE), step % SIZE]
  return order === "filas" ? slow * SIZE + fast : fast * SIZE + slow
}
// La matriz recorrida hasta el paso `step`, con una caché de `lines` líneas donde cada bloque va donde quepa.
export function walk(order: Order, lines: number, step: number) {
  const addresses = Array.from({ length: step + 1 }, (_, i) => visit(order, i))
  const run = simulateCache({ addressBits: 8, cacheBytes: lines * PER_LINE, blockBytes: PER_LINE, ways: lines, policy: "lru" }, addresses)!
  return { current: addresses[step], hit: run.accesses[step].hit, hits: run.hits, cached: new Set(run.contents.flat().filter((block): block is number => block !== null)) }
}

export const CACHE_LINES = 8
// Los bloques pedidos, en orden, con 8 líneas repartidas en conjuntos de `ways`.
export function conflict(blocks: number[], ways: number) {
  const run = simulateCache({ addressBits: 8, cacheBytes: CACHE_LINES * PER_LINE, blockBytes: PER_LINE, ways, policy: "lru" }, blocks.map((block) => block * PER_LINE))!
  return { hits: run.accesses.map(({ hit }) => hit), sets: run.contents.map((tags, set) => tags.map((tag) => (tag === null ? null : tag * run.sets + set))) }
}

// --- Ley de Amdahl ---

export type Part = { id: string; name: string; time: number }
export const PARTS: Part[] = [{ id: "cpu", name: "CPU", time: 20 }, { id: "memoria", name: "Memoria", time: 35 }, { id: "es", name: "E/S", time: 40 }, { id: "otros", name: "Otros", time: 5 }]
export function improve(id: string, speedup: number) {
  const parts = PARTS.map((part) => ({ ...part, time: part.id === id ? part.time / speedup : part.time }))
  const total = parts.reduce((sum, { time }) => sum + time, 0)
  return { parts, total, speedup: PARTS.reduce((sum, { time }) => sum + time, 0) / total }
}
