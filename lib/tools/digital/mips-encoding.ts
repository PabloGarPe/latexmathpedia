// Codificación de MIPS64 (formatos R, I y J) y campos de la instrucción. Las palabras se contrastan en
// los tests con `llvm-mc -triple=mips64` (dmul y ddiv, con -mcpu=mips64r6, como las usan los apuntes).

import type { Instr } from "./mips.ts"

export type Format = "R" | "I" | "J"

type Enc = { format: Format; opcode: number; func?: number; sa?: number; regimm?: number; shift?: boolean; shape: "rd-rs-rt" | "rt-rs-imm" | "rt-imm" | "rt-mem" | "rs-rt-br" | "rs-br" | "rd-rt-sa" | "j" | "nop" }

const R = (func: number, extra: Partial<Enc> = {}): Enc => ({ format: "R", opcode: 0, func, shape: "rd-rs-rt", ...extra })
const I = (opcode: number, shape: Enc["shape"], extra: Partial<Enc> = {}): Enc => ({ format: "I", opcode, shape, ...extra })

export const ENCODINGS: Record<string, Enc> = {
  dadd: R(0x2c), daddu: R(0x2d), dsub: R(0x2e), dsubu: R(0x2f), add: R(0x20), addu: R(0x21), sub: R(0x22), subu: R(0x23),
  and: R(0x24), or: R(0x25), xor: R(0x26), nor: R(0x27), slt: R(0x2a), sltu: R(0x2b),
  dmul: R(0x1c, { sa: 2 }), dmulu: R(0x1d, { sa: 2 }), ddiv: R(0x1e, { sa: 2 }), ddivu: R(0x1f, { sa: 2 }),
  dsll: R(0x38, { shape: "rd-rt-sa", shift: true }), dsrl: R(0x3a, { shape: "rd-rt-sa", shift: true }), dsra: R(0x3b, { shape: "rd-rt-sa", shift: true }),
  sll: R(0x00, { shape: "rd-rt-sa", shift: true }), srl: R(0x02, { shape: "rd-rt-sa", shift: true }), sra: R(0x03, { shape: "rd-rt-sa", shift: true }),
  addi: I(0x08, "rt-rs-imm"), addiu: I(0x09, "rt-rs-imm"), slti: I(0x0a, "rt-rs-imm"), sltiu: I(0x0b, "rt-rs-imm"),
  andi: I(0x0c, "rt-rs-imm"), ori: I(0x0d, "rt-rs-imm"), xori: I(0x0e, "rt-rs-imm"), lui: I(0x0f, "rt-imm"),
  daddi: I(0x18, "rt-rs-imm"), daddiu: I(0x19, "rt-rs-imm"),
  lb: I(0x20, "rt-mem"), lh: I(0x21, "rt-mem"), lw: I(0x23, "rt-mem"), lbu: I(0x24, "rt-mem"), lhu: I(0x25, "rt-mem"), lwu: I(0x27, "rt-mem"), ld: I(0x37, "rt-mem"),
  sb: I(0x28, "rt-mem"), sh: I(0x29, "rt-mem"), sw: I(0x2b, "rt-mem"), sd: I(0x3f, "rt-mem"),
  beq: I(0x04, "rs-rt-br"), bne: I(0x05, "rs-rt-br"), beqz: I(0x04, "rs-br"), bnez: I(0x05, "rs-br"),
  blez: I(0x06, "rs-br"), bgtz: I(0x07, "rs-br"), bltz: I(0x01, "rs-br", { regimm: 0 }), bgez: I(0x01, "rs-br", { regimm: 1 }),
  j: { format: "J", opcode: 0x02, shape: "j" },
  nop: R(0x00, { shape: "nop" }),
}

export type Fields = { name: string; bits: number; value: number }[]

export type Encoded = {
  index: number
  text: string
  format: Format
  word: number // sin signo, 32 bits
  fields: Fields
  note: string | null
}

const u = (value: number, bits: number) => {
  const mod = 2 ** bits
  return ((value % mod) + mod) % mod
}
export const hex = (value: number, digits: number) => value.toString(16).toUpperCase().padStart(digits, "0")
export const bin = (value: number, bits: number) => value.toString(2).padStart(bits, "0")

export type EncodeError = { line: number; message: string }

