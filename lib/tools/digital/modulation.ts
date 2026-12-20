// Modulación digital como en los apuntes de FCR: QPSK (2 bits por fase) y PAM-5 (2 bits por nivel de amplitud).

export const QPSK_PHASES: Record<string, number> = { "11": 45, "01": 135, "00": 225, "10": 315 }
/** En PAM-5 el nivel 0 no se usa para datos. */
export const PAM5_LEVELS: Record<string, number> = { "00": -2, "01": -1, "10": 1, "11": 2 }

export const MAX_MODULATION_BITS = 128

export type Scheme = "qpsk" | "pam5"
export type Symbol = { index: number; bits: string; value: number }

export function modulate(bits: string, scheme: Scheme): Symbol[] {
  const table = scheme === "qpsk" ? QPSK_PHASES : PAM5_LEVELS
  const symbols: Symbol[] = []
  for (let i = 0; i + 1 < bits.length; i += 2) symbols.push({ index: i / 2 + 1, bits: bits.slice(i, i + 2), value: table[bits.slice(i, i + 2)] })
  return symbols
}

/** Recuperación de los bits a partir de los símbolos (el receptor elige la fase o el nivel más cercano). */
export function demodulate(values: number[], scheme: Scheme): string {
  const table = scheme === "qpsk" ? QPSK_PHASES : PAM5_LEVELS
  return values
    .map((value) => {
      let best = ""
      let distance = Infinity
      for (const [bits, level] of Object.entries(table)) {
        const raw = Math.abs(value - level)
        const d = scheme === "qpsk" ? Math.min(raw, 360 - raw) : raw
        if (d < distance) {
          distance = d
          best = bits
        }
      }
      return best
    })
    .join("")
}

/** Velocidad = símbolos por segundo × bits por símbolo × canales en paralelo. */
export const bitRate = (symbolRate: number, bitsPerSymbol: number, channels: number) => symbolRate * bitsPerSymbol * channels

export const BITS_PER_SYMBOL = 2

/** Muestras de la portadora cos(2π·ciclos·t + φ) de un símbolo QPSK para dibujarlo. */
export function carrierSamples(phaseDegrees: number, cycles: number, points: number) {
  return Array.from({ length: points + 1 }, (_, i) => Math.cos(2 * Math.PI * cycles * (i / points) + (phaseDegrees * Math.PI) / 180))
}
