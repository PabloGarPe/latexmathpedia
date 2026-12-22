// Registros de desplazamiento con realimentación, con el convenio de los apuntes: las celdas son S₁…Sₙ, el bit
// realimentado entra por S₁, sale el de Sₙ y el polinomio conector f(x) = cₙxⁿ + … + c₁x + 1 da la recurrencia
// xₜ = c₁xₜ₋₁ ⊕ … ⊕ cₙxₜ₋ₙ. Período, postulados de Golomb, Berlekamp-Massey y combinación de varios registros.

import type { Parsed } from "./bytes.ts"

export const MAX_STAGES = 16

export type Bit = 0 | 1
export type Feedback = (state: Bit[]) => Bit

// Coeficientes c₁…cₙ de un polinomio conector escrito como «x^4 + x + 1».
export function parseConnection(text: string): Parsed<Bit[]> {
  const clean = text.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (run) => "^" + [...run].map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)).join("")).replace(/[\s*]/g, "").toLowerCase()
  const exponents = new Set<number>()
  for (const term of clean.split("+")) {
    const match = /^(?:(1)|x(?:\^(\d+))?)$/.exec(term)
    if (!match) return { ok: false, error: `No entiendo «${term}»: escribe, por ejemplo, x^4 + x + 1.` }
    const exponent = match[1] ? 0 : Number(match[2] ?? 1)
    if (exponents.has(exponent)) exponents.delete(exponent)
    else exponents.add(exponent)
  }
  const degree = Math.max(0, ...exponents)
  if (!exponents.has(0)) return { ok: false, error: "El polinomio conector lleva término independiente 1." }
  if (degree < 1 || degree > MAX_STAGES) return { ok: false, error: `El grado (número de celdas) va de 1 a ${MAX_STAGES}.` }
  return { ok: true, value: Array.from({ length: degree }, (_, i) => (exponents.has(i + 1) ? 1 : 0)) }
}

export const connectionText = (c: Bit[]) => [...c.flatMap((bit, i) => (bit ? [i === 0 ? "x" : `x^${i + 1}`] : [])).reverse(), "1"].join(" + ")
export const connectionTex = (c: Bit[]) => [...c.flatMap((bit, i) => (bit ? [i === 0 ? "x" : `x^{${i + 1}}`] : [])).reverse(), "1"].join("+")

export const linearFeedback = (c: Bit[]): Feedback => (state) => (state.reduce<number>((t, s, i) => t ^ (s & c[i]), 0) as Bit)

export type Register = {
  // Estado (S₁…Sₙ) en cada instante, empezando por la semilla, y el bit que sale.
  steps: { state: Bit[]; output: Bit; feedback: Bit }[]
  // Cuántos bits hay antes de entrar en el ciclo (0 si el registro es invertible) y lo que mide el ciclo.
  preperiod: number
  period: number
  // Un período completo de la salida (tras el preperíodo).
  sequence: Bit[]
}

const key = (state: Bit[]) => state.reduce<number>((t, s) => t * 2 + s, 0)

export function runRegister(seed: Bit[], feedback: Feedback, maxSteps = 64): Register {
  const seen = new Map<number, number>()
  const steps: Register["steps"] = []
  const output: Bit[] = []
  let state = [...seed]
  let t = 0
  while (!seen.has(key(state))) {
    seen.set(key(state), t)
    const bit = feedback(state)
    const out = state[state.length - 1]
    if (steps.length < maxSteps) steps.push({ state, output: out, feedback: bit })
    output.push(out)
    state = [bit, ...state.slice(0, -1)]
    t++
  }
  const preperiod = seen.get(key(state))!
  return { steps, preperiod, period: t - preperiod, sequence: output.slice(preperiod) }
}

// Los primeros `length` bits de la salida.
export function outputBits(seed: Bit[], feedback: Feedback, length: number): Bit[] {
  let state = [...seed]
  return Array.from({ length }, () => {
    const out = state[state.length - 1]
    state = [feedback(state), ...state.slice(0, -1)]
    return out
  })
}

// Todos los ciclos de estados: cada período posible y cuántas semillas lo tienen.
export function cycleLengths(stages: number, feedback: Feedback): { period: number; seeds: number }[] {
  const total = 2 ** stages
  const done = new Uint8Array(total)
  const found = new Map<number, number>()
  for (let start = 0; start < total; start++) {
    if (done[start]) continue
    let state = Array.from({ length: stages }, (_, i) => ((start >> (stages - 1 - i)) & 1) as Bit)
    let length = 0
    while (!done[key(state)]) {
      done[key(state)] = 1
      state = [feedback(state), ...state.slice(0, -1)]
      length++
    }
    if (key(state) === start) found.set(length, (found.get(length) ?? 0) + length)
  }
  return [...found].map(([period, seeds]) => ({ period, seeds })).sort((a, b) => a.period - b.period)
}

// ---------------------------------------------------------------------------------------------------------------
// Período mínimo de una secuencia dada y postulados de Golomb

export function smallestPeriod(bits: Bit[]): number {
  for (let t = 1; t <= bits.length; t++) if (bits.length % t === 0 && bits.every((b, i) => b === bits[i % t])) return t
  return bits.length
}

export type Golomb = {
  ones: number
  zeros: number
  g1: boolean
  runs: { length: number; total: number; blocks: number; gaps: number }[]
  runCount: number
  g2: boolean
  // Autocorrelación C(τ) = (coincidencias − diferencias)/T para τ = 1…T−1, por T.
  correlation: number[]
  g3: boolean
}

