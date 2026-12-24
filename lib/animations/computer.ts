import { compute, toHex, toSigned } from "../tools/digital/alu.ts"
import { assemble } from "../tools/digital/ct-assembler.ts"
import { createMachine, step } from "../tools/digital/ct-cpu.ts"
import { encode, format, OP_BY_KEY, type Instruction } from "../tools/digital/ct-isa.ts"
import { execution, FETCH, type MicroStep } from "../tools/digital/ct-micro.ts"

// Cálculos de las animaciones de circuitos y del Computador Teórico (#685), sobre los simuladores de las herramientas.

export const hex = (value: number) => toHex(value, 16)
export type Bit = 0 | 1
export const flip = (bit: Bit): Bit => (bit ? 0 : 1)

// --- Sumar ----------------------------------------------------------------------------------------------------------------

export const WORD = 4
export const bitsOf = (value: number) => Array.from({ length: WORD }, (_, i) => ((value >> i) & 1) as Bit)
export function addition(a: number, b: number) {
  const { result, flags, stages, carryOut } = compute(a, b, WORD, "add")
  return { result, flags, stages, carryOut, signed: [a, b, result].map((value) => toSigned(value, WORD)) }
}

// --- Recordar ---------------------------------------------------------------------------------------------------------------

export type Latch = { s: Bit; r: Bit; q: Bit; nq: Bit }
const nor = (a: Bit, b: Bit): Bit => (a || b ? 0 : 1)
// Dos puertas NOR con la salida de cada una en la entrada de la otra, hasta que dejan de cambiar.
export function settle({ s, r, q, nq }: Latch): Latch {
  for (let i = 0; i < 4; i++) {
    q = nor(r, nq)
    nq = nor(s, q)
  }
  return { s, r, q, nq }
}

export const SLOTS = 24
export const PERIOD = 4
// El flanco ascendente cae en mitad del hueco 1, 5, 9…
export const isEdge = (slot: number) => slot % PERIOD === 1
export const firstData: Bit[] = [..."011100101111000100111110"].map((bit) => Number(bit) as Bit)
// Valor de Q al acabar cada hueco: el que tenía D en el último flanco.
export function sampled(data: Bit[]): Bit[] {
  let q: Bit = 0
  return data.map((value, slot) => (q = isEdge(slot) ? value : q))
}
// Cambios de D que Q no llega a ver: los que se deshacen antes del siguiente flanco.
export const changes = (values: Bit[]) => values.slice(1).filter((value, i) => value !== values[i]).length

// --- Un programa son números ----------------------------------------------------------------------------------------------------

export const ORIGIN = 0x0100
export type LoopStep = { phase: 0 | 1 | 2; pc: number; at: number; ir: number | null; regs: [number, number]; zero: boolean; text: string }
export type Doubling = { words: { address: number; word: number; text: string }[]; steps: LoopStep[]; result: number }
// r0 baja de n a 0 y, en cada vuelta, r1 sube dos: al acabar, r1 = 2n. Solo usa códigos que salen en los apuntes.
export function doubling(n: number): Doubling {
  const assembled = assemble(`ORIGEN 0100h\nINICIO inicio\n.PILA 10h\n.CODIGO\ninicio: MOVL r0, ${n}\nbucle: INC r1\nINC r1\nDEC r0\nBRNZ bucle\nFIN`)
  if (!assembled.ok) throw new Error(assembled.errors.map(({ message }) => message).join())
  const { program } = assembled
  const words = program.listing.map(({ address, word, source }) => ({ address, word, text: source.replace(/^\w+:\s*/, "") }))
  const machine = createMachine(program)
  const steps: LoopStep[] = []
  let ir: number | null = null
  for (;;) {
    const before = { pc: machine.pc, regs: [machine.regs[0], machine.regs[1]] as [number, number], zero: machine.flags.z === 1 }
    const record = step(machine)
    if (!record || record.word === null) break
    const base = { at: record.address, text: record.text }
    steps.push({ ...base, ...before, phase: 0, ir })
    ir = record.word
    steps.push({ ...base, ...before, phase: 1, pc: before.pc + 1, ir })
    steps.push({ ...base, phase: 2, pc: machine.pc, ir, regs: [machine.regs[0], machine.regs[1]], zero: machine.flags.z === 1 })
  }
  return { words, steps, result: machine.regs[1] }
}

// --- Por dentro de una instrucción -------------------------------------------------------------------------------------------------

