// CPU del CT: registros de 16 bits, SR (ZCOS + IF), pila en r7, pantalla y teclado mapeados en memoria e interrupciones.
import { compute, flagsNibble } from "./alu.ts"
import type { Program } from "./ct-assembler.ts"
import { decode, format, signExtend8, SP, type Instruction } from "./ct-isa.ts"
import { cyclesOf, execution, FETCH, INTERRUPT, type Micro, type MicroStep } from "./ct-micro.ts"

export const KEYBOARD_DATA = 0xf000
export const KEYBOARD_CONTROL = 0xf001
export const VIDEO_START = 0xf100
export const VIDEO_COLUMNS = 15
export const VIDEO_ROWS = 8
export const KEYBOARD_VECTOR = 5
export const KEYBOARD_BUFFER = 16
export const MAX_STEPS = 20000

export type Flags = { z: 0 | 1; c: 0 | 1; o: 0 | 1; s: 0 | 1; i: 0 | 1 }
export type Key = { ascii: number; scan: number }

export type Machine = {
  memory: Uint16Array
  regs: number[]
  pc: number
  flags: Flags
  halted: boolean
  haltReason: string | null
  cycles: number
  instructions: number
  keyboard: { buffer: Key[]; interrupts: boolean }
  program: Program
}

export type StepRecord = {
  kind: "instruction" | "interrupt"
  number: number
  address: number
  word: number | null
  text: string
  micro: MicroStep[]
  derived: boolean
  cycles: number
  effects: string[]
  changed: { regs: number[]; pc: boolean; flags: boolean; memory: number[] }
}

const hex = (value: number, digits = 4) => value.toString(16).toUpperCase().padStart(digits, "0")
export const MAX_KEYS = KEYBOARD_BUFFER

export function parseKeys(text: string): Key[] {
  return Array.from(text)
    .filter((ch) => ch.codePointAt(0)! < 256)
    .slice(0, MAX_KEYS)
    .map((ch) => ({ ascii: ch.codePointAt(0)!, scan: 0 }))
}

export function createMachine(program: Program, keys: Key[] = []): Machine {
  const memory = new Uint16Array(0x10000)
  for (const line of program.listing) memory[line.address] = line.word
  for (const word of program.data) memory[word.address] = word.value
  const regs = [0, 0, 0, 0, 0, 0, 0, program.stack.top & 0xffff]
  return {
    memory,
    regs,
    pc: program.entry,
    flags: { z: 0, c: 0, o: 0, s: 0, i: 0 },
    halted: false,
    haltReason: null,
    cycles: 0,
    instructions: 0,
    keyboard: { buffer: keys.slice(0, KEYBOARD_BUFFER), interrupts: true },
    program,
  }
}

function readMemory(m: Machine, address: number): number {
  const a = address & 0xffff
  if (a === KEYBOARD_DATA) {
    const key = m.keyboard.buffer.shift()
    return key ? (key.scan << 8) | key.ascii : 0
  }
  if (a === KEYBOARD_CONTROL) return m.keyboard.buffer.length > 0 ? 0x0100 : 0
  return m.memory[a]
}

function writeMemory(m: Machine, address: number, value: number) {
  const a = address & 0xffff
  const v = value & 0xffff
  if (a === KEYBOARD_CONTROL) {
    if (v & 1) m.keyboard.buffer.shift()
    if (v & 2) m.keyboard.buffer.pop()
    if (v & 4) m.keyboard.buffer.length = 0
    if (v & 8) m.keyboard.interrupts = !m.keyboard.interrupts
    return
  }
  if (a === KEYBOARD_DATA) return
  m.memory[a] = v
}

const push = (m: Machine, value: number, touched: number[]) => {
  m.regs[SP] = (m.regs[SP] - 1) & 0xffff
  writeMemory(m, m.regs[SP], value)
  touched.push(m.regs[SP])
}

const pop = (m: Machine) => {
  const value = readMemory(m, m.regs[SP])
  m.regs[SP] = (m.regs[SP] + 1) & 0xffff
  return value
}

