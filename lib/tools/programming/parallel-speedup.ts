// Aceleración del código paralelo (Tecnología y Paradigmas de la Programación, tema 4): ley de Amdahl (tamaño fijo), ley de Gustafson
// (tamaño que crece con los núcleos), eficiencia y fracción secuencial medida de Karp–Flatt.
export const amdahlSpeedup = (parallelFraction: number, cores: number) => 1 / (1 - parallelFraction + parallelFraction / cores)
export const amdahlLimit = (parallelFraction: number) => (parallelFraction >= 1 ? Infinity : 1 / (1 - parallelFraction))
// α: fracción secuencial del tiempo **en la ejecución paralela**.
export const gustafsonSpeedup = (serialFraction: number, cores: number) => cores - serialFraction * (cores - 1)
export const efficiency = (speedup: number, cores: number) => speedup / cores
// Fracción secuencial experimental e = (1/S − 1/n) / (1 − 1/n), para n > 1.
export const karpFlatt = (speedup: number, cores: number) => (1 / speedup - 1 / cores) / (1 - 1 / cores)

// Núcleos necesarios para alcanzar una aceleración objetivo con Amdahl, o null si el límite 1/(1 − p) no llega.
export function coresFor(parallelFraction: number, target: number): number | null {
  if (target <= 1) return 1
  const denominator = 1 / target - (1 - parallelFraction)
  return denominator <= 1e-12 ? null : parallelFraction / denominator
}

export type SpeedupRow = { cores: number; amdahl: number; gustafson: number; efficiency: number }

export function speedupTable(parallelFraction: number, coresList: number[]): SpeedupRow[] {
  return coresList.map((cores) => {
    const amdahl = amdahlSpeedup(parallelFraction, cores)
    return { cores, amdahl, gustafson: gustafsonSpeedup(1 - parallelFraction, cores), efficiency: efficiency(amdahl, cores) }
  })
}
