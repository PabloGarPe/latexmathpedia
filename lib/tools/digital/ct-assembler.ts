// Ensamblador del CT con las directivas de los apuntes: ORIGEN, INICIO, .PILA, .DATOS (VALOR), .CODIGO, PROCEDIMIENTO/FINP y FIN.
import { encode, OP_BY_KEY, OPS, type Instruction, type Op, type Form } from "./ct-isa.ts"

export const DEFAULT_ORIGIN = 0x0100
export const DEFAULT_STACK = 0x20
export const VECTOR_TABLE_SIZE = 0x100
export const IO_START = 0xf000
export const MAX_SOURCE_LINES = 400

export type AsmError = { line: number; message: string }

export type ListingLine = { line: number; address: number; word: number; source: string; op: Op }
export type DataWord = { address: number; value: number; label: string | null; line: number }

export type Program = {
  origin: number
  entry: number
  /** Primera dirección después de la última instrucción. */
  codeEnd: number
  listing: ListingLine[]
  data: DataWord[]
  labels: Record<string, number>
  stack: { start: number; size: number; top: number }
}

export type AssembleResult = { ok: true; program: Program } | { ok: false; errors: AsmError[] }

export function parseNumber(token: string): number | null {
  const t = token.trim()
  if (/^[-+]?\d+$/.test(t)) return Number(t)
  if (/^0x[0-9a-f]+$/i.test(t)) return parseInt(t.slice(2), 16)
  if (/^[-+]?[0-9][0-9a-f]*h$/i.test(t)) {
    const sign = t.startsWith("-") ? -1 : 1
    return sign * parseInt(t.replace(/^[-+]/, "").slice(0, -1), 16)
  }
  if (/^[01]+b$/i.test(t)) return parseInt(t.slice(0, -1), 2)
  const char = /^'(.)'$/.exec(t)
  if (char) return char[1].charCodeAt(0)
  return null
}

function stripComment(line: string) {
  let inString = false
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') inString = !inString
    if (line[i] === ";" && !inString) return line.slice(0, i)
  }
  return line
}

function parseRegister(token: string): number | null {
  const m = /^r([0-7])$/i.exec(token.trim())
  return m ? Number(m[1]) : null
}

function splitItems(text: string): string[] {
  const items: string[] = []
  let current = ""
  let inString = false
  for (const ch of text) {
    if (ch === '"') inString = !inString
    if (ch === "," && !inString) {
      items.push(current.trim())
      current = ""
    } else current += ch
  }
  if (current.trim() !== "" || items.length > 0) items.push(current.trim())
  return items
}

type CodeItem = { line: number; source: string; mnemonic: string; operands: string; index: number }
type DataItem = { line: number; label: string; items: string[] }