const srWord = (f: Flags) => flagsNibble(f) | (f.i << 4)
const setSr = (m: Machine, word: number) => {
  m.flags = { z: ((word >> 3) & 1) as 0 | 1, c: ((word >> 2) & 1) as 0 | 1, o: ((word >> 1) & 1) as 0 | 1, s: (word & 1) as 0 | 1, i: ((word >> 4) & 1) as 0 | 1 }
}
export const flagsText = (f: Flags) => `Z=${f.z} C=${f.c} O=${f.o} S=${f.s} IF=${f.i}`

const condition = (key: string, f: Flags): boolean => {
  switch (key) {
    case "BRC": return f.c === 1
    case "BRNC": return f.c === 0
    case "BRO": return f.o === 1
    case "BRNO": return f.o === 0
    case "BRZ": return f.z === 1
    case "BRNZ": return f.z === 0
    case "BRS": return f.s === 1
    case "BRNS": return f.s === 0
    default: return true
  }
}

function snapshot(m: Machine) {
  return { regs: m.regs.slice(), pc: m.pc, flags: { ...m.flags } }
}

function finish(m: Machine, before: ReturnType<typeof snapshot>, record: Omit<StepRecord, "changed" | "effects" | "number">, touched: number[]): StepRecord {
  const effects: string[] = []
  const regsChanged: number[] = []
  m.regs.forEach((value, i) => {
    if (value !== before.regs[i]) {
      regsChanged.push(i)
      effects.push(`r${i} = ${hex(value)}h`)
    }
  })
  const pcChanged = m.pc !== before.pc
  const flagsChanged = JSON.stringify(before.flags) !== JSON.stringify(m.flags)
  if (flagsChanged) effects.push(flagsText(m.flags))
  for (const address of touched) effects.push(`[${hex(address)}h] = ${hex(m.memory[address & 0xffff])}h`)
  m.cycles += record.cycles
  return { ...record, number: m.instructions, effects, changed: { regs: regsChanged, pc: pcChanged, flags: flagsChanged, memory: touched } }
}

function halt(m: Machine, reason: string) {
  m.halted = true
  m.haltReason = reason
}

export function step(m: Machine): StepRecord | null {
  if (m.halted) return null
  const before = snapshot(m)
  const touched: number[] = []
  // Al terminar una instrucción (FIN), la CPU comprueba la línea INT y el bit IF.
  if (m.keyboard.buffer.length > 0 && m.keyboard.interrupts && m.flags.i === 1) {
    const sr = srWord(m.flags)
    push(m, sr, touched)
    push(m, m.pc, touched)
    m.pc = m.memory[KEYBOARD_VECTOR] & 0xffff
    m.flags.i = 0
    m.instructions++
    return finish(m, before, { kind: "interrupt", address: before.pc, word: null, text: `Interrupción del teclado (vector ${KEYBOARD_VECTOR})`, micro: INTERRUPT, derived: false, cycles: INTERRUPT.length }, touched)
  }
  const program = m.program
  if (m.pc < program.origin || m.pc >= program.codeEnd) {
    halt(m, m.pc === program.codeEnd ? "Fin del programa: el PC llegó al final del código." : `El PC (${hex(m.pc)}h) salió del código.`)
    return null
  }
  const address = m.pc
  const word = m.memory[address]
  const instruction = decode(word)
  if (!instruction) {
    halt(m, `La palabra ${hex(word)}h en ${hex(address)}h no es una instrucción.`)
    return null
  }
  m.pc = (m.pc + 1) & 0xffff
  m.instructions++
  const taken = execute(m, instruction, touched)
  const micro: Micro = execution(instruction, taken)
  return finish(m, before, { kind: "instruction", address, word, text: format(instruction), micro: [...FETCH, ...micro.steps], derived: micro.derived, cycles: cyclesOf(micro) }, touched)
}

