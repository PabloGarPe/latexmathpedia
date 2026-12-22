// Control de concurrencia por bloqueos (Repositorios de la Información, Tema 2): ejecuta una planificación con bloqueos compartidos (S) y
// exclusivos (X) bajo 2PL estricto: las transacciones piden el bloqueo antes de leer o escribir y los sueltan todos al terminar (C o A).
// Si una operación no puede ejecutarse la transacción espera, y sus operaciones siguientes quedan detrás; al soltar bloqueos se reintentan.
import { MAX_OPS, type Op, type Parsed } from "./transactions.ts"

export type LockMode = "S" | "X"
export type Event = { step: number; text: string; txn: number; kind: "run" | "wait" | "resume" | "release" | "deadlock"; locks: string }
export type LockResult = { executed: Op[]; events: Event[]; deadlock: number[] | null; blocked: number[]; waits: number; serialEquivalent: Op[] }

const textOf = (op: Op) => (op.item == null ? `${op.kind}${op.txn}` : `${op.kind}${op.txn}(${op.item})`)

export function runLocking(ops: Op[]): Parsed<LockResult> {
  if (ops.length > MAX_OPS) return { ok: false, error: `Como mucho ${MAX_OPS} operaciones.` }
  const txns = [...new Set(ops.map((o) => o.txn))]
  const queue = new Map<number, Op[]>(txns.map((t) => [t, ops.filter((o) => o.txn === t)]))
  const held = new Map<string, Map<number, LockMode>>()
  const waitingFor = new Map<number, number[]>()
  const executed: Op[] = []
  const events: Event[] = []
  let step = 0
  let waits = 0
  const snapshot = () => [...held.entries()].filter(([, m]) => m.size).map(([item, m]) => `${item}:${[...m.entries()].map(([t, k]) => `${k}${t}`).join("+")}`).join("  ") || "—"
  const push = (txn: number, kind: Event["kind"], text: string) => events.push({ step: ++step, txn, kind, text, locks: snapshot() })

  // Bloqueantes de una operación: otras transacciones con un bloqueo incompatible sobre el dato.
  const blockers = (op: Op) => {
    if (op.item == null) return []
    const mode: LockMode = op.kind === "W" ? "X" : "S"
    return [...(held.get(op.item) ?? new Map()).entries()].filter(([t, k]) => t !== op.txn && (mode === "X" || k === "X")).map(([t]) => t)
  }
  const grant = (op: Op) => {
    const map = held.get(op.item!) ?? new Map<number, LockMode>()
    const mode: LockMode = op.kind === "W" ? "X" : "S"
    if (map.get(op.txn) !== "X") map.set(op.txn, mode)
    held.set(op.item!, map)
  }
  const release = (txn: number) => {
    for (const m of held.values()) m.delete(txn)
  }
  const finished = new Set<number>()
  const blockedBefore = new Set<number>()

  const tryRun = (txn: number): boolean => {
    const q = queue.get(txn)!
    if (!q.length) return false
    const op = q[0]
    if (op.kind === "C" || op.kind === "A") {
      q.shift()
      executed.push(op)
      release(txn)
      finished.add(txn)
      waitingFor.delete(txn)
      push(txn, "release", `${textOf(op)}: suelta todos sus bloqueos`)
      return true
    }
    const by = blockers(op)
    if (by.length) {
      if (!blockedBefore.has(txn)) {
        waits++
        push(txn, "wait", `${textOf(op)} espera a T${by.join(", T")}`)
      }
      blockedBefore.add(txn)
      waitingFor.set(txn, by)
      return false
    }
    q.shift()
    grant(op)
    executed.push(op)
    if (blockedBefore.delete(txn)) push(txn, "resume", `${textOf(op)} se reanuda`)
    else push(txn, "run", `${textOf(op)} pide ${op.kind === "W" ? "X" : "S"}(${op.item}) y se ejecuta`)
    waitingFor.delete(txn)
    return true
  }

  // Se respeta el orden de la planificación original: se recorre y cada operación se intenta cuando le toca; las bloqueadas se reintentan tras cada avance.
  const order = ops.map((o) => o.txn)
  const done = new Set<number>()
  let cursor = 0
  let guard = 0
  while (cursor < order.length && guard++ < 10000) {
    const txn = order[cursor]
    cursor++
    if (done.has(txn)) continue
    if (queue.get(txn)!.length && !tryRun(txn)) {
      // La operación queda detrás de la espera: las siguientes de esa transacción se aplazan.
    }
    // Reintentar las transacciones que esperaban.
    let progress = true
    while (progress) {
      progress = false
      for (const t of txns) {
        if (finished.has(t) || !blockedBefore.has(t)) continue
        const q = queue.get(t)!
        if (q.length && (q[0].kind === "C" || q[0].kind === "A" || !blockers(q[0]).length)) {
          tryRun(t)
          progress = true
        }
      }
    }
  }
  // Restos: operaciones aplazadas que se pueden ejecutar tras los avances.
  let progress = true
  while (progress) {
    progress = false
    for (const t of txns) {
      if (finished.has(t)) continue
      const q = queue.get(t)!
      if (q.length && tryRun(t)) progress = true
    }
  }
  const blocked = txns.filter((t) => (queue.get(t)?.length ?? 0) > 0 && !finished.has(t))
  const deadlock = blocked.length ? findWaitCycle(waitingFor) : null
  if (deadlock) push(deadlock[0], "deadlock", `Interbloqueo: ${deadlock.map((t) => `T${t}`).join(" → ")} → T${deadlock[0]}`)
  // Orden serie equivalente: el orden en que cada transacción termina (2PL estricto serializa por el punto de fin).
  const serialEquivalent = executed.filter((o) => o.kind === "C" || o.kind === "A")
  return { ok: true, value: { executed, events, deadlock, blocked, waits, serialEquivalent } }
}

export function findWaitCycle(waiting: Map<number, number[]>): number[] | null {
  const state = new Map<number, 1 | 2>()
  const path: number[] = []
  const visit = (n: number): number[] | null => {
    state.set(n, 1)
    path.push(n)
    for (const m of waiting.get(n) ?? []) {
      if (state.get(m) === 1) return path.slice(path.indexOf(m))
      if (!state.has(m)) {
        const c = visit(m)
        if (c) return c
      }
    }
    path.pop()
    state.set(n, 2)
    return null
  }
  for (const n of waiting.keys()) if (!state.has(n)) {
    const c = visit(n)
    if (c) return c
  }
  return null
}

// Niveles de aislamiento del estándar SQL y anomalías que permiten.
export type Isolation = { level: string; dirty: boolean; unrepeatable: boolean; phantom: boolean; how: string }
export const ISOLATION_LEVELS: Isolation[] = [
  { level: "READ UNCOMMITTED", dirty: true, unrepeatable: true, phantom: true, how: "Sin bloqueos de lectura; lee datos sin confirmar." },
  { level: "READ COMMITTED", dirty: false, unrepeatable: true, phantom: true, how: "Solo lee datos confirmados; suelta el bloqueo S tras leer." },
  { level: "REPEATABLE READ", dirty: false, unrepeatable: false, phantom: true, how: "Mantiene los bloqueos S de lo leído hasta el final." },
  { level: "SERIALIZABLE", dirty: false, unrepeatable: false, phantom: false, how: "Además bloquea rangos (o usa MVCC serializable): equivale a una ejecución serie." },
]
