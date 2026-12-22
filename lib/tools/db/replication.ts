// Replicación y quórums (Repositorios de la Información, Tema 10): con N réplicas, escrituras en W y lecturas en R, la lectura ve siempre la última
// escritura si R + W > N, y dos escrituras concurrentes se detectan si W > N/2. Se calcula la disponibilidad y la probabilidad de leer un dato antiguo.
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }
export const MAX_REPLICAS = 30

export function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  let r = 1
  for (let i = 1; i <= Math.min(k, n - k); i++) r = (r * (n - i + 1)) / i
  return Math.round(r)
}

export type Quorum = {
  n: number; r: number; w: number
  strongReads: boolean; writeConflicts: boolean
  toleratedWriteFailures: number; toleratedReadFailures: number
  staleProbability: number; writeAvailability: number; readAvailability: number
  kind: string
}

// Probabilidad de que al menos `need` de `n` réplicas estén disponibles, cada una con probabilidad `up`.
export function availability(n: number, need: number, up: number): number {
  let total = 0
  for (let k = need; k <= n; k++) total += binomial(n, k) * up ** k * (1 - up) ** (n - k)
  return total
}

export function quorum(n: number, r: number, w: number, up: number): Parsed<Quorum> {
  if (!Number.isInteger(n) || n < 1 || n > MAX_REPLICAS) return { ok: false, error: `N debe estar entre 1 y ${MAX_REPLICAS}.` }
  if (!Number.isInteger(r) || r < 1 || r > n) return { ok: false, error: "R debe estar entre 1 y N." }
  if (!Number.isInteger(w) || w < 1 || w > n) return { ok: false, error: "W debe estar entre 1 y N." }
  if (!(up >= 0 && up <= 1)) return { ok: false, error: "La disponibilidad de cada nodo va de 0 a 1." }
  const strongReads = r + w > n
  // La lectura devuelve algo antiguo solo si los R nodos leídos caen todos entre los N − W que no recibieron la última escritura.
  const staleProbability = binomial(n - w, r) / binomial(n, r)
  const kind = strongReads ? (w === n ? "Escritura en todos (ROWA)" : "Consistencia fuerte por quórum") : r === 1 && w === 1 ? "Consistencia eventual pura" : "Consistencia eventual"
  return { ok: true, value: { n, r, w, strongReads, writeConflicts: 2 * w > n, toleratedWriteFailures: n - w, toleratedReadFailures: n - r, staleProbability, writeAvailability: availability(n, w, up), readAvailability: availability(n, r, up), kind } }
}

// Todas las combinaciones (W, R) de un N dado, para la tabla de comparación.
export function grid(n: number, up: number) {
  const rows: Quorum[] = []
  for (let w = 1; w <= n; w++) for (let r = 1; r <= n; r++) {
    const q = quorum(n, r, w, up)
    if (q.ok) rows.push(q.value)
  }
  return rows
}
