// Juego de instrucciones del Computador Teórico (CT) de FCR: instrucciones de 16 bits, 5 bits de código.
//
// Los apuntes no traen la tabla de codificación completa («al final del tema se mostrarán prototipos…» no llega), así que
// cada código lleva `confirmed`: true si sale tal cual del texto o de los ejercicios, false si se ha deducido por el patrón
// (p. ej. el orden de CLI, STI, IRET o los saltos condicionales). Esta tabla es el único sitio que hay que corregir.
import { toHex } from "./alu.ts"

export type Form = "none" | "rr" | "rm" | "mr" | "ri" | "r1" | "rrr" | "cmp" | "branch"

export type Op = {
  /** Clave única (MOV tiene tres). */
  key: string
  mnemonic: string
  form: Form
  /** Los 5 bits más significativos. */
  code: number
  /** Para los saltos condicionales, los 3 bits siguientes (`Cond`). */
  cond?: number
  confirmed: boolean
  evidence: string
}

const op = (key: string, mnemonic: string, form: Form, code: number, confirmed: boolean, evidence: string, cond?: number): Op => ({ key, mnemonic, form, code, confirmed, evidence, cond })

export const OPS: Op[] = [
  op("NOP", "NOP", "none", 0b00000, true, "Texto del tema V"),
  op("MOV_RR", "MOV", "rr", 0b00001, true, "Ejercicio 1 del tema V"),
  op("MOV_RM", "MOV", "rm", 0b00010, true, "Ejercicio 1 del tema V"),
  op("MOV_MR", "MOV", "mr", 0b00011, true, "Ejercicio 1 del tema V"),
  op("MOVL", "MOVL", "ri", 0b00100, true, "Ejemplo «mover 260 a r5»"),
  op("MOVH", "MOVH", "ri", 0b00101, true, "Ejemplo «mover 260 a r5»"),
  op("PUSH", "PUSH", "r1", 0b00110, false, "Deducido: POP es 00111"),
  op("POP", "POP", "r1", 0b00111, true, "Texto del tema V"),
  op("AND", "AND", "rrr", 0b01000, true, "Texto del tema V"),
  op("SUB", "SUB", "rrr", 0b01001, true, "Ejercicio 1 del tema V"),
  op("OR", "OR", "rrr", 0b01010, true, "Ejemplo «5478h»"),
  op("ADD", "ADD", "rrr", 0b01011, false, "Deducido: queda libre entre OR y XOR"),
  op("XOR", "XOR", "rrr", 0b01100, true, "Ejemplo del máximo compilado"),
  op("CMP", "CMP", "cmp", 0b01101, true, "Ejercicio 1 del tema V"),
  op("NOT", "NOT", "r1", 0b10000, true, "Texto del tema V"),
  op("INC", "INC", "r1", 0b10001, true, "Ejemplo del máximo compilado"),
  op("DEC", "DEC", "r1", 0b10010, true, "Ejercicio 1 del tema V"),
  op("NEG", "NEG", "r1", 0b10011, true, "Texto del tema V"),
  op("CLI", "CLI", "none", 0b10100, false, "Deducido del orden CLI, STI, IRET, INT"),
  op("STI", "STI", "none", 0b10101, false, "Deducido del orden CLI, STI, IRET, INT"),
  op("IRET", "IRET", "none", 0b10110, false, "Deducido del orden CLI, STI, IRET, INT"),
  op("JMP", "JMP", "branch", 0b11000, true, "Ejercicio 1 del tema V", 0b000),
  op("RET", "RET", "none", 0b11011, false, "Deducido: CALL es 11010"),
  op("CALL", "CALL", "branch", 0b11010, true, "Ejercicio 10 del tema V", 0b000),
  op("BRC", "BRC", "branch", 0b11110, false, "Deducido: Cond = indicador (C, O, Z, S) + negación", 0b000),
  op("BRNC", "BRNC", "branch", 0b11110, false, "Deducido: Cond = indicador (C, O, Z, S) + negación", 0b001),
  op("BRO", "BRO", "branch", 0b11110, false, "Deducido: Cond = indicador (C, O, Z, S) + negación", 0b010),
  op("BRNO", "BRNO", "branch", 0b11110, true, "Ejercicio 1 del tema V", 0b011),
  op("BRZ", "BRZ", "branch", 0b11110, true, "Ejercicio 3 del tema V", 0b100),
  op("BRNZ", "BRNZ", "branch", 0b11110, true, "Ejercicio 2 del tema V", 0b101),
  op("BRS", "BRS", "branch", 0b11110, false, "Deducido: Cond = indicador (C, O, Z, S) + negación", 0b110),
  op("BRNS", "BRNS", "branch", 0b11110, true, "Ejemplo del máximo compilado", 0b111),
]

