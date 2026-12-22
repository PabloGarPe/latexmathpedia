// Modelo del Procesador Humano (Card, Moran y Newell): tiempo de reacción como suma de ciclos
// perceptuales, cognitivos y motores, con los valores medios y los extremos de los apuntes.

export type Cycle = { typical: number; fast: number; slow: number }

export const CYCLES = {
  perceptual: { typical: 100, fast: 50, slow: 200 },
  cognitive: { typical: 70, fast: 25, slow: 170 },
  motor: { typical: 70, fast: 30, slow: 100 },
} as const satisfies Record<string, Cycle>

export type Processor = keyof typeof CYCLES

export type MemoryProfile = { persistence: Cycle; capacity: Cycle }

// Memorias del sistema perceptual: tiempo de extinción (ms) y tamaño (caracteres).
export const MEMORIES = {
  visual: { persistence: { typical: 200, fast: 70, slow: 1000 }, capacity: { typical: 17, fast: 7, slow: 17 } },
  auditory: { persistence: { typical: 1500, fast: 900, slow: 3500 }, capacity: { typical: 5, fast: 4.4, slow: 6.2 } },
} as const satisfies Record<string, MemoryProfile>

export type Memory = keyof typeof MEMORIES

export type Cycles = Record<Processor, number>

export const MAX_CYCLES = 50

export type Estimate = { typical: number; fast: number; slow: number; byProcessor: { processor: Processor; cycles: number; typical: number }[] }

export function estimateTime(cycles: Cycles): Estimate {
  const total = (key: keyof Cycle) => (Object.keys(CYCLES) as Processor[]).reduce((sum, processor) => sum + cycles[processor] * CYCLES[processor][key], 0)
  return {
    typical: total("typical"),
    fast: total("fast"),
    slow: total("slow"),
    byProcessor: (Object.keys(CYCLES) as Processor[]).map((processor) => ({ processor, cycles: cycles[processor], typical: cycles[processor] * CYCLES[processor].typical })),
  }
}

// ¿Sigue disponible un estímulo en la memoria sensorial pasados `ms` milisegundos? Según el caso del modelo.
export function memoryStatus(memory: Memory, ms: number): { typical: boolean; fast: boolean; slow: boolean } {
  const { persistence } = MEMORIES[memory]
  return { typical: ms <= persistence.typical, fast: ms <= persistence.fast, slow: ms <= persistence.slow }
}

// Tamaño de la memoria a corto plazo: 7 ± 2 elementos; los trozos (chunks) son los que cuentan.
export function shortTermFit(chunks: number): "cabe" | "justo" | "no cabe" {
  if (chunks <= 5) return "cabe"
  if (chunks <= 9) return "justo"
  return "no cabe"
}
