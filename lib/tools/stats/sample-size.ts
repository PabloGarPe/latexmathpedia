import { standardNormalQuantile } from "./normal.ts"

// Tamaño de muestra para estimar con un margen de error E y un nivel de confianza dados.
//  · Media: n = (z·σ / E)².
//  · Proporción: n = z²·p(1 − p) / E² (con p = 0,5 se cubre el peor caso).
// Con una población finita de tamaño N se corrige: n′ = n / (1 + (n − 1)/N).

export type SampleSize = {
  z: number
  // Valor sin redondear.
  exact: number
  // Redondeado hacia arriba: el tamaño mínimo.
  n: number
  // Con la corrección por población finita (solo si se da N).
  adjusted: number | null
}

// Redondeo al alza que no sube un entero exacto por el error de coma flotante (216,0000000001 → 216).
const ceil = (value: number) => Math.max(1, Math.ceil(value - 1e-9))

function finish(z: number, exact: number, population: number | null): SampleSize {
  const adjusted = population == null ? null : ceil(exact / (1 + (exact - 1) / population))
  return { z, exact, n: ceil(exact), adjusted }
}

export function meanSampleSize(input: { sigma: number; error: number; confidence: number; population: number | null }): SampleSize {
  const z = standardNormalQuantile(1 - (1 - input.confidence) / 2)
  return finish(z, ((z * input.sigma) / input.error) ** 2, input.population)
}

export function proportionSampleSize(input: { p: number; error: number; confidence: number; population: number | null }): SampleSize {
  const z = standardNormalQuantile(1 - (1 - input.confidence) / 2)
  return finish(z, (z * z * input.p * (1 - input.p)) / (input.error * input.error), input.population)
}