/** Ejecuta la instrucción y devuelve si un salto se ha tomado. */
function execute(m: Machine, instruction: Instruction, touched: number[]): boolean {
  const { op, rd, rs1, rs2, imm } = instruction
  const r = m.regs
  const setFlags = (result: ReturnType<typeof compute>) => {
    m.flags = { ...m.flags, z: result.flags.z, c: result.flags.c, o: result.flags.o, s: result.flags.s }
  }
  switch (op.key) {
    case "NOP":
      break
    case "MOV_RR":
      r[rd] = r[rs1]
      break
    case "MOV_RM":
      r[rd] = readMemory(m, r[rs1])
      break
    case "MOV_MR":
      writeMemory(m, r[rd], r[rs1])
      touched.push(r[rd])
      break
    case "MOVL":
      r[rd] = (r[rd] & 0xff00) | (imm & 0xff)
      break
    case "MOVH":
      r[rd] = ((imm & 0xff) << 8) | (r[rd] & 0x00ff)
      break
    case "PUSH":
      push(m, r[rd], touched)
      break
    case "POP":
      r[rd] = pop(m)
      break
    case "ADD": case "SUB": case "AND": case "OR": case "XOR": {
      const result = compute(r[rs1], r[rs2], 16, op.key.toLowerCase() as "add")
      r[rd] = result.result
      setFlags(result)
      break
    }
    case "CMP":
      setFlags(compute(r[rs1], r[rs2], 16, "sub"))
      break
    case "INC": {
      const result = compute(r[rd], 1, 16, "add")
      r[rd] = result.result
      setFlags(result)
      break
    }
    case "DEC": {
      const result = compute(r[rd], 1, 16, "sub")
      r[rd] = result.result
      setFlags(result)
      break
    }
    case "NOT": {
      const flipped = compute(r[rd], 0xffff, 16, "xor") // NOT a = a ⊕ FFFFh
      r[rd] = flipped.result
      setFlags(flipped)
      break
    }
    case "NEG": {
      const result = compute(0, r[rd], 16, "sub")
      r[rd] = result.result
      setFlags(result)
      break
    }
    case "CLI":
      m.flags.i = 0
      break
    case "STI":
      m.flags.i = 1
      break
    case "IRET":
      m.pc = pop(m)
      setSr(m, pop(m))
      break
    case "RET":
      m.pc = pop(m)
      break
    case "CALL":
      push(m, m.pc, touched)
      m.pc = (m.pc + signExtend8(imm)) & 0xffff
      return true
    default: {
      const jump = op.key === "JMP" || condition(op.key, m.flags)
      if (jump) m.pc = (m.pc + signExtend8(imm)) & 0xffff
      return jump
    }
  }
  return false
}

export type Run = { machine: Machine; records: StepRecord[]; truncated: boolean }

/** Ejecuta `steps` pasos desde el principio (la simulación es determinista, así que el estado se puede reconstruir). */
export function run(program: Program, keys: Key[], steps: number): Run {
  const machine = createMachine(program, keys)
  const records: StepRecord[] = []
  const limit = Math.min(steps, MAX_STEPS)
  while (records.length < limit) {
    const record = step(machine)
    if (!record) break
    records.push(record)
  }
  if (!machine.halted && records.length >= MAX_STEPS) halt(machine, `Se alcanzó el máximo de ${MAX_STEPS} pasos (¿un bucle infinito?).`)
  return { machine, records, truncated: records.length >= MAX_STEPS }
}

/** Pasos hasta que el programa termina (o el máximo). */
export function stepsToEnd(program: Program, keys: Key[]): number {
  const machine = createMachine(program, keys)
  let count = 0
  while (count < MAX_STEPS && step(machine)) count++
  return count
}

export function videoText(m: Machine) {
  const cells: { ch: string; fg: number; bg: number }[] = []
  for (let i = 0; i < VIDEO_COLUMNS * VIDEO_ROWS; i++) {
    const word = m.memory[VIDEO_START + i]
    const code = word & 0xff
    cells.push({ ch: code >= 32 && code < 127 ? String.fromCharCode(code) : code === 0 ? " " : "·", fg: (word >> 8) & 7, bg: (word >> 11) & 7 })
  }
  return cells
}
