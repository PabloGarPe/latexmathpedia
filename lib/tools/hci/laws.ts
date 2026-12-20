// Leyes de la interacción persona-máquina: Fitts, Hick-Hyman, ley de la práctica y el modelo de nivel de
// pulsaciones (KLM-GOMS), más las cuentas del experimento de Fitts. Puro y sin framework.
import { linearRegression, type Regression } from "../stats/regression.ts"

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

// ───────────── Fitts ─────────────

export type FittsVariant = "shannon" | "fitts" | "welford"

export const FITTS_VARIANTS: { value: FittsVariant; label: string }[] = [
  { value: "shannon", label: "Shannon (MacKenzie): log₂(D/W + 1)" },
  { value: "fitts", label: "Fitts original: log₂(2D/W)" },
  { value: "welford", label: "Welford: log₂(D/W + 0,5)" },
]

// Índice de dificultad en bits. `d` es la distancia al centro del objetivo y `w` su anchura en el eje del movimiento.
export function fittsIndex(d: number, w: number, variant: FittsVariant = "shannon"): number {
  if (variant === "fitts") return Math.log2((2 * d) / w)
  if (variant === "welford") return Math.log2(d / w + 0.5)
  return Math.log2(d / w + 1)
}

// Tiempo de movimiento previsto en las mismas unidades que `a` (la ordenada) y `b` (ms por bit).
export const fittsTime = (a: number, b: number, id: number) => a + b * id

// Capacidad de transmisión en bits/s a partir del tiempo en milisegundos.
export const throughput = (id: number, ms: number) => (id / ms) * 1000

// ───────────── Hick ─────────────

// Hick con n opciones equiprobables: log₂(n + 1) bits (el +1 es la opción de «no elegir ninguna»).
export const hickEqual = (n: number) => Math.log2(n + 1)

// Con probabilidades pᵢ: H = Σ pᵢ·log₂(1/pᵢ + 1).
export const hickWeighted = (p: number[]) => p.reduce((sum, value) => sum + (value > 0 ? value * Math.log2(1 / value + 1) : 0), 0)

// Entropía de Shannon, para la forma de Hick-Hyman: H = Σ pᵢ·log₂(1/pᵢ).
export const entropy = (p: number[]) => p.reduce((sum, value) => sum + (value > 0 ? value * Math.log2(1 / value) : 0), 0)

// Lista de probabilidades: en tanto por uno (suman 1) o en porcentaje (suman 100).
export function parseProbabilities(values: number[]): Parsed<number[]> {
  if (values.length < 2) return { ok: false, error: "Hacen falta al menos dos opciones." }
  if (values.length > 50) return { ok: false, error: "Como mucho 50 opciones." }
  if (values.some((value) => !(value >= 0))) return { ok: false, error: "Las probabilidades no pueden ser negativas." }
  const sum = values.reduce((a, b) => a + b, 0)
  if (Math.abs(sum - 1) < 1e-6) return { ok: true, value: values }
  if (Math.abs(sum - 100) < 1e-6) return { ok: true, value: values.map((value) => value / 100) }
  return { ok: false, error: `Las probabilidades suman ${Number(sum.toPrecision(6))}: tienen que sumar 1 (o 100 si son porcentajes).` }
}

// ───────────── Ley de la práctica ─────────────

// T(n) = T₁·n^(−α).
export const practiceTime = (t1: number, alpha: number, n: number) => t1 * n ** -alpha
// Ensayos necesarios para bajar a `target`.
export const trialsToReach = (t1: number, alpha: number, target: number) => (t1 / target) ** (1 / alpha)

// ───────────── KLM ─────────────

export const KLM_TIMES: Record<string, { seconds: number; label: string }> = {
  K: { seconds: 0.28, label: "Pulsar una tecla" },
  P: { seconds: 1.1, label: "Apuntar con el ratón a un objetivo" },
  H: { seconds: 0.4, label: "Cambiar la mano entre teclado y ratón" },
  M: { seconds: 1.35, label: "Preparación mental" },
  B: { seconds: 0.1, label: "Pulsar o soltar el botón del ratón" },
  BB: { seconds: 0.2, label: "Clic completo (pulsar y soltar)" },
}

export const TYPIST_SPEEDS: { value: string; seconds: number; label: string }[] = [
  { value: "0.2", seconds: 0.2, label: "Mecanógrafo hábil (0,20 s por tecla)" },
  { value: "0.28", seconds: 0.28, label: "Usuario medio (0,28 s)" },
  { value: "0.5", seconds: 0.5, label: "Lento, con texto sin sentido (0,50 s)" },
  { value: "1.2", seconds: 1.2, label: "Sin saber dónde están las teclas (1,20 s)" },
]

