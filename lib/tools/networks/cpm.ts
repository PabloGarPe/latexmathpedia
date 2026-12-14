// Camino crítico (CPM) y PERT: tiempos tempranos y tardíos, holguras y actividades críticas de un proyecto escrito como
// una lista de actividades con sus precedentes. Pura.
import { dist } from "./format.ts"
import { normalCdf } from "../stats/normal.ts"

export type Activity = {
  name: string
  // Duración esperada: la dada (CPM) o (a + 4m + b) / 6 (PERT).
  duration: number
  // Varianza PERT ((b − a) / 6)²; 0 si la duración es un solo número.
  variance: number
  // Tiempos optimista, más probable y pesimista, si se dieron los tres.
  estimates: [number, number, number] | null
  preds: number[]
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const MAX_ACTIVITIES = 40

const NUMBER = "\\d+(?:[.,]\\d+)?"
const SINGLE = new RegExp(`^${NUMBER}$`)
const TRIPLE = new RegExp(`^${NUMBER}/${NUMBER}/${NUMBER}$`)
const toNumber = (token: string) => Number(token.replace(",", "."))

// Una actividad por línea: `nombre duración precedentes`, con los precedentes separados por comas o espacios, o `-`
// si no tiene. La duración es un número (CPM) o `optimista/probable/pesimista` (PERT: `2/4/9`).
export function parseActivities(text: string): Parsed<Activity[]> {
  const lines = text
    .split(/[\n;]/)
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"))
  if (lines.length === 0) return { ok: false, error: "Escribe al menos una actividad: nombre, duración y precedentes (A 3 -)." }
  if (lines.length > MAX_ACTIVITIES) return { ok: false, error: `Como mucho ${MAX_ACTIVITIES} actividades.` }
  const rows: { name: string; activity: Omit<Activity, "preds">; preds: string[] }[] = []
  for (const line of lines) {
    const tokens = line.split(/\s+/)
    if (tokens.length < 2) return { ok: false, error: `«${line}» no tiene duración: escribe el nombre, la duración y los precedentes (B 4 A).` }
    const [name, time, ...rest] = tokens
    if (name.includes(",")) return { ok: false, error: `El nombre «${name}» no puede llevar comas.` }
    if (rows.some((row) => row.name === name)) return { ok: false, error: `La actividad ${name} está repetida.` }
    let duration: number
    let variance = 0
    let estimates: [number, number, number] | null = null
    if (SINGLE.test(time)) duration = toNumber(time)
    else if (TRIPLE.test(time)) {
      const [a, m, b] = time.split("/").map(toNumber)
      if (!(a <= m && m <= b)) return { ok: false, error: `En ${name} los tiempos ${time} tienen que cumplir optimista ≤ probable ≤ pesimista.` }
      duration = (a + 4 * m + b) / 6
      variance = ((b - a) / 6) ** 2
      estimates = [a, m, b]
    } else return { ok: false, error: `La duración «${time}» de ${name} no es válida: escribe un número (3) o tres tiempos para PERT (2/4/9).` }
    const preds = rest.flatMap((token) => token.split(",")).filter((token) => token !== "" && token !== "-" && token !== "—")
    rows.push({ name, activity: { name, duration, variance, estimates }, preds })
  }
  const names = rows.map((row) => row.name)
  const activities: Activity[] = []
  for (const row of rows) {
    const preds: number[] = []
    for (const pred of row.preds) {
      const at = names.indexOf(pred)
      if (at < 0) return { ok: false, error: `${row.name} depende de ${pred}, que no está en la lista.` }
      if (pred === row.name) return { ok: false, error: `${row.name} no puede depender de sí misma.` }
      if (!preds.includes(at)) preds.push(at)
    }
    activities.push({ ...row.activity, preds })
  }
  if (topologicalOrder(activities).length < activities.length) {
    return { ok: false, error: "Las precedencias forman un ciclo: una actividad no puede depender, directa o indirectamente, de sí misma." }
  }
  return { ok: true, value: activities }
}

// Orden en que se pueden hacer (los precedentes antes), respetando el orden de escritura a igualdad.
export function topologicalOrder(activities: Pick<Activity, "preds">[]): number[] {
  const n = activities.length
  const missing = activities.map((activity) => activity.preds.length)
  const done = Array<boolean>(n).fill(false)
  const order: number[] = []
  while (order.length < n) {
    const next = missing.findIndex((count, i) => count === 0 && !done[i])
    if (next < 0) break
    done[next] = true
    order.push(next)
    activities.forEach((activity, i) => {
      if (activity.preds.includes(next)) missing[i]--
    })
  }
  return order
}

export type CpmRow = { es: number; ef: number; ls: number; lf: number; slack: number; critical: boolean }

export type CpmStep = {
  phase: "forward" | "backward" | "summary"
  // Actividad tratada en este paso (null en el resumen).
  activity: number | null
  // Cuántas actividades del orden tienen ya tiempos tempranos y tardíos en este paso.
  forwardDone: number
  backwardDone: number
  note: string
}

export type CpmResult = {
  order: number[]
  rows: CpmRow[]
  duration: number
  steps: CpmStep[]
  // Caminos críticos (cadenas de actividades críticas de principio a fin), hasta MAX_PATHS.
  criticalPaths: number[][]
  // Si hay varios, el de mayor varianza (el que manda en PERT).
  pathVariance: number
}

const EPS = 1e-9
export const MAX_PATHS = 20

export function criticalPath(activities: Activity[]): CpmResult {
  const n = activities.length
  const order = topologicalOrder(activities)
  const es = Array<number>(n).fill(0)
  const ef = Array<number>(n).fill(0)
  const name = (i: number) => activities[i].name
  const steps: CpmStep[] = []
  order.forEach((i, position) => {
    const activity = activities[i]
    es[i] = activity.preds.length ? Math.max(...activity.preds.map((p) => ef[p])) : 0
    ef[i] = es[i] + activity.duration
    steps.push({
      phase: "forward",
      activity: i,
      forwardDone: position + 1,
      backwardDone: 0,
      note: activity.preds.length
        ? `${name(i)}: empieza cuando acaban todos sus precedentes, ES = máx(${activity.preds.map((p) => `EF(${name(p)}) = ${dist(ef[p])}`).join(", ")}) = ${dist(es[i])}; termina en EF = ${dist(es[i])} + ${dist(activity.duration)} = ${dist(ef[i])}.`
        : `${name(i)}: no tiene precedentes, ES = 0 y EF = 0 + ${dist(activity.duration)} = ${dist(ef[i])}.`,
    })
  })
  const duration = n ? Math.max(...ef) : 0
  const lf = Array<number>(n).fill(duration)
  const ls = Array<number>(n).fill(duration)
  const successors = activities.map((_, i) => activities.flatMap((other, j) => (other.preds.includes(i) ? [j] : [])))
  ;[...order].reverse().forEach((i, position) => {
    lf[i] = successors[i].length ? Math.min(...successors[i].map((s) => ls[s])) : duration
    ls[i] = lf[i] - activities[i].duration
    steps.push({
      phase: "backward",
      activity: i,
      forwardDone: n,
      backwardDone: position + 1,
      note: successors[i].length
        ? `${name(i)}: tiene que acabar antes de que empiece el primero que la necesita, LF = mín(${successors[i].map((s) => `LS(${name(s)}) = ${dist(ls[s])}`).join(", ")}) = ${dist(lf[i])}; LS = ${dist(lf[i])} − ${dist(activities[i].duration)} = ${dist(ls[i])}.`
        : `${name(i)}: no la necesita ninguna, LF = duración del proyecto = ${dist(duration)} y LS = ${dist(duration)} − ${dist(activities[i].duration)} = ${dist(ls[i])}.`,
    })
  })
  const rows: CpmRow[] = activities.map((_, i) => {
    const slack = ls[i] - es[i]
    return { es: es[i], ef: ef[i], ls: ls[i], lf: lf[i], slack: Math.abs(slack) < EPS ? 0 : slack, critical: Math.abs(slack) < EPS }
  })
  const critical = rows.flatMap((row, i) => (row.critical ? [i] : []))
  // Los caminos críticos: cadenas de actividades críticas donde una empieza justo cuando acaba la anterior.
  const criticalPaths: number[][] = []
  const walk = (path: number[]) => {
    if (criticalPaths.length >= MAX_PATHS) return
    const last = path[path.length - 1]
    const following = successors[last].filter((s) => rows[s].critical && Math.abs(rows[s].es - rows[last].ef) < EPS)
    if (following.length === 0) {
      if (Math.abs(rows[last].ef - duration) < EPS) criticalPaths.push(path)
      return
    }
    for (const s of following) walk([...path, s])
  }
  for (const i of critical) if (Math.abs(rows[i].es) < EPS) walk([i])
  const variance = (path: number[]) => path.reduce((sum, i) => sum + activities[i].variance, 0)
  const pathVariance = criticalPaths.length ? Math.max(...criticalPaths.map(variance)) : 0
  steps.push({
    phase: "summary",
    activity: null,
    forwardDone: n,
    backwardDone: n,
    note: `Duración del proyecto: ${dist(duration)}. Holgura = LS − ES. Son críticas (holgura 0): ${critical.map(name).join(", ")}.`,
  })
  return { order, rows, duration, steps, criticalPaths, pathVariance }
}

// P(el proyecto termina en `deadline` o antes) con la aproximación normal de PERT.
export function completionProbability(result: CpmResult, deadline: number): number | null {
  if (result.pathVariance <= 0) return null
  return normalCdf(result.duration, Math.sqrt(result.pathVariance), deadline)
}
