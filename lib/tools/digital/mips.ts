// Subconjunto de MIPS64 de los apuntes de Arquitectura de Computadores: analizador, intérprete (para
// conocer el camino que sigue un programa con saltos) y utilidades comunes al cronograma del cauce,
// a las dependencias y a la codificación. No usa literales BigInt (el `target` es ES2017).

export type RegFile = "r" | "f"
export type Reg = { file: RegFile; n: number }

// Unidad de ejecución: A = enteros (también direcciones y saltos), B = multiplicación y división de
// enteros, F = coma flotante.
export type Unit = "A" | "B" | "F"
export type Kind = "alu" | "load" | "store" | "branch" | "jump" | "nop"

export type Instr = {
  index: number
  line: number
  text: string
  op: string
  kind: Kind
  unit: Unit
  dest: Reg | null
  srcs: Reg[]
  imm: number
  // Salto: índice de la instrucción de destino (o la longitud del programa si la etiqueta está al final).
  target: number | null
  targetLabel: string | null
  labels: string[]
}

export type ParseResult = { ok: true; program: Instr[]; labels: Map<string, number> } | { ok: false; errors: { line: number; message: string }[] }

export const MAX_INSTRUCTIONS = 200

type Form = "r3" | "i3" | "lui" | "mem" | "br2" | "br1" | "j" | "nop"
type Spec = { form: Form; kind: Kind; unit: Unit; fp?: boolean }

const alu = (form: Form, unit: Unit = "A", fp = false): Spec => ({ form, kind: "alu", unit, fp })

export const SPECS: Record<string, Spec> = {
  dadd: alu("r3"), daddu: alu("r3"), dsub: alu("r3"), dsubu: alu("r3"), add: alu("r3"), addu: alu("r3"), sub: alu("r3"), subu: alu("r3"),
  and: alu("r3"), or: alu("r3"), xor: alu("r3"), nor: alu("r3"), slt: alu("r3"), sltu: alu("r3"),
  daddi: alu("i3"), daddiu: alu("i3"), addi: alu("i3"), addiu: alu("i3"), andi: alu("i3"), ori: alu("i3"), xori: alu("i3"), slti: alu("i3"), sltiu: alu("i3"),
  dsll: alu("i3"), dsrl: alu("i3"), dsra: alu("i3"), sll: alu("i3"), srl: alu("i3"), sra: alu("i3"),
  lui: alu("lui"),
  dmul: alu("r3", "B"), dmulu: alu("r3", "B"), ddiv: alu("r3", "B"), ddivu: alu("r3", "B"),
  "add.d": alu("r3", "F", true), "sub.d": alu("r3", "F", true), "mul.d": alu("r3", "F", true), "div.d": alu("r3", "F", true),
  ld: { form: "mem", kind: "load", unit: "A" }, lw: { form: "mem", kind: "load", unit: "A" }, lwu: { form: "mem", kind: "load", unit: "A" },
  lh: { form: "mem", kind: "load", unit: "A" }, lhu: { form: "mem", kind: "load", unit: "A" }, lb: { form: "mem", kind: "load", unit: "A" }, lbu: { form: "mem", kind: "load", unit: "A" },
  "l.d": { form: "mem", kind: "load", unit: "A", fp: true },
  sd: { form: "mem", kind: "store", unit: "A" }, sw: { form: "mem", kind: "store", unit: "A" }, sh: { form: "mem", kind: "store", unit: "A" }, sb: { form: "mem", kind: "store", unit: "A" },
  "s.d": { form: "mem", kind: "store", unit: "A", fp: true },
  beq: { form: "br2", kind: "branch", unit: "A" }, bne: { form: "br2", kind: "branch", unit: "A" },
  beqz: { form: "br1", kind: "branch", unit: "A" }, bnez: { form: "br1", kind: "branch", unit: "A" },
  bltz: { form: "br1", kind: "branch", unit: "A" }, bgez: { form: "br1", kind: "branch", unit: "A" }, blez: { form: "br1", kind: "branch", unit: "A" }, bgtz: { form: "br1", kind: "branch", unit: "A" },
  j: { form: "j", kind: "jump", unit: "A" },
  nop: { form: "nop", kind: "nop", unit: "A" },
}

export const MNEMONICS = Object.keys(SPECS)

const REGISTER = /^\$?(r|f)?(\d{1,2})$/i

export function parseRegister(token: string, wantFp = false): Reg | null {
  const match = REGISTER.exec(token.trim())
  if (!match) return null
  const n = Number(match[2])
  if (n > 31) return null
  const isFp = match[1]?.toLowerCase() === "f"
  // Los enteros pueden llevar o no la «r»; los de coma flotante siempre llevan la «f».
  if (wantFp !== isFp) return null
  return { file: isFp ? "f" : "r", n }
}

