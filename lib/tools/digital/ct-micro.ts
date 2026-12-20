// Micromáquina del CT: señales de control de cada ciclo de reloj. La búsqueda (3 pasos), SUB, MOV, BRZ y la aceptación de
// interrupciones salen tal cual de los apuntes; el resto sigue las mismas reglas (un solo valor en el bus interno por paso,
// la memoria tarda un ciclo más) y se marca como `derived`.
import type { Instruction } from "./ct-isa.ts"
import { reg } from "./ct-isa.ts"

export type MicroStep = { signals: string[]; wait?: boolean; note?: string }

export const FETCH: MicroStep[] = [
  { signals: ["PC-IB", "IB-MAR", "READ", "TMPE_CLR", "CARRY_IN", "ADD", "ALU-TMPS"], note: "La dirección del PC va al MAR, se pide la lectura y se calcula PC + 1 en la ALU" },
  { signals: ["TMPS-IB", "IB-PC"], note: "El PC ya apunta a la siguiente instrucción" },
  { signals: ["MDR-IB", "IB-IR"], note: "La memoria entrega el código de instrucción (dos ciclos después de pedirlo)" },
]

export const INTERRUPT: MicroStep[] = [
  { signals: ["R7-IB", "TMPE_SET", "ADD", "ALU-TMPS"], note: "r7 − 1" },
  { signals: ["SR-IB", "IB-MDR"], note: "El registro de estado va al MDR" },
  { signals: ["TMPS-IB", "IB-R7", "IB-MAR", "WRITE"], note: "Se apila SR" },
  { signals: ["R7-IB", "TMPE_SET", "ADD", "ALU-TMPS"], note: "r7 − 1" },
  { signals: ["PC-IB", "IB-MDR"], note: "El PC va al MDR" },
  { signals: ["TMPS-IB", "IB-R7", "IB-MAR", "WRITE", "INTA"], note: "Se apila PC y la CPU acepta la interrupción" },
  { signals: [], wait: true, note: "Ciclo de espera (el periférico pone su vector en el bus de datos)" },
  { signals: ["MDR-IB", "IB-MAR", "READ"], note: "Se lee la tabla de vectores" },
  { signals: [], wait: true, note: "Ciclo de espera" },
  { signals: ["MDR-IB", "IB-PC", "CLI", "FIN"], note: "El PC apunta a la rutina y se desactivan las interrupciones" },
]

const w = (note = "Ciclo de espera"): MicroStep => ({ signals: [], wait: true, note })
const s = (signals: string[], note?: string): MicroStep => ({ signals, note })

const branchTaken = (): MicroStep[] => [
  s(["PC-IB", "IB-TMPE"], "El PC (ya incrementado) a TMPE"),
  s(["ExtIRl-IB", "ADD", "ALU-TMPS"], "Desplazamiento con el signo extendido a 16 bits, sumado al PC"),
  s(["TMPS-IB", "IB-PC", "FIN"], "Nuevo PC"),
]

const push = (source: string, finalWait: boolean): MicroStep[] => [
  s(["R7-IB", "TMPE_SET", "ADD", "ALU-TMPS"], "r7 − 1 (TMPE = FFFFh)"),
  s([`${source}-IB`, "IB-MDR"], "El dato a apilar va al MDR"),
  s(["TMPS-IB", "IB-R7", "IB-MAR", "WRITE"], "La nueva cima va a r7 y al MAR; se escribe"),
  ...(finalWait ? [{ signals: ["FIN"], wait: true, note: "Ciclo de espera de la escritura" }] : []),
]

const popInto = (target: string, last: boolean): MicroStep[] => [
  s(["R7-IB", "IB-MAR", "READ", "TMPE_CLR", "CARRY_IN", "ADD", "ALU-TMPS"], "Se lee la cima y se calcula r7 + 1"),
  s(["TMPS-IB", "IB-R7"], "r7 apunta a la cima anterior (mientras tanto, espera de la memoria)"),
  s(["MDR-IB", `IB-${target}`, ...(last ? ["FIN"] : [])], "El dato leído va a su destino"),
]

export type Micro = { steps: MicroStep[]; derived: boolean }

