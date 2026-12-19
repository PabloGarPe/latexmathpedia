// Planificación de procesos de la CPU: FCFS, SJF, SRTF, prioridades (con y sin expropiación) y Round Robin.
// Tiempos enteros. Desempates: primero el que llegó antes y, si también empatan, el que va antes en la lista.
// En Round Robin, los procesos que llegan mientras otro se ejecuta (o justo cuando acaba su quantum) entran
// en la cola ANTES que el que se expulsa.

export type Algorithm = "fcfs" | "sjf" | "srtf" | "prio" | "prio-p" | "rr"

export type Process = { name: string; arrival: number; burst: number; priority: number }
// Un tramo del diagrama de Gantt; `name` null es CPU ociosa.
export type Segment = { name: string | null; start: number; end: number }
export type ProcessStats = Process & { firstStart: number; finish: number; turnaround: number; waiting: number; response: number }
export type Schedule = {
  segments: Segment[]
  stats: ProcessStats[]
  averages: { turnaround: number; waiting: number; response: number }
  total: number
  contextSwitches: number
  utilization: number
}

export const ALGORITHMS: { value: Algorithm; label: string }[] = [
  { value: "fcfs", label: "FCFS (el primero que llega)" },
  { value: "sjf", label: "SJF (ráfaga más corta, sin expropiación)" },
  { value: "srtf", label: "SRTF (tiempo restante más corto)" },
  { value: "prio", label: "Prioridades (sin expropiación)" },
  { value: "prio-p", label: "Prioridades (con expropiación)" },
  { value: "rr", label: "Round Robin" },
]

export const MAX_PROCESSES = 30
const MAX_TIME = 100_000

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

// Una línea por proceso: «nombre llegada ráfaga [prioridad]». Separan espacios, comas, punto y coma o tabuladores;
// `#` abre un comentario. La prioridad, si falta, es 0 (un número menor es más prioritario).
export function parseProcesses(text: string): Parsed<Process[]> {
  const processes: Process[] = []
  const lines = text.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/#.*/, "").trim()
    if (!line) continue
    const tokens = line.split(/[\s,;]+/).filter(Boolean)
    if (tokens.length < 3 || tokens.length > 4) return { ok: false, error: `Línea ${i + 1}: usa «nombre llegada ráfaga [prioridad]».` }
    const [name, ...numbers] = tokens
    if (name.length > 12) return { ok: false, error: `Línea ${i + 1}: el nombre es demasiado largo (máximo 12 caracteres).` }
    if (processes.some((p) => p.name === name)) return { ok: false, error: `Línea ${i + 1}: «${name}» está repetido.` }
    const values = numbers.map((token) => (/^\d+$/.test(token) ? Number(token) : NaN))
    if (values.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `Línea ${i + 1}: la llegada, la ráfaga y la prioridad son enteros no negativos.` }
    const [arrival, burst, priority = 0] = values
    if (burst < 1) return { ok: false, error: `Línea ${i + 1}: la ráfaga es de al menos 1.` }
    if (arrival > MAX_TIME || burst > MAX_TIME) return { ok: false, error: `Línea ${i + 1}: los tiempos no pueden pasar de ${MAX_TIME}.` }
    processes.push({ name, arrival, burst, priority })
  }
  if (processes.length === 0) return { ok: false, error: "Escribe al menos un proceso." }
  if (processes.length > MAX_PROCESSES) return { ok: false, error: `Como mucho ${MAX_PROCESSES} procesos.` }
  if (processes.reduce((sum, p) => sum + p.burst, 0) > MAX_TIME) return { ok: false, error: `Las ráfagas suman más de ${MAX_TIME}.` }
  return { ok: true, value: processes }
}

export function schedule(processes: Process[], algorithm: Algorithm, quantum = 2): Schedule {
  const n = processes.length
  const remaining = processes.map((p) => p.burst)
  const firstStart = new Array<number>(n).fill(-1)
  const finish = new Array<number>(n).fill(-1)
  const segments: Segment[] = []
  const push = (index: number | null, start: number, end: number) => {
    if (end <= start) return
    const name = index == null ? null : processes[index].name
    const last = segments[segments.length - 1]
    if (last && last.name === name && last.end === start) last.end = end
    else segments.push({ name, start, end })
    if (index != null && firstStart[index] < 0) firstStart[index] = start
  }
  const byArrival = processes.map((_, i) => i).sort((a, b) => processes[a].arrival - processes[b].arrival || a - b)
  let time = 0

  if (algorithm === "rr") {
    const queue: number[] = []
    let next = 0
    const admit = () => {
      while (next < n && processes[byArrival[next]].arrival <= time) queue.push(byArrival[next++])
    }
    while (finish.some((value) => value < 0)) {
      admit()
      if (queue.length === 0) {
        const arrival = processes[byArrival[next]].arrival
        push(null, time, arrival)
        time = arrival
        continue
      }
      const current = queue.shift()!
      const run = Math.min(Math.max(1, quantum), remaining[current])
      push(current, time, time + run)
      time += run
      remaining[current] -= run
      admit()
      if (remaining[current] > 0) queue.push(current)
      else finish[current] = time
    }
  } else {
    const key = (i: number): number[] => {
      const p = processes[i]
      if (algorithm === "sjf") return [p.burst, p.arrival, i]
      if (algorithm === "srtf") return [remaining[i], p.arrival, i]
      if (algorithm === "prio" || algorithm === "prio-p") return [p.priority, p.arrival, i]
      return [p.arrival, i]
    }
    const better = (a: number, b: number) => {
      const ka = key(a)
      const kb = key(b)
      for (let k = 0; k < ka.length; k++) if (ka[k] !== kb[k]) return ka[k] < kb[k]
      return false
    }
    const preemptive = algorithm === "srtf" || algorithm === "prio-p"
    while (finish.some((value) => value < 0)) {
      let pick = -1
      for (let i = 0; i < n; i++) {
        if (finish[i] >= 0 || processes[i].arrival > time) continue
        if (pick < 0 || better(i, pick)) pick = i
      }
      if (pick < 0) {
        const arrival = Math.min(...processes.filter((_, i) => finish[i] < 0).map((p) => p.arrival))
        push(null, time, arrival)
        time = arrival
        continue
      }
      let run = remaining[pick]
      if (preemptive) {
        const upcoming = processes.filter((p, i) => finish[i] < 0 && p.arrival > time).map((p) => p.arrival)
        if (upcoming.length) run = Math.min(run, Math.min(...upcoming) - time)
      }
      push(pick, time, time + run)
      time += run
      remaining[pick] -= run
      if (remaining[pick] === 0) finish[pick] = time
    }
  }

  const stats: ProcessStats[] = processes.map((p, i) => ({
    ...p,
    firstStart: firstStart[i],
    finish: finish[i],
    turnaround: finish[i] - p.arrival,
    waiting: finish[i] - p.arrival - p.burst,
    response: firstStart[i] - p.arrival,
  }))
  const mean = (pick: (s: ProcessStats) => number) => stats.reduce((sum, s) => sum + pick(s), 0) / n
  const busy = segments.filter((s) => s.name != null).reduce((sum, s) => sum + s.end - s.start, 0)
  const runs = segments.filter((s) => s.name != null)
  let contextSwitches = 0
  for (let i = 1; i < runs.length; i++) if (runs[i].name !== runs[i - 1].name) contextSwitches++
  return {
    segments,
    stats,
    averages: { turnaround: mean((s) => s.turnaround), waiting: mean((s) => s.waiting), response: mean((s) => s.response) },
    total: time,
    contextSwitches,
    utilization: time > 0 ? busy / time : 0,
  }
}
