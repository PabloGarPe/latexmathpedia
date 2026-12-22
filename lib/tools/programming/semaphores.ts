// Sincronización de hilos (Tecnología y Paradigmas de la Programación, tema 4): hilos que ejecutan secuencias de P/V sobre semáforos
// (un cerrojo o mutex es un semáforo con valor inicial 1). Se exploran **todos** los intercalados posibles como un grafo de estados y se
// buscan interbloqueos, con la traza más corta que lleva a uno y el grafo de espera (espera circular) en cada uno.
export const MAX_THREADS = 4
export const MAX_OPS = 10
export const MAX_SEMAPHORES = 6
export const MAX_STATES = 60000

export type Op = { kind: "P" | "V" | "work"; sem: string; text: string }
export type ThreadProgram = { name: string; ops: Op[] }
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

const P_NAMES = ["p", "wait", "lock", "acquire", "down"]
const V_NAMES = ["v", "signal", "unlock", "release", "up"]

export function parseThreads(text: string): Parsed<ThreadProgram[]> {
  const threads: ThreadProgram[] = []
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\/\/.*$|;\s*$/g, "").trim()
    if (!line) continue
    const m = /^([A-Za-z_][\w]*)\s*:\s*(.*)$/.exec(line)
    if (!m) return { ok: false, error: `«${line}» no empieza por «Hilo:».` }
    const ops: Op[] = []
    for (const token of m[2].split(/[\s;]+/).filter(Boolean)) {
      const call = /^([A-Za-z]+)\(\s*([A-Za-z_]\w*)\s*\)$/.exec(token)
      if (call && P_NAMES.includes(call[1].toLowerCase())) ops.push({ kind: "P", sem: call[2], text: `P(${call[2]})` })
      else if (call && V_NAMES.includes(call[1].toLowerCase())) ops.push({ kind: "V", sem: call[2], text: `V(${call[2]})` })
      else ops.push({ kind: "work", sem: "", text: token })
    }
    threads.push({ name: m[1], ops })
  }
  if (threads.length < 1 || threads.length > MAX_THREADS) return { ok: false, error: `Escribe entre 1 y ${MAX_THREADS} hilos.` }
  if (threads.some((t) => t.ops.length > MAX_OPS)) return { ok: false, error: `Cada hilo admite hasta ${MAX_OPS} operaciones.` }
  const names = new Set(threads.map((t) => t.name))
  if (names.size !== threads.length) return { ok: false, error: "Los nombres de hilo deben ser distintos." }
  return { ok: true, value: threads }
}

export function parseInitial(text: string, names: string[]): Parsed<Map<string, number>> {
  const out = new Map<string, number>(names.map((n) => [n, 1]))
  for (const part of text.split(/[,;\s]+/).filter(Boolean)) {
    const m = /^([A-Za-z_]\w*)=(\d+)$/.exec(part)
    if (!m) return { ok: false, error: `«${part}» no es «semáforo=valor».` }
    if (Number(m[2]) > 9) return { ok: false, error: "El valor inicial máximo es 9." }
    out.set(m[1], Number(m[2]))
  }
  return { ok: true, value: out }
}

export const semaphoreNames = (threads: ThreadProgram[]): string[] => [...new Set(threads.flatMap((t) => t.ops.filter((o) => o.kind !== "work").map((o) => o.sem)))]

export type Move = { thread: number; op: string }
export type Blocked = { thread: string; waitingFor: string; holders: string[] }
export type Deadlock = { pcs: number[]; sems: Record<string, number>; blocked: Blocked[]; cycle: string[] | null; trace: Move[] }

export type Exploration = {
  states: number
  deadlocks: Deadlock[]
  canFinish: boolean
  finishedStates: number
  truncated: boolean
  // Máximo de hilos que pueden estar a la vez dentro de «P(s) … V(s)» para cada semáforo.
  maxInside: Record<string, number>
}

