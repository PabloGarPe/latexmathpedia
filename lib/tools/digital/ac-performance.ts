// Rendimiento de un computador (Arquitectura de Computadores): ley de hierro, CPI medio, MIPS,
// ley de Amdahl (varias mejoras), medias de benchmarks, segmentación ideal y tiempo medio de acceso.

export type Mix = { name: string; fraction: number; cpi: number }

export function weightedCpi(mix: Mix[]): number {
  return mix.reduce((sum, m) => sum + m.fraction * m.cpi, 0)
}

export type IronLaw = { time: number; cpi: number; mips: number; ips: number }

// T = N · CPI / f; MIPS = f / (CPI · 10⁶). `frequency` en Hz, `instructions` en unidades.
export function ironLaw(instructions: number, cpi: number, frequency: number): IronLaw {
  const time = (instructions * cpi) / frequency
  return { time, cpi, mips: frequency / (cpi * 1e6), ips: frequency / cpi }
}

export type Improvement = { name: string; fraction: number; speedup: number }

export type AmdahlResult = { speedup: number; unaffected: number; limit: number; improved: number }

// Aceleración global = 1 / ((1 − ΣF) + Σ F_i / S_i). La fracción es del tiempo original.
export function amdahl(parts: Improvement[]): AmdahlResult | { error: string } {
  const total = parts.reduce((s, p) => s + p.fraction, 0)
  if (parts.some((p) => !(p.fraction >= 0) || !(p.speedup > 0))) return { error: "Las fracciones no pueden ser negativas y las aceleraciones deben ser positivas." }
  if (total > 1 + 1e-9) return { error: "Las fracciones suman más de 1." }
  const unaffected = Math.max(0, 1 - total)
  const improved = unaffected + parts.reduce((s, p) => s + p.fraction / p.speedup, 0)
  return { speedup: 1 / improved, unaffected, limit: total >= 1 - 1e-12 ? Infinity : 1 / unaffected, improved }
}

export function amdahlCurve(fraction: number, maxSpeedup: number, points = 40): { speedup: number; global: number }[] {
  const result: { speedup: number; global: number }[] = []
  for (let i = 0; i < points; i++) {
    const s = 1 + ((maxSpeedup - 1) * i) / (points - 1)
    result.push({ speedup: s, global: 1 / (1 - fraction + fraction / s) })
  }
  return result
}

export const arithmeticMean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
export const harmonicMean = (xs: number[]) => xs.length / xs.reduce((a, b) => a + 1 / b, 0)
export const geometricMean = (xs: number[]) => Math.exp(xs.reduce((a, b) => a + Math.log(b), 0) / xs.length)

// Segmentación ideal de k etapas: n instrucciones tardan k + n − 1 ciclos.
export function idealPipeline(k: number, n: number, stageTime: number, unpipelinedTime: number) {
  const cycles = k + n - 1
  const pipelined = cycles * stageTime
  const sequential = n * unpipelinedTime
  return { cycles, pipelined, sequential, speedup: sequential / pipelined, limit: unpipelinedTime / stageTime }
}

export type Level = { name: string; hit: number; time: number }

// Tiempo medio de acceso secuencial: un fallo paga el acceso al nivel y después el del siguiente,
// t₁ + (1 − h₁)·(t₂ + (1 − h₂)·(…)); el último nivel siempre acierta.
export function averageAccess(levels: Level[]): number {
  let result = levels[levels.length - 1].time
  for (let i = levels.length - 2; i >= 0; i--) result = levels[i].hit * levels[i].time + (1 - levels[i].hit) * (levels[i].time + result)
  return result
}

// Variante de los apuntes (tr = A_c·t_c + (1 − A_c)·t_resto): el fallo no vuelve a pagar el acceso al nivel.
export function averageAccessParallel(levels: Level[]): number {
  let result = levels[levels.length - 1].time
  for (let i = levels.length - 2; i >= 0; i--) result = levels[i].hit * levels[i].time + (1 - levels[i].hit) * result
  return result
}