export function parseImmediate(token: string): number | null {
  const text = token.trim()
  if (!/^[+-]?(0x[0-9a-f]+|\d+)$/i.test(text)) return null
  const negative = text.startsWith("-")
  const body = text.replace(/^[+-]/, "")
  const value = Number(body)
  if (!Number.isFinite(value) || value > 2 ** 52) return null
  return negative ? -value : value
}

export const regName = (reg: Reg) => `${reg.file}${reg.n}`
const sameReg = (a: Reg, b: Reg) => a.file === b.file && a.n === b.n
// r0 vale siempre 0: no crea dependencias.
export const isZero = (reg: Reg) => reg.file === "r" && reg.n === 0

export function parseProgram(source: string): ParseResult {
  const errors: { line: number; message: string }[] = []
  type Pending = { line: number; text: string; labels: string[]; op: string; operands: string[] }
  const pending: Pending[] = []
  const labels = new Map<string, number>()
  let carried: string[] = []
  const lines = source.split(/\r?\n/)
  lines.forEach((raw, i) => {
    const line = i + 1
    let text = raw.replace(/(;|#|\/\/).*$/, "").trim()
    while (true) {
      const label = /^([A-Za-z_][\w]*)\s*:\s*/.exec(text)
      if (!label) break
      if (labels.has(label[1]) || carried.includes(label[1])) errors.push({ line, message: `La etiqueta «${label[1]}» está repetida.` })
      carried.push(label[1])
      text = text.slice(label[0].length)
    }
    if (!text) return
    if (text.startsWith(".")) return // directivas como .text: se ignoran
    const space = text.search(/\s/)
    const op = (space < 0 ? text : text.slice(0, space)).toLowerCase()
    const rest = space < 0 ? "" : text.slice(space).trim()
    const operands = rest ? rest.split(",").map((s) => s.trim()) : []
    for (const name of carried) labels.set(name, pending.length)
    pending.push({ line, text: text.replace(/\s+/g, " "), labels: carried, op, operands })
    carried = []
  })
  for (const name of carried) labels.set(name, pending.length)
  if (pending.length > MAX_INSTRUCTIONS) errors.push({ line: pending[MAX_INSTRUCTIONS].line, message: `Como mucho ${MAX_INSTRUCTIONS} instrucciones.` })
  if (pending.length === 0 && errors.length === 0) errors.push({ line: 1, message: "Escribe al menos una instrucción." })

  const program: Instr[] = []
  pending.forEach((p, index) => {
    const spec = SPECS[p.op]
    const fail = (message: string) => errors.push({ line: p.line, message })
    if (!spec) return fail(`No conozco la instrucción «${p.op}».`)
    const instr: Instr = { index, line: p.line, text: p.text, op: p.op, kind: spec.kind, unit: spec.unit, dest: null, srcs: [], imm: 0, target: null, targetLabel: null, labels: p.labels }
    const need = (count: number) => {
      if (p.operands.length === count && p.operands.every(Boolean)) return true
      fail(`«${p.op}» lleva ${count} operando${count === 1 ? "" : "s"}.`)
      return false
    }
    const reg = (token: string, fp = false) => {
      const value = fp ? (/^\$?f\d{1,2}$/i.test(token.trim()) ? parseRegister(token, true) : null) : parseRegister(token, false)
      if (!value) fail(`«${token}» no es un registro ${fp ? "de coma flotante (f0–f31)" : "entero (r0–r31)"}.`)
      return value
    }
    const imm = (token: string) => {
      const value = parseImmediate(token)
      if (value == null) fail(`«${token}» no es un número.`)
      return value
    }
    switch (spec.form) {
      case "r3": {
        if (!need(3)) break
        const fp = !!spec.fp
        const rd = reg(p.operands[0], fp), rs = reg(p.operands[1], fp), rt = reg(p.operands[2], fp)
        if (rd && rs && rt) {
          instr.dest = rd
          instr.srcs = [rs, rt]
        }
        break
      }
      case "i3": {
        if (!need(3)) break
        const rt = reg(p.operands[0]), rs = reg(p.operands[1]), value = imm(p.operands[2])
        if (rt && rs && value != null) {
          instr.dest = rt
          instr.srcs = [rs]
          instr.imm = value
        }
        break
      }
      case "lui": {
        if (!need(2)) break
        const rt = reg(p.operands[0]), value = imm(p.operands[1])
        if (rt && value != null) {
          instr.dest = rt
          instr.imm = value
        }
        break
      }
      case "mem": {
        if (!need(2)) break
        const data = reg(p.operands[0], !!spec.fp)
        const m = /^(.*)\(\s*([^)]+)\s*\)$/.exec(p.operands[1])
        if (!m) {
          fail(`«${p.operands[1]}» no tiene la forma desplazamiento(base), por ejemplo 100(r2).`)
          break
        }
        const offset = m[1].trim() === "" ? 0 : imm(m[1])
        const base = reg(m[2])
        if (data && base && offset != null) {
          instr.imm = offset
          if (spec.kind === "load") {
            instr.dest = data
            instr.srcs = [base]
          } else instr.srcs = [data, base]
        }
        break
      }
      case "br2": {
        if (!need(3)) break
        const a = reg(p.operands[0]), b = reg(p.operands[1])
        if (a && b) instr.srcs = [a, b]
        instr.targetLabel = p.operands[2]
        break
      }
      case "br1": {
        if (!need(2)) break
        const a = reg(p.operands[0])
        if (a) instr.srcs = [a]
        instr.targetLabel = p.operands[1]
        break
      }
      case "j":
        if (need(1)) instr.targetLabel = p.operands[0]
        break
      case "nop":
        if (p.operands.length) fail("«nop» no lleva operandos.")
        break
    }
    if (instr.targetLabel != null) {
      if (!labels.has(instr.targetLabel)) fail(`No existe la etiqueta «${instr.targetLabel}».`)
      else instr.target = labels.get(instr.targetLabel)!
    }
    program.push(instr)
  })
  if (errors.length) return { ok: false, errors }
  return { ok: true, program, labels }
}

// Registros que cuentan para las dependencias (sin r0).
export const liveSources = (instr: Instr) => instr.srcs.filter((reg) => !isZero(reg))
export const liveDest = (instr: Instr) => (instr.dest && !isZero(instr.dest) ? instr.dest : null)

// ---- Intérprete ----------------------------------------------------------------------------

const B = (n: number) => BigInt(n)
const BITS = B(64)
const ONE = B(1)
const MASK = (ONE << BITS) - ONE
const SIGN = ONE << B(63)
const wrap = (value: bigint) => value & MASK
const toSigned = (value: bigint) => (value & SIGN ? value - (ONE << BITS) : value)

export type Machine = { r: bigint[]; memory: Map<string, bigint> }

export function parseInitialRegisters(text: string): { ok: true; values: Map<number, bigint> } | { ok: false; error: string } {
  const values = new Map<number, bigint>()
  for (const token of text.split(/[\s,;]+/).filter(Boolean)) {
    const m = /^\$?r?(\d{1,2})=([+-]?(?:0x[0-9a-f]+|\d+))$/i.exec(token)
    if (!m || Number(m[1]) > 31) return { ok: false, error: `No entiendo «${token.slice(0, 20)}»: escribe r3=10 r4=0x20.` }
    if (Number(m[1]) === 0) return { ok: false, error: "r0 vale siempre 0." }
    const negative = m[2].startsWith("-")
    let value: bigint
    try {
      value = BigInt(m[2].replace(/^[+-]/, ""))
    } catch {
      return { ok: false, error: `«${token.slice(0, 20)}» no es un número.` }
    }
    values.set(Number(m[1]), wrap(negative ? -value : value))
  }
  return { ok: true, values }
}

const memoryKey = (address: bigint) => address.toString()

function execute(instr: Instr, machine: Machine, labelsEnd: number): { taken: boolean } {
  const { r } = machine
  const src = (i: number) => (instr.srcs[i] && instr.srcs[i].file === "r" ? r[instr.srcs[i].n] : BigInt(0))
  const set = (value: bigint) => {
    if (instr.dest && instr.dest.file === "r" && instr.dest.n !== 0) r[instr.dest.n] = wrap(value)
  }
  const imm = wrap(B(instr.imm))
  void labelsEnd
  switch (instr.op) {
    case "dadd": case "daddu": case "add": case "addu": set(src(0) + src(1)); break
    case "dsub": case "dsubu": case "sub": case "subu": set(src(0) - src(1)); break
    case "and": set(src(0) & src(1)); break
    case "or": set(src(0) | src(1)); break
    case "xor": set(src(0) ^ src(1)); break
    case "nor": set(~(src(0) | src(1))); break
    case "slt": set(toSigned(src(0)) < toSigned(src(1)) ? ONE : BigInt(0)); break
    case "sltu": set(src(0) < src(1) ? ONE : BigInt(0)); break
    case "daddi": case "daddiu": case "addi": case "addiu": set(src(0) + imm); break
    case "andi": set(src(0) & (imm & B(0xffff))); break
    case "ori": set(src(0) | (imm & B(0xffff))); break
    case "xori": set(src(0) ^ (imm & B(0xffff))); break
    case "slti": set(toSigned(src(0)) < toSigned(imm) ? ONE : BigInt(0)); break
    case "sltiu": set(src(0) < imm ? ONE : BigInt(0)); break
    case "lui": set(wrap(B(instr.imm & 0xffff) << B(16))); break
    case "dsll": case "sll": set(src(0) << B(instr.imm & 63)); break
    case "dsrl": case "srl": set(src(0) >> B(instr.imm & 63)); break
    case "dsra": case "sra": set(toSigned(src(0)) >> B(instr.imm & 63)); break
    case "dmul": case "dmulu": set(src(0) * src(1)); break
    case "ddiv": set(src(1) === BigInt(0) ? BigInt(0) : toSigned(src(0)) / toSigned(src(1))); break
    case "ddivu": set(src(1) === BigInt(0) ? BigInt(0) : src(0) / src(1)); break
    case "ld": case "lw": case "lwu": case "lh": case "lhu": case "lb": case "lbu": {
      const address = wrap(src(0) + imm)
      set(machine.memory.get(memoryKey(address)) ?? BigInt(0))
      break
    }
    case "sd": case "sw": case "sh": case "sb": {
      const address = wrap(src(1) + imm)
      machine.memory.set(memoryKey(address), src(0))
      break
    }
    case "beq": return { taken: src(0) === src(1) }
    case "bne": return { taken: src(0) !== src(1) }
    case "beqz": return { taken: src(0) === BigInt(0) }
    case "bnez": return { taken: src(0) !== BigInt(0) }
    case "bltz": return { taken: toSigned(src(0)) < BigInt(0) }
    case "bgez": return { taken: toSigned(src(0)) >= BigInt(0) }
    case "blez": return { taken: toSigned(src(0)) <= BigInt(0) }
    case "bgtz": return { taken: toSigned(src(0)) > BigInt(0) }
    case "j": return { taken: true }
    default: break // coma flotante, nop: sin efecto sobre los enteros
  }
  return { taken: false }
}

export const MAX_DYNAMIC = 5000

export type TraceEntry = { instr: Instr; taken: boolean }

// Ejecuta el programa desde la primera instrucción hasta salirse por el final. Devuelve el camino
// dinámico (las instrucciones en el orden en que se ejecutan) y si se cortó por el límite.
export function trace(program: Instr[], initial: Map<number, bigint> = new Map(), limit = MAX_DYNAMIC): { entries: TraceEntry[]; truncated: boolean } {
  const machine: Machine = { r: new Array(32).fill(BigInt(0)), memory: new Map() }
  for (const [n, value] of initial) machine.r[n] = value
  const entries: TraceEntry[] = []
  let pc = 0
  while (pc >= 0 && pc < program.length) {
    if (entries.length >= limit) return { entries, truncated: true }
    const instr = program[pc]
    const { taken } = execute(instr, machine, program.length)
    entries.push({ instr, taken })
    pc = taken && instr.target != null ? instr.target : pc + 1
  }
  return { entries, truncated: false }
}

// ---- Dependencias estáticas ------------------------------------------------------------------

export type DepType = "RAW" | "WAR" | "WAW"
export type Dependency = { type: DepType; from: number; to: number; register: string }

// Dependencias del programa tal y como está escrito (sin seguir los saltos). Para cada instrucción:
// RAW con la última que escribió cada registro que lee; WAW con la última que escribió su destino;
// WAR con cada instrucción que leyó ese destino desde la escritura anterior.
export function dependencies(program: Instr[]): Dependency[] {
  const result: Dependency[] = []
  const lastWrite = new Map<string, number>()
  const readsSince = new Map<string, number[]>()
  const key = (reg: Reg) => regName(reg)
  program.forEach((instr, j) => {
    const seen = new Set<string>()
    for (const reg of liveSources(instr)) {
      const name = key(reg)
      if (seen.has(name)) continue
      seen.add(name)
      const writer = lastWrite.get(name)
      if (writer != null) result.push({ type: "RAW", from: writer, to: j, register: name })
    }
    const dest = liveDest(instr)
    if (dest) {
      const name = key(dest)
      const writer = lastWrite.get(name)
      if (writer != null) result.push({ type: "WAW", from: writer, to: j, register: name })
      for (const reader of readsSince.get(name) ?? []) if (reader !== j) result.push({ type: "WAR", from: reader, to: j, register: name })
    }
    for (const name of seen) readsSince.set(name, [...(readsSince.get(name) ?? []), j])
    if (dest) {
      lastWrite.set(key(dest), j)
      readsSince.set(key(dest), [])
    }
  })
  return result
}
