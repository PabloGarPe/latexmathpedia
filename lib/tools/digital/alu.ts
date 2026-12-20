// ALU de n bits como la de los apuntes de FCR: entradas OP1 OP0 Cin Comp-1, salida y bits de estado ZF CF OF SF.
// La resta es A + B̄ + 1 y, como en los ejercicios, CF vale 1 cuando el sustraendo (como natural) es mayor que el minuendo.

export type AluOperation = "and" | "or" | "xor" | "add" | "sub"

export const ALU_OPERATIONS: Record<AluOperation, { label: string; symbol: string; op1: 0 | 1; op0: 0 | 1; cin: 0 | 1; comp1: 0 | 1 }> = {
  and: { label: "AND", symbol: "·", op1: 0, op0: 0, cin: 0, comp1: 0 },
  or: { label: "OR", symbol: "+", op1: 0, op0: 1, cin: 0, comp1: 0 },
  xor: { label: "XOR", symbol: "⊕", op1: 1, op0: 0, cin: 0, comp1: 0 },
  add: { label: "Suma", symbol: "+", op1: 1, op0: 1, cin: 0, comp1: 0 },
  sub: { label: "Resta", symbol: "−", op1: 1, op0: 1, cin: 1, comp1: 1 },
}

export const MAX_ALU_BITS = 32

export type Stage = { bit: number; a: number; b: number; carryIn: number; sum: number; carryOut: number }

export type AluResult = {
  bits: number
  operation: AluOperation
  a: number
  b: number
  /** B tras el complementador Comp-1. */
  effectiveB: number
  result: number
  flags: { z: 0 | 1; c: 0 | 1; o: 0 | 1; s: 0 | 1 }
  /** Etapas de la suma (de la menos significativa a la más), vacías en las lógicas. */
  stages: Stage[]
  /** Acarreo que sale de la última etapa antes de interpretarlo (en la resta, CF es su negado). */
  carryOut: 0 | 1
}

const modulus = (bits: number) => 2 ** bits
export const mask = (bits: number) => modulus(bits) - 1
export const bit = (value: number, index: number) => Math.floor(value / 2 ** index) % 2

export const toBinary = (value: number, bits: number) => value.toString(2).padStart(bits, "0")
export const toHex = (value: number, bits: number) => value.toString(16).toUpperCase().padStart(Math.ceil(bits / 4), "0")
export const toSigned = (value: number, bits: number) => (value >= modulus(bits - 1) ? value - modulus(bits) : value)

/** Un operando como natural (0 … 2ⁿ−1) o entero con signo (−2ⁿ⁻¹ … −1, que se pasa a complemento a 2). */
export function parseWord(text: string, base: 2 | 10 | 16, bits: number): { ok: true; value: number } | { ok: false; error: string } {
  const clean = text.trim().replace(/[\s_]/g, "")
  if (clean === "") return { ok: false, error: "Escribe un valor." }
  if (base === 10) {
    if (!/^-?\d+$/.test(clean)) return { ok: false, error: "Un entero en decimal." }
    const n = Number(clean)
    if (n < -modulus(bits - 1) || n > mask(bits)) return { ok: false, error: `No cabe en ${bits} bits: de ${-modulus(bits - 1)} a ${mask(bits)}.` }
    return { ok: true, value: n < 0 ? n + modulus(bits) : n }
  }
  const pattern = base === 2 ? /^[01]+$/ : /^[0-9a-fA-F]+$/
  if (!pattern.test(clean)) return { ok: false, error: base === 2 ? "Solo ceros y unos." : "Dígitos hexadecimales." }
  const n = parseInt(clean, base)
  if (n > mask(bits)) return { ok: false, error: `No cabe en ${bits} bits.` }
  return { ok: true, value: n }
}

export function compute(a: number, b: number, bits: number, operation: AluOperation): AluResult {
  const m = mask(bits)
  const control = ALU_OPERATIONS[operation]
  const effectiveB = control.comp1 ? (m - b) : b
  let result: number
  let stages: Stage[] = []
  let carryOut: 0 | 1 = 0
  if (operation === "and" || operation === "or" || operation === "xor") {
    result = 0
    for (let i = 0; i < bits; i++) {
      const x = bit(a, i)
      const y = bit(effectiveB, i)
      const r = operation === "and" ? x & y : operation === "or" ? x | y : x ^ y
      result += r * 2 ** i
    }
  } else {
    let carry: number = control.cin
    result = 0
    for (let i = 0; i < bits; i++) {
      const x = bit(a, i)
      const y = bit(effectiveB, i)
      const total = x + y + carry
      stages.push({ bit: i, a: x, b: y, carryIn: carry, sum: total & 1, carryOut: total >> 1 })
      result += (total & 1) * 2 ** i
      carry = total >> 1
    }
    carryOut = carry as 0 | 1
  }
  const arithmetic = operation === "add" || operation === "sub"
  const last = stages[stages.length - 1]
  // Desbordamiento con signo: el acarreo que entra en el bit de signo difiere del que sale.
  const overflow = arithmetic && last ? (last.carryIn !== last.carryOut ? 1 : 0) : 0
  const c = !arithmetic ? 0 : operation === "sub" ? (carryOut ? 0 : 1) : carryOut
  return {
    bits,
    operation,
    a,
    b,
    effectiveB,
    result,
    flags: { z: result === 0 ? 1 : 0, c, o: overflow as 0 | 1, s: bit(result, bits - 1) as 0 | 1 },
    stages,
    carryOut,
  }
}

/** Detector de desbordamiento de los apuntes: solo mira los bits de signo de A, B y la suma. */
export const overflowDetector = (a: number, b: number, s: number): 0 | 1 => ((a & b & (s ^ 1)) | ((a ^ 1) & (b ^ 1) & s)) as 0 | 1

/** Valor de `ZCOS` como lo escriben los ejercicios (Z el bit más significativo). */
export const flagsNibble = (flags: AluResult["flags"]) => flags.z * 8 + flags.c * 4 + flags.o * 2 + flags.s