export type Part = "R1" | "R2" | "PC" | "MAR" | "MDR" | "TMPE" | "TMPS" | "IR"
export type Move = { from: Part | "ALU" | "MEM"; to: Part | "ALU" | "MEM"; value: number }
export type Cycle = { signals: string[]; note: string; fetch: boolean; bus: number | null; moves: Move[]; parts: Record<Part, number | null>; data: number }
export type Trace = { text: string; word: number; address: number; cycles: Cycle[] }
const make = (key: string, rd: number, rs1: number, rs2 = 0): Instruction => ({ op: OP_BY_KEY[key], rd, rs1, rs2, imm: 0 })
// `address`: la posición de memoria con el dato, y `data`, lo que guarda al empezar.
export const INSTRUCTIONS = [
  { value: "resta", text: "SUB r1, r1, r2", instruction: make("SUB", 1, 1, 2), r1: 0x0007, r2: 0x0003, address: 0x3a20, data: 0x0000 },
  { value: "leer", text: "MOV r1, [r2]", instruction: make("MOV_RM", 1, 2), r1: 0x0007, r2: 0x3a20, address: 0x3a20, data: 0x00ff },
  { value: "escribir", text: "MOV [r1], r2", instruction: make("MOV_MR", 1, 2), r1: 0x3a20, r2: 0x0001, address: 0x3a20, data: 0x0000 },
]
const NAMES = ["El PC va al MAR", "El PC apunta a la siguiente", "La instrucción llega al IR"]
export const phaseName = (index: number) => NAMES[index]

// Ejecuta las señales de control ciclo a ciclo. La memoria tarda: lo que se pide en un ciclo está en el MDR al acabar el
// siguiente, y lo que se escribe queda guardado también al acabar el siguiente.
export function trace(id: string): Trace {
  const chosen = INSTRUCTIONS.find(({ value }) => value === id)!
  const word = encode(chosen.instruction)
  const memory = new Map([[ORIGIN, word], [chosen.address, chosen.data]])
  const parts: Record<Part, number | null> = { R1: chosen.r1, R2: chosen.r2, PC: ORIGIN, MAR: null, MDR: null, TMPE: null, TMPS: null, IR: null }
  let pending: { kind: "READ" | "WRITE"; address: number } | null = null
  const run = ({ signals, note }: MicroStep, fetch: boolean): Cycle => {
    const moves: Move[] = []
    const set = (name: string, value: number) => (parts[name as Part] = value & 0xffff)
    const waiting = pending
    pending = null
    if (signals.includes("TMPE_CLR")) set("TMPE", 0)
    const source = signals.find((signal) => signal.endsWith("-IB"))?.slice(0, -3) as Part | undefined
    const bus = source ? parts[source]! : null
    const operation = signals.find((signal) => signal === "ADD" || signal === "SUB")
    if (operation && bus !== null) {
      const result = operation === "ADD" ? parts.TMPE! + bus + (signals.includes("CARRY_IN") ? 1 : 0) : parts.TMPE! - bus
      moves.push({ from: source!, to: "ALU", value: bus }, { from: "TMPE", to: "ALU", value: parts.TMPE! }, { from: "ALU", to: "TMPS", value: result & 0xffff })
      set("TMPS", result)
    }
    for (const target of signals.filter((signal) => signal.startsWith("IB-")).map((signal) => signal.slice(3) as Part)) {
      moves.push({ from: source!, to: target, value: bus! })
      set(target, bus!)
    }
    if (waiting?.kind === "READ") {
      const value = memory.get(waiting.address) ?? 0
      moves.push({ from: "MEM", to: "MDR", value })
      set("MDR", value)
    }
    if (waiting?.kind === "WRITE") {
      moves.push({ from: "MDR", to: "MEM", value: parts.MDR! })
      memory.set(waiting.address, parts.MDR!)
    }
    for (const kind of ["READ", "WRITE"] as const) if (signals.includes(kind)) pending = { kind, address: parts.MAR! }
    return { signals, note: note ?? "", fetch, bus, moves, parts: { ...parts }, data: memory.get(chosen.address)! }
  }
  const cycles = [...FETCH.map((micro) => run(micro, true)), ...execution(chosen.instruction, false).steps.map((micro) => run(micro, false))]
  return { text: format(chosen.instruction), word, address: chosen.address, cycles }
}

// --- Preguntar o que te avisen --------------------------------------------------------------------------------------------------------

export const TIME = 24
export const firstKeys = [6, 15]
export type Task = "trabajo" | "pregunta" | "lee" | "salva" | "rutina" | "vuelve"
// Qué hace la CPU en cada instante con las pulsaciones dadas. `polling`: pregunta sin parar.
export function schedule(keys: number[], polling: boolean): Task[] {
  let [pending, stage] = [0, 0]
  return Array.from({ length: TIME }, (_, time) => {
    if (keys.includes(time - 1)) pending++
    if (polling) {
      if (!pending) return "pregunta"
      pending--
      return "lee"
    }
    if (stage) {
      stage = (stage + 1) % 3
      return stage ? "rutina" : "vuelve"
    }
    if (!pending) return "trabajo"
    pending--
    stage = 1
    return "salva"
  })
}
export const count = (tasks: Task[], task: Task) => tasks.filter((item) => item === task).length