export function encodeProgram(program: Instr[], base: number): { ok: true; items: Encoded[] } | { ok: false; errors: EncodeError[] } {
  const items: Encoded[] = []
  const errors: EncodeError[] = []
  for (const instr of program) {
    const enc = ENCODINGS[instr.op]
    if (!enc) {
      errors.push({ line: instr.line, message: `«${instr.op}» no tiene codificación en esta herramienta (coma flotante).` })
      continue
    }
    const reg = (i: number) => instr.srcs[i]?.n ?? 0
    const dest = instr.dest?.n ?? 0
    let fields: Fields = []
    let note: string | null = null
    const imm16 = (value: number, label: string) => {
      if (value < -32768 || value > 65535) errors.push({ line: instr.line, message: `El inmediato ${value} de «${instr.text}» no cabe en 16 bits.` })
      note = note ?? label
      return u(value, 16)
    }
    switch (enc.shape) {
      case "rd-rs-rt":
        fields = [["op", 6, 0], ["rs", 5, reg(0)], ["rt", 5, reg(1)], ["rd", 5, dest], ["sa", 5, enc.sa ?? 0], ["func", 6, enc.func!]].map(([name, bits, value]) => ({ name: name as string, bits: bits as number, value: value as number }))
        break
      case "rd-rt-sa":
        if (instr.imm < 0 || instr.imm > 31) errors.push({ line: instr.line, message: `El desplazamiento de «${instr.text}» debe estar entre 0 y 31.` })
        fields = [["op", 6, 0], ["rs", 5, 0], ["rt", 5, reg(0)], ["rd", 5, dest], ["sa", 5, u(instr.imm, 5)], ["func", 6, enc.func!]].map(([name, bits, value]) => ({ name: name as string, bits: bits as number, value: value as number }))
        break
      case "nop":
        fields = [["op", 6, 0], ["rs", 5, 0], ["rt", 5, 0], ["rd", 5, 0], ["sa", 5, 0], ["func", 6, 0]].map(([name, bits, value]) => ({ name: name as string, bits: bits as number, value: value as number }))
        note = "nop = sll r0, r0, 0"
        break
      case "rt-rs-imm":
        fields = [["op", 6, enc.opcode], ["rs", 5, reg(0)], ["rt", 5, dest], ["inmediato", 16, imm16(instr.imm, "")]].map(([name, bits, value]) => ({ name: name as string, bits: bits as number, value: value as number }))
        break
      case "rt-imm":
        fields = [["op", 6, enc.opcode], ["rs", 5, 0], ["rt", 5, dest], ["inmediato", 16, imm16(instr.imm, "")]].map(([name, bits, value]) => ({ name: name as string, bits: bits as number, value: value as number }))
        break
      case "rt-mem": {
        const store = instr.kind === "store"
        const rt = store ? reg(0) : dest
        const rs = store ? reg(1) : reg(0)
        fields = [["op", 6, enc.opcode], ["rs", 5, rs], ["rt", 5, rt], ["desplazamiento", 16, imm16(instr.imm, "")]].map(([name, bits, value]) => ({ name: name as string, bits: bits as number, value: value as number }))
        note = `Dirección efectiva = r${rs} + ${instr.imm}`
        break
      }
      case "rs-rt-br":
      case "rs-br": {
        const offset = (instr.target ?? instr.index + 1) - (instr.index + 1)
        const two = enc.shape === "rs-rt-br"
        const rt = two ? reg(1) : enc.regimm ?? 0
        fields = [["op", 6, enc.opcode], ["rs", 5, reg(0)], [enc.regimm != null ? "rt (código)" : "rt", 5, rt], ["desplazamiento", 16, imm16(offset, "")]].map(([name, bits, value]) => ({ name: name as string, bits: bits as number, value: value as number }))
        const pc4 = base + 4 * (instr.index + 1)
        note = `Destino = PC + 4 + 4·${offset} = ${hex(pc4 + 4 * offset, 8)}h`
        if (!two && enc.regimm == null && (instr.op === "beqz" || instr.op === "bnez")) note += ` (${instr.op} es ${instr.op === "beqz" ? "beq" : "bne"} con r0)`
        break
      }
      case "j": {
        const address = base + 4 * (instr.target ?? 0)
        fields = [["op", 6, enc.opcode], ["inmediato", 26, u(Math.floor(address / 4), 26)]].map(([name, bits, value]) => ({ name: name as string, bits: bits as number, value: value as number }))
        note = `Destino = PC[63:28] ‖ inmediato·4 = ${hex(address, 8)}h`
        break
      }
    }
    let word = 0
    for (const field of fields) word = word * 2 ** field.bits + field.value
    items.push({ index: instr.index, text: instr.text, format: enc.format, word, fields, note })
  }
  return errors.length ? { ok: false, errors } : { ok: true, items }
}