const holders = (threads: ThreadProgram[], pcs: number[], sem: string): number[] =>
  threads.flatMap((t, i) => {
    let held = 0
    for (let k = 0; k < pcs[i]; k++) if (t.ops[k].sem === sem) held += t.ops[k].kind === "P" ? 1 : t.ops[k].kind === "V" ? -1 : 0
    return held > 0 ? [i] : []
  })

export function explore(threads: ThreadProgram[], initial: Map<string, number>): Exploration {
  const names = semaphoreNames(threads)
  const key = (pcs: number[], sems: number[]) => `${pcs.join(",")}|${sems.join(",")}`
  const start = { pcs: threads.map(() => 0), sems: names.map((n) => initial.get(n) ?? 1) }
  type Node = { pcs: number[]; sems: number[]; parent: string | null; move: Move | null }
  const seen = new Map<string, Node>([[key(start.pcs, start.sems), { ...start, parent: null, move: null }]])
  const queue = [key(start.pcs, start.sems)]
  const deadlocks: Deadlock[] = []
  let finishedStates = 0
  let truncated = false
  const maxInside: Record<string, number> = Object.fromEntries(names.map((n) => [n, 0]))
  const traceOf = (k: string): Move[] => {
    const out: Move[] = []
    for (let cur: string | null = k; cur; ) {
      const node: Node = seen.get(cur)!
      if (node.move) out.push(node.move)
      cur = node.parent
    }
    return out.reverse()
  }
  while (queue.length) {
    const k = queue.shift()!
    const { pcs, sems } = seen.get(k)!
    names.forEach((n) => (maxInside[n] = Math.max(maxInside[n], holders(threads, pcs, n).length)))
    const done = pcs.every((pc, i) => pc === threads[i].ops.length)
    if (done) {
      finishedStates++
      continue
    }
    let moved = false
    for (let i = 0; i < threads.length; i++) {
      const op = threads[i].ops[pcs[i]]
      if (!op) continue
      const idx = names.indexOf(op.sem)
      if (op.kind === "P" && sems[idx] <= 0) continue
      const nextPcs = [...pcs]
      nextPcs[i]++
      const nextSems = [...sems]
      if (op.kind === "P") nextSems[idx]--
      if (op.kind === "V") nextSems[idx]++
      moved = true
      const nk = key(nextPcs, nextSems)
      if (seen.has(nk)) continue
      if (seen.size >= MAX_STATES) {
        truncated = true
        continue
      }
      seen.set(nk, { pcs: nextPcs, sems: nextSems, parent: k, move: { thread: i, op: op.text } })
      queue.push(nk)
    }
    if (!moved) {
      const blocked: Blocked[] = threads.flatMap((t, i) => {
        const op = t.ops[pcs[i]]
        return op ? [{ thread: t.name, waitingFor: op.sem, holders: holders(threads, pcs, op.sem).filter((h) => h !== i).map((h) => threads[h].name) }] : []
      })
      deadlocks.push({ pcs, sems: Object.fromEntries(names.map((n, j) => [n, sems[j]])), blocked, cycle: waitCycle(blocked), trace: traceOf(k) })
    }
  }
  return { states: seen.size, deadlocks, canFinish: finishedStates > 0, finishedStates, truncated, maxInside }
}

// Ciclo en el grafo de espera «hilo → hilo que tiene el semáforo que espera».
function waitCycle(blocked: Blocked[]): string[] | null {
  const next = new Map(blocked.map((b) => [b.thread, b.holders]))
  for (const b of blocked) {
    const path: string[] = []
    const visit = (t: string): string[] | null => {
      const at = path.indexOf(t)
      if (at >= 0) return path.slice(at)
      if (!next.has(t)) return null
      path.push(t)
      for (const h of next.get(t)!) {
        const found = visit(h)
        if (found) return found
      }
      path.pop()
      return null
    }
    const found = visit(b.thread)
    if (found) return found
  }
  return null
}