export const OP_BY_KEY: Record<string, Op> = Object.fromEntries(OPS.map((o) => [o.key, o]))

export const REGISTERS = 8
export const SP = 7

export type Instruction = { op: Op; rd: number; rs1: number; rs2: number; imm: number }

export const signExtend8 = (value: number) => (value & 0x80 ? (value & 0xff) - 256 : value & 0xff)

export function encode(instruction: Instruction): number {
  const { op: o, rd, rs1, rs2, imm } = instruction
  const head = o.code << 11
  switch (o.form) {
    case "none":
      return head
    case "rr":
    case "rm":
    case "mr":
      return head | (rd << 8) | (rs1 << 5)
    case "ri":
      return head | (rd << 8) | (imm & 0xff)
    case "r1":
      return head | (rd << 8)
    case "rrr":
      return head | (rd << 8) | (rs1 << 5) | (rs2 << 2)
    case "cmp":
      return head | (rs1 << 8) | (rs2 << 5)
    case "branch":
      return head | ((o.cond ?? 0) << 8) | (imm & 0xff)
  }
}

/** `null` si la palabra no es ninguna instrucción conocida. */
export function decode(word: number): Instruction | null {
  const code = (word >> 11) & 31
  const cond = (word >> 8) & 7
  const o = OPS.find((candidate) => candidate.code === code && (code !== 0b11110 || candidate.cond === cond))
  if (!o) return null
  const a = (word >> 8) & 7
  const b = (word >> 5) & 7
  const c = (word >> 2) & 7
  switch (o.form) {
    case "rr":
    case "rm":
    case "mr":
      return { op: o, rd: a, rs1: b, rs2: 0, imm: 0 }
    case "ri":
      return { op: o, rd: a, rs1: 0, rs2: 0, imm: word & 0xff }
    case "r1":
      return { op: o, rd: a, rs1: 0, rs2: 0, imm: 0 }
    case "rrr":
      return { op: o, rd: a, rs1: b, rs2: c, imm: 0 }
    case "cmp":
      return { op: o, rd: 0, rs1: a, rs2: b, imm: 0 }
    case "branch":
      return { op: o, rd: 0, rs1: 0, rs2: 0, imm: signExtend8(word & 0xff) }
    default:
      return { op: o, rd: 0, rs1: 0, rs2: 0, imm: 0 }
  }
}

export const reg = (n: number) => `r${n}`

export function format(instruction: Instruction): string {
  const { op: o, rd, rs1, rs2, imm } = instruction
  switch (o.form) {
    case "none":
      return o.mnemonic
    case "rr":
      return `MOV ${reg(rd)}, ${reg(rs1)}`
    case "rm":
      return `MOV ${reg(rd)}, [${reg(rs1)}]`
    case "mr":
      return `MOV [${reg(rd)}], ${reg(rs1)}`
    case "ri":
      return `${o.mnemonic} ${reg(rd)}, ${toHex(imm, 8)}h`
    case "r1":
      return `${o.mnemonic} ${reg(rd)}`
    case "rrr":
      return `${o.mnemonic} ${reg(rd)}, ${reg(rs1)}, ${reg(rs2)}`
    case "cmp":
      return `CMP ${reg(rs1)}, ${reg(rs2)}`
    case "branch":
      return `${o.mnemonic} ${imm}`
  }
}

export const wordHex = (word: number) => toHex(word, 16)
export const wordBinary = (word: number) => word.toString(2).padStart(16, "0").replace(/(.{4})(?=.)/g, "$1 ")