export function golomb(bits: Bit[]): Golomb {
  const T = bits.length
  const ones = bits.filter(Boolean).length
  const zeros = T - ones
  // Rachas sobre la secuencia periódica: se empieza en un cambio de bit.
  const start = bits.findIndex((b, i) => b !== bits[(i - 1 + T) % T])
  const counts = new Map<number, { blocks: number; gaps: number }>()
  if (start >= 0) {
    for (let i = 0; i < T; ) {
      const bit = bits[(start + i) % T]
      let length = 0
      while (i < T && bits[(start + i) % T] === bit) {
        length++
        i++
      }
      const entry = counts.get(length) ?? { blocks: 0, gaps: 0 }
      if (bit) entry.blocks++
      else entry.gaps++
      counts.set(length, entry)
    }
  }
  const runs = [...counts].map(([length, c]) => ({ length, total: c.blocks + c.gaps, ...c })).sort((a, b) => a.length - b.length)
  const runCount = runs.reduce((t, r) => t + r.total, 0)
  const g2 = runs.length > 0 && runs.every((r) => r.total >= runCount / 2 ** r.length && Math.abs(r.blocks - r.gaps) <= 1)
  const correlation = Array.from({ length: Math.max(T - 1, 0) }, (_, i) => bits.reduce<number>((t, b, j) => t + (b === bits[(j + i + 1) % T] ? 1 : -1), 0))
  return { ones, zeros, g1: Math.abs(ones - zeros) <= 1, runs, runCount, g2, correlation, g3: correlation.length > 0 && correlation.every((c) => c === correlation[0]) }
}

// ---------------------------------------------------------------------------------------------------------------
// Berlekamp-Massey

export type MasseyStep = { index: number; bit: Bit; discrepancy: Bit; length: number; connection: Bit[]; changed: boolean }

export type Massey = { complexity: number; connection: Bit[]; steps: MasseyStep[]; profile: number[] }

// El LFSR más corto que genera la secuencia. `connection` son c₁…c_L (como en `parseConnection`).
export function berlekampMassey(bits: Bit[]): Massey {
  let C: Bit[] = [1]
  let B: Bit[] = [1]
  let L = 0
  let m = 1
  const steps: MasseyStep[] = []
  const profile: number[] = []
  const at = (p: Bit[], i: number): Bit => p[i] ?? 0
  bits.forEach((bit, n) => {
    let d: number = bit
    for (let i = 1; i <= L; i++) d ^= at(C, i) & bits[n - i]
    const before = L
    if (d) {
      const next = Array.from({ length: Math.max(C.length, B.length + m) }, (_, i) => (at(C, i) ^ (i >= m ? at(B, i - m) : 0)) as Bit)
      if (2 * L <= n) {
        B = C
        L = n + 1 - L
        m = 1
      } else m++
      C = next
    } else m++
    profile.push(L)
    steps.push({ index: n, bit, discrepancy: d as Bit, length: L, connection: Array.from({ length: L }, (_, i) => at(C, i + 1)), changed: d === 1 || before !== L })
  })
  return { complexity: L, connection: Array.from({ length: L }, (_, i) => at(C, i + 1)), steps, profile }
}

// ---------------------------------------------------------------------------------------------------------------
// Combinación de registros

export const COMBINERS = [
  { id: "geffe", label: "Geffe: f = x₁x₂ ⊕ x₂x₃ ⊕ x₃", registers: 3 },
  { id: "alternating", label: "Alternating step (el 3.º mueve al 1.º o al 2.º)", registers: 3 },
  { id: "shrinking", label: "Shrinking (el 1.º selecciona bits del 2.º)", registers: 2 },
] as const
export type CombinerId = (typeof COMBINERS)[number]["id"]

export type RegisterSpec = { connection: Bit[]; seed: Bit[] }

export function combine(id: CombinerId, specs: RegisterSpec[], length: number): Bit[] {
  const machines = specs.map(({ connection, seed }) => {
    const feedback = linearFeedback(connection)
    let state = [...seed]
    return {
      peek: () => state[state.length - 1],
      clock() {
        const out = state[state.length - 1]
        state = [feedback(state), ...state.slice(0, -1)]
        return out
      },
    }
  })
  const [a, b, c] = machines
  const result: Bit[] = []
  for (let guard = 0; result.length < length && guard < length * 64; guard++) {
    if (id === "geffe") {
      const [x, y, z] = [a.clock(), b.clock(), c.clock()]
      result.push(((x & y) ^ (y & z) ^ z) as Bit)
    } else if (id === "alternating") {
      if (c.clock()) b.clock()
      else a.clock()
      result.push((a.peek() ^ b.peek()) as Bit)
    } else {
      const select = a.clock()
      const bit = b.clock()
      if (select) result.push(bit)
    }
  }
  return result
}

export function parseSeed(text: string, stages: number, name = "La semilla"): Parsed<Bit[]> {
  const clean = text.replace(/[\s,;]/g, "")
  if (!/^[01]+$/.test(clean)) return { ok: false, error: `${name} solo puede llevar ceros y unos.` }
  if (clean.length !== stages) return { ok: false, error: `${name} tiene que llevar ${stages} bits (uno por celda) y lleva ${clean.length}.` }
  return { ok: true, value: Array.from(clean, (c) => Number(c) as Bit) }
}