export type KlmLine = { operator: string; label: string; count: number; each: number; total: number }
export type KlmResult = { total: number; lines: KlmLine[]; operators: number }

// Secuencia de operadores separados por espacios: `M P BB H 5K`, con un número delante para repetir y `R2,5` (o
// `R(2,5)`) para una espera del sistema de 2,5 s.
export function parseKlm(text: string, keySeconds: number): Parsed<KlmResult> {
  const tokens = text.split(/[\s;]+/).filter(Boolean)
  if (!tokens.length) return { ok: false, error: "Escribe al menos un operador (K, P, H, M, B, BB o R)." }
  const byOperator = new Map<string, KlmLine>()
  let operators = 0
  for (const token of tokens) {
    const wait = /^(\d*)R\(?(\d+(?:[.,]\d+)?)\)?$/i.exec(token)
    if (wait) {
      const count = wait[1] ? Number(wait[1]) : 1
      const seconds = Number(wait[2].replace(",", "."))
      const key = `R${wait[2].replace(".", ",")}`
      const line = byOperator.get(key) ?? { operator: key, label: "Espera de la respuesta del sistema", count: 0, each: seconds, total: 0 }
      line.count += count
      line.total += count * seconds
      byOperator.set(key, line)
      operators += count
      continue
    }
    const match = /^(\d*)(BB|[KPHMB])$/i.exec(token)
    if (!match) return { ok: false, error: `No entiendo «${token}»: los operadores son K, P, H, M, B, BB y R (con un número delante para repetirlos).` }
    const count = match[1] ? Number(match[1]) : 1
    if (count < 1 || count > 1000) return { ok: false, error: `«${token}»: la repetición va de 1 a 1000.` }
    const operator = match[2].toUpperCase()
    const each = operator === "K" ? keySeconds : KLM_TIMES[operator].seconds
    const line = byOperator.get(operator) ?? { operator, label: KLM_TIMES[operator].label, count: 0, each, total: 0 }
    line.count += count
    line.total += count * each
    byOperator.set(operator, line)
    operators += count
  }
  const lines = [...byOperator.values()]
  return { ok: true, value: { total: lines.reduce((sum, line) => sum + line.total, 0), lines, operators } }
}

// ───────────── Experimento de Fitts ─────────────

export type Condition = { d: number; w: number }
export type Trial = { d: number; w: number; ms: number; hit: boolean }

export const TARGET_WIDTHS = [16, 32, 64]

// Las seis condiciones (dos distancias × tres anchuras) para un área de `available` píxeles de ancho.
export function buildConditions(available: number): Condition[] {
  const room = Math.max(160, available) - Math.max(...TARGET_WIDTHS)
  const distances = [Math.round(room * 0.35), Math.round(room * 0.85)]
  return distances.flatMap((d) => TARGET_WIDTHS.map((w) => ({ d, w })))
}

export type ConditionSummary = { d: number; w: number; id: number; trials: number; hits: number; errors: number; meanMs: number | null; throughput: number | null }

export type ExperimentSummary = {
  rows: ConditionSummary[]
  fit: Regression | null
  // Media de los throughput de cada condición (bits/s).
  throughput: number | null
  errorRate: number
}

// Resumen de los ensayos: por condición, la media de los aciertos (los fallos no entran en el tiempo, pero sí
// en la tasa de error) y la recta MT = a + b·ID por mínimos cuadrados sobre esas medias.
export function summarize(trials: Trial[]): ExperimentSummary {
  const keys = new Map<string, Condition>()
  for (const t of trials) keys.set(`${t.d}x${t.w}`, { d: t.d, w: t.w })
  const rows: ConditionSummary[] = [...keys.values()]
    .map(({ d, w }) => {
      const own = trials.filter((t) => t.d === d && t.w === w)
      const hits = own.filter((t) => t.hit)
      const id = fittsIndex(d, w)
      const meanMs = hits.length ? hits.reduce((sum, t) => sum + t.ms, 0) / hits.length : null
      return { d, w, id, trials: own.length, hits: hits.length, errors: own.length - hits.length, meanMs, throughput: meanMs ? throughput(id, meanMs) : null }
    })
    .sort((x, y) => x.id - y.id || x.d - y.d)
  const timed = rows.filter((row) => row.meanMs != null)
  const fit = timed.length >= 2 ? linearRegression(timed.map((row) => ({ x: row.id, y: row.meanMs as number }))) : null
  const rates = timed.map((row) => row.throughput as number)
  return {
    rows,
    fit,
    throughput: rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : null,
    errorRate: trials.length ? trials.filter((t) => !t.hit).length / trials.length : 0,
  }
}
