// Camino de datos de MIPS (Arquitectura de Computadores, tema 2): señales de control de cada tipo de instrucción y tiempo de ciclo de las
// tres implementaciones clásicas — monociclo (el ciclo cabe la instrucción más lenta), multiciclo (el ciclo cabe la etapa más lenta, con
// 3–5 ciclos por instrucción) y segmentada (el ciclo cabe la etapa más lenta más el registro de segmentación, CPI ≈ 1 más detenciones).
export type Unit = "im" | "regRead" | "alu" | "dm" | "regWrite"

export const UNIT_NAMES: Record<Unit, string> = { im: "Memoria de instrucciones", regRead: "Lectura de registros", alu: "ALU", dm: "Memoria de datos", regWrite: "Escritura de registros" }
export type Times = Record<Unit, number>

export type Control = { regDst: string; aluSrc: number; memToReg: string; regWrite: number; memRead: number; memWrite: number; branch: number; jump: number; aluOp: string }

export type InstrType = { id: "R" | "lw" | "sw" | "beq" | "j"; name: string; example: string; units: Unit[]; control: Control; cycles: number }

export const TYPES: InstrType[] = [
  { id: "R", name: "Tipo R (aritmética)", example: "dadd r1, r2, r3", units: ["im", "regRead", "alu", "regWrite"], cycles: 4, control: { regDst: "1", aluSrc: 0, memToReg: "0", regWrite: 1, memRead: 0, memWrite: 0, branch: 0, jump: 0, aluOp: "10" } },
  { id: "lw", name: "Carga (lw / ld)", example: "ld r1, 8(r2)", units: ["im", "regRead", "alu", "dm", "regWrite"], cycles: 5, control: { regDst: "0", aluSrc: 1, memToReg: "1", regWrite: 1, memRead: 1, memWrite: 0, branch: 0, jump: 0, aluOp: "00" } },
  { id: "sw", name: "Almacenamiento (sw / sd)", example: "sd r1, 8(r2)", units: ["im", "regRead", "alu", "dm"], cycles: 4, control: { regDst: "X", aluSrc: 1, memToReg: "X", regWrite: 0, memRead: 0, memWrite: 1, branch: 0, jump: 0, aluOp: "00" } },
  { id: "beq", name: "Salto condicional (beq)", example: "beq r1, r2, etiqueta", units: ["im", "regRead", "alu"], cycles: 3, control: { regDst: "X", aluSrc: 0, memToReg: "X", regWrite: 0, memRead: 0, memWrite: 0, branch: 1, jump: 0, aluOp: "01" } },
  { id: "j", name: "Salto incondicional (j)", example: "j etiqueta", units: ["im"], cycles: 3, control: { regDst: "X", aluSrc: 0, memToReg: "X", regWrite: 0, memRead: 0, memWrite: 0, branch: 0, jump: 1, aluOp: "XX" } },
]

export const ALU_OPERATIONS: { aluOp: string; funct: string; operation: string; control: string; text: string }[] = [
  { aluOp: "00", funct: "XXXXXX", operation: "suma (lw, sw)", control: "0010", text: "ADD" },
  { aluOp: "01", funct: "XXXXXX", operation: "resta (beq)", control: "0110", text: "SUB" },
  { aluOp: "10", funct: "100000", operation: "add", control: "0010", text: "ADD" },
  { aluOp: "10", funct: "100010", operation: "sub", control: "0110", text: "SUB" },
  { aluOp: "10", funct: "100100", operation: "and", control: "0000", text: "AND" },
  { aluOp: "10", funct: "100101", operation: "or", control: "0001", text: "OR" },
  { aluOp: "10", funct: "101010", operation: "slt", control: "0111", text: "SLT" },
]

// Tiempo de la instrucción en el monociclo: suma de las unidades que atraviesa.
export const instructionTime = (type: InstrType, t: Times) => type.units.reduce((s, u) => s + t[u], 0)

export type Mix = Record<InstrType["id"], number>

export type Comparison = {
  rows: { type: InstrType; singleTime: number }[]
  singleCycle: number
  multiCycle: number
  pipelineCycle: number
  multiCpi: number
  pipelineCpi: number
  // Tiempo total para N instrucciones (en las unidades de `Times`).
  total: { single: number; multi: number; pipeline: number }
  speedupPipelineOverSingle: number
  criticalType: InstrType
  criticalUnit: Unit
}

export function compare(times: Times, mix: Mix, overhead: number, stallsPerInstruction: number, instructions: number): Comparison {
  const rows = TYPES.map((type) => ({ type, singleTime: instructionTime(type, times) }))
  const singleCycle = Math.max(...rows.map((r) => r.singleTime))
  const stage = Math.max(...(Object.values(times) as number[]))
  const total = Object.values(mix).reduce((a, b) => a + b, 0)
  const multiCpi = TYPES.reduce((s, t) => s + (mix[t.id] / total) * t.cycles, 0)
  const pipelineCpi = 1 + stallsPerInstruction
  const pipelineCycle = stage + overhead
  const multiCycle = stage + overhead
  const result: Comparison = {
    rows,
    singleCycle,
    multiCycle,
    pipelineCycle,
    multiCpi,
    pipelineCpi,
    total: { single: instructions * singleCycle, multi: instructions * multiCpi * multiCycle, pipeline: instructions * pipelineCpi * pipelineCycle },
    speedupPipelineOverSingle: 0,
    criticalType: rows.reduce((a, b) => (b.singleTime > a.singleTime ? b : a)).type,
    criticalUnit: (Object.keys(times) as Unit[]).reduce((a, b) => (times[b] > times[a] ? b : a)),
  }
  result.speedupPipelineOverSingle = result.total.single / result.total.pipeline
  return result
}
