// Algoritmo del banquero (Dijkstra): estado seguro, secuencias seguras y petición de recursos.

export type Matrix = number[][]
export type BankerState = { allocation: Matrix; max: Matrix; available: number[] }
export type SafetyStep = { process: number; workBefore: number[]; workAfter: number[] }
export type SafetyResult = {
  safe: boolean
  // Orden en que terminan los procesos (la secuencia segura que da el algoritmo: siempre el primero que cabe).
  sequence: number[]
  steps: SafetyStep[]
  // Si no es seguro, los procesos que no pueden terminar.
  stuck: number[]
  // Cuántas secuencias seguras distintas existen.
  sequenceCount: number
}
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const MAX_PROCESSES = 12
export const MAX_RESOURCES = 8

function parseRows(text: string, name: string): Parsed<number[][]> {
  const rows: number[][] = []
  for (const [i, raw] of text.split(/\r?\n/).entries()) {
    const line = raw.replace(/#.*/, "").trim()
    if (!line) continue
    const tokens = line.replace(/^[A-Za-z]\w*\s*:/, "").split(/[\s,;]+/).filter(Boolean)
    if (tokens.some((token) => !/^\d{1,6}$/.test(token))) return { ok: false, error: `${name}, línea ${i + 1}: usa enteros no negativos.` }
    rows.push(tokens.map(Number))
  }
  return { ok: true, value: rows }
}

export function parseState(allocationText: string, maxText: string, availableText: string): Parsed<BankerState> {
  const allocation = parseRows(allocationText, "Asignación")
  if (!allocation.ok) return allocation
  const max = parseRows(maxText, "Máximo")
  if (!max.ok) return max
  const available = parseRows(availableText, "Disponible")
  if (!available.ok) return available
  const n = allocation.value.length
  if (n === 0) return { ok: false, error: "Escribe la matriz de asignación (una fila por proceso)." }
  if (n > MAX_PROCESSES) return { ok: false, error: `Como mucho ${MAX_PROCESSES} procesos.` }
  if (max.value.length !== n) return { ok: false, error: `La matriz de máximos tiene ${max.value.length} filas y la de asignación ${n}: deben coincidir.` }
  if (available.value.length !== 1) return { ok: false, error: "Disponible es una sola fila con un número por tipo de recurso." }
  const m = available.value[0].length
  if (m === 0 || m > MAX_RESOURCES) return { ok: false, error: `Entre 1 y ${MAX_RESOURCES} tipos de recurso.` }
  for (let i = 0; i < n; i++) {
    if (allocation.value[i].length !== m) return { ok: false, error: `Asignación, proceso ${i}: tiene ${allocation.value[i].length} columnas y deberían ser ${m}.` }
    if (max.value[i].length !== m) return { ok: false, error: `Máximo, proceso ${i}: tiene ${max.value[i].length} columnas y deberían ser ${m}.` }
    for (let j = 0; j < m; j++) if (allocation.value[i][j] > max.value[i][j]) return { ok: false, error: `El proceso ${i} tiene asignadas más unidades del recurso ${j} (${allocation.value[i][j]}) que su máximo (${max.value[i][j]}).` }
  }
  return { ok: true, value: { allocation: allocation.value, max: max.value, available: available.value[0] } }
}

export const need = (state: BankerState): Matrix => state.max.map((row, i) => row.map((value, j) => value - state.allocation[i][j]))
const leq = (a: number[], b: number[]) => a.every((value, j) => value <= b[j])
const add = (a: number[], b: number[]) => a.map((value, j) => value + b[j])

export function safety(state: BankerState): SafetyResult {
  const n = state.allocation.length
  const needs = need(state)
  const done = new Array<boolean>(n).fill(false)
  let work = [...state.available]
  const sequence: number[] = []
  const steps: SafetyStep[] = []
  for (;;) {
    const next = needs.findIndex((row, i) => !done[i] && leq(row, work))
    if (next < 0) break
    const workAfter = add(work, state.allocation[next])
    steps.push({ process: next, workBefore: work, workAfter })
    work = workAfter
    done[next] = true
    sequence.push(next)
  }
  // Recuento de secuencias seguras: el «trabajo» de un conjunto de procesos terminados no depende del orden.
  const counts = new Map<number, number>([[0, 1]])
  const full = (1 << n) - 1
  for (let mask = 0; mask < full; mask++) {
    const ways = counts.get(mask)
    if (!ways) continue
    let current = [...state.available]
    for (let i = 0; i < n; i++) if (mask & (1 << i)) current = add(current, state.allocation[i])
    for (let i = 0; i < n; i++) if (!(mask & (1 << i)) && leq(needs[i], current)) counts.set(mask | (1 << i), (counts.get(mask | (1 << i)) ?? 0) + ways)
  }
  return {
    safe: sequence.length === n,
    sequence,
    steps,
    stuck: done.map((d, i) => (d ? -1 : i)).filter((i) => i >= 0),
    sequenceCount: counts.get(full) ?? 0,
  }
}

export type RequestResult =
  | { kind: "exceeds-need" }
  | { kind: "wait" }
  | { kind: "unsafe"; after: BankerState; result: SafetyResult }
  | { kind: "granted"; after: BankerState; result: SafetyResult }

// Petición del proceso `process` de `request` unidades de cada recurso: se concede solo si no pasa de lo que
// le falta, hay disponible y el estado resultante sigue siendo seguro.
export function requestResources(state: BankerState, process: number, request: number[]): RequestResult {
  const needs = need(state)
  if (!leq(request, needs[process])) return { kind: "exceeds-need" }
  if (!leq(request, state.available)) return { kind: "wait" }
  const after: BankerState = {
    allocation: state.allocation.map((row, i) => (i === process ? add(row, request) : row)),
    max: state.max,
    available: state.available.map((value, j) => value - request[j]),
  }
  const result = safety(after)
  return { kind: result.safe ? "granted" : "unsafe", after, result }
}