// Desensamblado de una palabra de 32 bits (solo las instrucciones de la tabla).
export function decodeWord(word: number): { text: string; format: Format; fields: Fields } | null {
  const op = Math.floor(word / 2 ** 26) % 64
  const rs = Math.floor(word / 2 ** 21) % 32
  const rt = Math.floor(word / 2 ** 16) % 32
  const rd = Math.floor(word / 2 ** 11) % 32
  const sa = Math.floor(word / 2 ** 6) % 32
  const func = word % 64
  const imm = word % 65536
  const signed = imm >= 32768 ? imm - 65536 : imm
  const field = (name: string, bits: number, value: number) => ({ name, bits, value })
  if (word === 0) return { text: "nop", format: "R", fields: [field("op", 6, 0), field("rs", 5, 0), field("rt", 5, 0), field("rd", 5, 0), field("sa", 5, 0), field("func", 6, 0)] }
  if (op === 0) {
    const name = Object.keys(ENCODINGS).find((k) => {
      const e = ENCODINGS[k]
      return e.format === "R" && e.shape !== "nop" && e.func === func && (e.sa == null || e.sa === sa)
    })
    if (!name) return null
    const e = ENCODINGS[name]
    const fields = [field("op", 6, 0), field("rs", 5, rs), field("rt", 5, rt), field("rd", 5, rd), field("sa", 5, sa), field("func", 6, func)]
    return { text: e.shift ? `${name} r${rd}, r${rt}, ${sa}` : `${name} r${rd}, r${rs}, r${rt}`, format: "R", fields }
  }
  if (op === 2) return { text: `j ${word % 2 ** 26}·4`, format: "J", fields: [field("op", 6, 2), field("inmediato", 26, word % 2 ** 26)] }
  const fields = [field("op", 6, op), field("rs", 5, rs), field("rt", 5, rt), field("inmediato", 16, imm)]
  if (op === 1) {
    const name = rt === 0 ? "bltz" : rt === 1 ? "bgez" : null
    return name ? { text: `${name} r${rs}, ${signed}`, format: "I", fields } : null
  }
  const name = Object.keys(ENCODINGS).find((k) => ENCODINGS[k].format === "I" && ENCODINGS[k].opcode === op && ENCODINGS[k].regimm == null && k !== "beqz" && k !== "bnez")
  if (!name) return null
  const e = ENCODINGS[name]
  if (e.shape === "rt-mem") return { text: `${name} r${rt}, ${signed}(r${rs})`, format: "I", fields }
  if (e.shape === "rs-rt-br") return { text: `${name} r${rs}, r${rt}, ${signed}`, format: "I", fields }
  if (e.shape === "rs-br") return { text: `${name} r${rs}, ${signed}`, format: "I", fields }
  if (e.shape === "rt-imm") return { text: `${name} r${rt}, ${imm}`, format: "I", fields }
  return { text: `${name} r${rt}, r${rs}, ${signed}`, format: "I", fields }
}

// Control del camino de datos monociclo para cada tipo de instrucción.
export const CONTROL_ROWS = [
  { kind: "Aritmética R", regDst: "rd", aluSrc: "registro", memToReg: "ALU", regWrite: 1, memRead: 0, memWrite: 0, branch: 0 },
  { kind: "Aritmética con inmediato", regDst: "rt", aluSrc: "inmediato", memToReg: "ALU", regWrite: 1, memRead: 0, memWrite: 0, branch: 0 },
  { kind: "Carga (ld, lw…)", regDst: "rt", aluSrc: "inmediato", memToReg: "memoria", regWrite: 1, memRead: 1, memWrite: 0, branch: 0 },
  { kind: "Almacenamiento (sd, sw…)", regDst: "—", aluSrc: "inmediato", memToReg: "—", regWrite: 0, memRead: 0, memWrite: 1, branch: 0 },
  { kind: "Salto condicional", regDst: "—", aluSrc: "registro", memToReg: "—", regWrite: 0, memRead: 0, memWrite: 0, branch: 1 },
  { kind: "Salto incondicional", regDst: "—", aluSrc: "—", memToReg: "—", regWrite: 0, memRead: 0, memWrite: 0, branch: 1 },
] as const

export function controlRowFor(instr: Instr): (typeof CONTROL_ROWS)[number] {
  if (instr.kind === "load") return CONTROL_ROWS[2]
  if (instr.kind === "store") return CONTROL_ROWS[3]
  if (instr.kind === "branch") return CONTROL_ROWS[4]
  if (instr.kind === "jump") return CONTROL_ROWS[5]
  const spec = ENCODINGS[instr.op]
  return spec && spec.shape === "rd-rs-rt" ? CONTROL_ROWS[0] : CONTROL_ROWS[1]
}