export function assemble(source: string): AssembleResult {
  const errors: AsmError[] = []
  const rawLines = source.split("\n")
  if (rawLines.length > MAX_SOURCE_LINES) return { ok: false, errors: [{ line: MAX_SOURCE_LINES + 1, message: `Como mucho ${MAX_SOURCE_LINES} líneas.` }] }
  const labels: Record<string, number> = {}
  const labelLines: Record<string, number> = {}
  const pendingCodeLabels: { name: string; index: number; line: number }[] = []
  const code: CodeItem[] = []
  const data: DataItem[] = []
  let origin = DEFAULT_ORIGIN
  let stackSize = DEFAULT_STACK
  let entryLabel: { name: string; line: number } | null = null
  let section: "code" | "data" = "code"
  const fail = (line: number, message: string) => errors.push({ line, message })

  lineLoop: for (const [i, raw] of rawLines.entries()) {
    const line = i + 1
    let text = stripComment(raw).trim()
    if (text === "") continue
    const upper = text.toUpperCase()
    if (upper === "FIN") break lineLoop
    if (upper === "FINP") continue
    if (upper === ".DATOS") {
      section = "data"
      continue
    }
    if (upper === ".CODIGO" || upper === ".CÓDIGO") {
      section = "code"
      continue
    }
    let m = /^ORIGEN\s+(\S+)$/i.exec(text)
    if (m) {
      const value = parseNumber(m[1])
      if (value == null || value < 0 || value > 0xffff) fail(line, "ORIGEN espera una dirección, p. ej. 0100h.")
      else origin = value
      continue
    }
    m = /^INICIO\s+(\S+)$/i.exec(text)
    if (m) {
      entryLabel = { name: m[1], line }
      continue
    }
    m = /^\.PILA\s+(\S+)$/i.exec(text)
    if (m) {
      const value = parseNumber(m[1])
      if (value == null || value < 1 || value > 0x1000) fail(line, ".PILA espera el tamaño en palabras (de 1 a 1000h).")
      else stackSize = value
      continue
    }
    m = /^PROCEDIMIENTO\s+([A-Za-z_]\w*)$/i.exec(text)
    if (m) {
      section = "code"
      pendingCodeLabels.push({ name: m[1], index: code.length, line })
      continue
    }
    if (section === "data") {
      m = /^([A-Za-z_]\w*)\s+VALOR\s+(.+)$/i.exec(text)
      if (!m) {
        fail(line, "En .DATOS cada línea es «nombre VALOR valor, valor…».")
        continue
      }
      data.push({ line, label: m[1], items: splitItems(m[2]) })
      continue
    }
    // Código: una o varias etiquetas «nombre:» y, opcionalmente, una instrucción.
    for (;;) {
      const label = /^([A-Za-z_]\w*)\s*:\s*(.*)$/.exec(text)
      if (!label) break
      pendingCodeLabels.push({ name: label[1], index: code.length, line })
      text = label[2].trim()
    }
    if (text === "") continue
    const parts = /^(\S+)\s*(.*)$/.exec(text) as RegExpExecArray
    code.push({ line, source: text, mnemonic: parts[1].toUpperCase(), operands: parts[2].trim(), index: code.length })
  }

  if (origin < VECTOR_TABLE_SIZE) fail(1, `ORIGEN debe ser al menos 0100h: la tabla de vectores de interrupción ocupa 0000h–00FFh.`)
  // Direcciones: código, datos y pila, uno detrás de otro.
  for (const item of pendingCodeLabels) addLabel(item.name, origin + item.index, item.line)
  const dataStart = origin + code.length
  let cursor = dataStart
  const dataWords: DataWord[] = []
  for (const item of data) {
    addLabel(item.label, cursor, item.line)
    const startOfItem = cursor
    for (const token of item.items) {
      if (/^".*"$/.test(token)) {
        for (const ch of Array.from(token.slice(1, -1))) dataWords.push({ address: cursor++, value: ch.codePointAt(0)! & 0xffff, label: cursor - 1 === startOfItem ? item.label : null, line: item.line })
      } else {
        const value = parseNumber(token)
        if (value == null || value < -32768 || value > 65535) fail(item.line, `«${token}» no es un valor de 16 bits.`)
        dataWords.push({ address: cursor++, value: (value ?? 0) & 0xffff, label: cursor - 1 === startOfItem ? item.label : null, line: item.line })
      }
    }
  }
  const stackStart = cursor
  const stackTop = stackStart + stackSize
  if (stackTop > 0x10000 || (stackTop > IO_START && origin < IO_START)) fail(1, `El programa, los datos y la pila llegan a F000h, donde empiezan los periféricos.`)

  function addLabel(name: string, address: number, line: number) {
    if (name in labels) fail(line, `La etiqueta «${name}» ya está definida en la línea ${labelLines[name]}.`)
    else {
      labels[name] = address
      labelLines[name] = line
    }
  }

  const evaluate = (text: string, line: number): number | null => {
    const tokens = text.trim().split(/\s+/)
    const head = tokens[0].toUpperCase()
    if (head === "BYTEBAJO" || head === "BYTEALTO") {
      const inner = evaluate(tokens.slice(1).join(" "), line)
      if (inner == null) return null
      return head === "BYTEBAJO" ? inner & 0xff : (inner >> 8) & 0xff
    }
    if (head === "DIRECCION" || head === "DIRECCIÓN") {
      const name = tokens[1]
      if (tokens.length !== 2 || !(name in labels)) {
        fail(line, `DIRECCION espera una etiqueta definida (${tokens[1] ?? "falta"}).`)
        return null
      }
      return labels[name]
    }
    const value = tokens.length === 1 ? parseNumber(tokens[0]) : null
    if (value == null) {
      if (tokens.length === 1 && tokens[0] in labels) return labels[tokens[0]]
      fail(line, `No entiendo el valor «${text.trim()}».`)
      return null
    }
    return value
  }

  const listing: ListingLine[] = []
  for (const item of code) {
    const address = origin + item.index
    const instruction = assembleInstruction(item, address)
    if (instruction) listing.push({ line: item.line, address, word: encode(instruction), source: item.source, op: instruction.op })
  }

  function assembleInstruction(item: CodeItem, address: number): Instruction | null {
    const { line, mnemonic, operands } = item
    const regs = (count: number): number[] | null => {
      const tokens = operands.split(",").map((t) => t.trim()).filter((t) => t !== "")
      const parsed = tokens.map(parseRegister)
      if (tokens.length !== count || parsed.some((r) => r == null)) {
        fail(line, `${mnemonic} espera ${count} registro${count > 1 ? "s" : ""} (r0 … r7).`)
        return null
      }
      return parsed as number[]
    }
    const make = (key: string, fields: Partial<Instruction> = {}): Instruction => ({ op: OP_BY_KEY[key], rd: 0, rs1: 0, rs2: 0, imm: 0, ...fields })
    switch (mnemonic) {
      case "NOP": case "RET": case "CLI": case "STI": case "IRET": {
        if (operands !== "") fail(line, `${mnemonic} no lleva operandos.`)
        return make(mnemonic)
      }
      case "MOV": {
        const tokens = operands.split(",").map((t) => t.trim())
        if (tokens.length !== 2) return fail(line, "MOV espera dos operandos."), null
        const mem = (t: string) => /^\[\s*r[0-7]\s*\]$/i.test(t) ? parseRegister(t.replace(/[[\]\s]/g, "")) : null
        const [a, b] = tokens
        if (parseRegister(a) != null && parseRegister(b) != null) return make("MOV_RR", { rd: parseRegister(a)!, rs1: parseRegister(b)! })
        if (parseRegister(a) != null && mem(b) != null) return make("MOV_RM", { rd: parseRegister(a)!, rs1: mem(b)! })
        if (mem(a) != null && parseRegister(b) != null) return make("MOV_MR", { rd: mem(a)!, rs1: parseRegister(b)! })
        return fail(line, "MOV admite registro a registro, memoria a registro (MOV r1, [r0]) y registro a memoria (MOV [r0], r1); los dos operandos no pueden estar en memoria."), null
      }
      case "MOVL": case "MOVH": {
        const m = /^(r[0-7])\s*,?\s*(.+)$/i.exec(operands)
        if (!m) return fail(line, `${mnemonic} espera un registro y un valor de 8 bits.`), null
        const value = evaluate(m[2], line)
        if (value == null) return null
        if (value < -128 || value > 255) return fail(line, `${mnemonic}: ${value} no cabe en 8 bits.`), null
        return make(mnemonic, { rd: parseRegister(m[1])!, imm: value & 0xff })
      }
      case "PUSH": case "POP": case "INC": case "DEC": case "NOT": case "NEG": {
        const r = regs(1)
        return r ? make(mnemonic, { rd: r[0] }) : null
      }
      case "ADD": case "SUB": case "AND": case "OR": case "XOR": {
        const r = regs(3)
        return r ? make(mnemonic, { rd: r[0], rs1: r[1], rs2: r[2] }) : null
      }
      case "CMP": {
        const r = regs(2)
        return r ? make("CMP", { rs1: r[0], rs2: r[1] }) : null
      }
      default: {
        if (OPS.some((o) => o.mnemonic === mnemonic && o.form === "branch")) {
          if (operands === "") return fail(line, `${mnemonic} espera una etiqueta o un desplazamiento.`), null
          const literal = parseNumber(operands)
          const target = literal == null ? (operands in labels ? labels[operands] : null) : null
          if (literal == null && target == null) return fail(line, `No existe la etiqueta «${operands}».`), null
          const displacement = literal ?? (target as number) - (address + 1)
          if (displacement < -128 || displacement > 127) return fail(line, `${mnemonic}: el desplazamiento ${displacement} no cabe en 8 bits con signo (−128 … 127 instrucciones).`), null
          return make(mnemonic, { imm: displacement })
        }
        return fail(line, `Instrucción desconocida: ${mnemonic}.`), null
      }
    }
  }

  let entry = origin
  if (entryLabel) {
    if (entryLabel.name in labels) entry = labels[entryLabel.name]
    else fail(entryLabel.line, `INICIO usa una etiqueta que no existe: ${entryLabel.name}.`)
  }
  if (code.length === 0 && errors.length === 0) fail(1, "No hay ninguna instrucción.")
  if (errors.length > 0) return { ok: false, errors: errors.sort((a, b) => a.line - b.line) }
  return {
    ok: true,
    program: { origin, entry, codeEnd: origin + code.length, listing, data: dataWords, labels, stack: { start: stackStart, size: stackSize, top: stackTop } },
  }
}

export type { Form }