/** Señales de la fase de ejecución. `taken` solo importa en los saltos condicionales. */
export function execution(instruction: Instruction, taken: boolean): Micro {
  const { op, rd, rs1, rs2 } = instruction
  const R = (n: number) => reg(n).toUpperCase()
  switch (op.key) {
    case "NOP":
      return { steps: [s(["FIN"])], derived: true }
    case "MOV_RR":
      return { steps: [s([`${R(rs1)}-IB`, `IB-${R(rd)}`, "FIN"])], derived: true }
    case "MOV_RM":
      return { steps: [s([`${R(rs1)}-IB`, "IB-MAR", "READ"], "Dirección al MAR y lectura"), w(), s(["MDR-IB", `IB-${R(rd)}`, "FIN"])], derived: false }
    case "MOV_MR":
      return { steps: [s([`${R(rd)}-IB`, "IB-MAR"], "Dirección al MAR"), s([`${R(rs1)}-IB`, "IB-MDR", "WRITE"], "Dato al MDR y escritura"), { signals: ["FIN"], wait: true, note: "Ciclo de espera de la escritura" }], derived: false }
    case "MOVL":
    case "MOVH":
      return {
        steps: [s(["ExtIRl-IB", op.key === "MOVL" ? `IB-${R(rd)}(7..0)` : `IB-${R(rd)}(15..8)`, "FIN"], "Los apuntes no desarrollan las señales de MOVL/MOVH: esquema orientativo")],
        derived: true,
      }
    case "PUSH":
      return { steps: push(R(rd), true), derived: true }
    case "POP":
      return { steps: popInto(R(rd), true), derived: true }
    case "ADD":
    case "SUB":
    case "AND":
    case "OR":
    case "XOR":
      return {
        steps: [
          s([`${R(rs1)}-IB`, "IB-TMPE"], `${R(rs1)} al registro temporal de entrada`),
          s([`${R(rs2)}-IB`, op.key, "ALU-TMPS", "ALU-SR"], `${R(rs2)} en el bus, operación en la ALU y bits de estado`),
          s(["TMPS-IB", `IB-${R(rd)}`, "FIN"], "Resultado al destino"),
        ],
        derived: op.key !== "SUB",
      }
    case "CMP":
      return { steps: [s([`${R(rs1)}-IB`, "IB-TMPE"]), s([`${R(rs2)}-IB`, "SUB", "ALU-SR", "FIN"], "Solo se actualizan los bits de estado")], derived: true }
    case "INC":
      return { steps: [s([`${R(rd)}-IB`, "TMPE_CLR", "CARRY_IN", "ADD", "ALU-TMPS", "ALU-SR"]), s(["TMPS-IB", `IB-${R(rd)}`, "FIN"])], derived: true }
    case "DEC":
      return { steps: [s([`${R(rd)}-IB`, "TMPE_SET", "ADD", "ALU-TMPS", "ALU-SR"], "x + FFFFh = x − 1"), s(["TMPS-IB", `IB-${R(rd)}`, "FIN"])], derived: true }
    case "NOT":
      return { steps: [s([`${R(rd)}-IB`, "NOT", "ALU-TMPS", "ALU-SR"]), s(["TMPS-IB", `IB-${R(rd)}`, "FIN"])], derived: true }
    case "NEG":
      return { steps: [s([`${R(rd)}-IB`, "TMPE_CLR", "SUB", "ALU-TMPS", "ALU-SR"], "0 − x"), s(["TMPS-IB", `IB-${R(rd)}`, "FIN"])], derived: true }
    case "JMP":
      return { steps: branchTaken(), derived: false }
    case "CALL":
      return { steps: [...push("PC", false), ...branchTaken()], derived: true }
    case "RET":
      return { steps: popInto("PC", true), derived: true }
    case "CLI":
    case "STI":
      return { steps: [s([op.key, "FIN"])], derived: true }
    case "IRET":
      return { steps: [...popInto("PC", false), ...popInto("SR", true)], derived: true }
    default:
      // Saltos condicionales: sin salto solo FIN; con salto, el mismo camino que JMP.
      return taken ? { steps: branchTaken(), derived: false } : { steps: [s(["FIN"], "No se cumple la condición")], derived: false }
  }
}

export const cyclesOf = (micro: Micro) => FETCH.length + micro.steps.length
