// Serializabilidad de planificaciones de transacciones: grafo de precedencia, serializabilidad por conflictos,
// anomalías (lectura sucia, lectura no repetible, actualización perdida) y recuperabilidad.
// Notación: R1(A) W2(A) C1 A2 — lectura, escritura, commit y abort de las transacciones 1, 2…

export type OpKind = "R" | "W" | "C" | "A"
export type Op = { kind: OpKind; txn: number; item: string | null; index: number }
export type Conflict = { from: number; to: number; item: string; first: OpKind; second: OpKind; firstAt: number; secondAt: number }
export type Edge = { from: number; to: number; items: string[]; kinds: string[] }
export type Anomaly = { kind: "dirty-read" | "non-repeatable-read" | "lost-update"; txns: number[]; item: string; ops: number[]; text: string }
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const MAX_OPS = 80
export const MAX_TXNS = 8

export function parseSchedule(text: string): Parsed<Op[]> {
  const tokens = text.split(/[\s,;]+/).filter(Boolean)
  if (tokens.length === 0) return { ok: false, error: "Escribe la planificación, por ejemplo «R1(A) W2(A) W1(A)»." }
  if (tokens.length > MAX_OPS) return { ok: false, error: `Como mucho ${MAX_OPS} operaciones.` }
  const ops: Op[] = []
  for (const [index, token] of tokens.entries()) {
    const rw = /^([RW])(\d{1,2})\(([A-Za-z_][\w]{0,11})\)$/i.exec(token)
    const end = /^([CA])(\d{1,2})$/i.exec(token)
    if (rw) ops.push({ kind: rw[1].toUpperCase() as OpKind, txn: Number(rw[2]), item: rw[3], index })
    else if (end) ops.push({ kind: end[1].toUpperCase() as OpKind, txn: Number(end[2]), item: null, index })
    else return { ok: false, error: `No entiendo «${token.slice(0, 20)}»: usa R1(A), W2(B), C1 (commit) o A2 (abort).` }
  }
  const txns = new Set(ops.map((o) => o.txn))
  if (txns.size > MAX_TXNS) return { ok: false, error: `Como mucho ${MAX_TXNS} transacciones.` }
  for (const txn of txns) {
    const own = ops.filter((o) => o.txn === txn)
    const endAt = own.findIndex((o) => o.kind === "C" || o.kind === "A")
    if (endAt >= 0 && endAt < own.length - 1) return { ok: false, error: `T${txn} hace operaciones después de terminar.` }
  }
  return { ok: true, value: ops }
}

export const opText = (op: Op) => (op.item == null ? `${op.kind}${op.txn}` : `${op.kind}${op.txn}(${op.item})`)

export function conflicts(ops: Op[]): Conflict[] {
  const found: Conflict[] = []
  for (let i = 0; i < ops.length; i++)
    for (let j = i + 1; j < ops.length; j++) {
      const a = ops[i]
      const b = ops[j]
      if (a.item == null || b.item == null || a.item !== b.item || a.txn === b.txn) continue
      if (a.kind === "W" || b.kind === "W") found.push({ from: a.txn, to: b.txn, item: a.item, first: a.kind, second: b.kind, firstAt: i, secondAt: j })
    }
  return found
}

// Solo cuentan las operaciones de transacciones que no abortan (un abort deshace lo que hizo).
export function precedenceGraph(ops: Op[], includeAborted = false) {
  const aborted = new Set(ops.filter((o) => o.kind === "A").map((o) => o.txn))
  const live = includeAborted ? ops : ops.filter((o) => !aborted.has(o.txn))
  const txns = [...new Set(ops.map((o) => o.txn))].filter((t) => includeAborted || !aborted.has(t)).sort((a, b) => a - b)
  const edges = new Map<string, Edge>()
  for (const c of conflicts(live)) {
    const key = `${c.from}>${c.to}`
    const edge = edges.get(key) ?? { from: c.from, to: c.to, items: [], kinds: [] }
    if (!edge.items.includes(c.item)) edge.items.push(c.item)
    const kind = `${c.first}${c.second}`
    if (!edge.kinds.includes(kind)) edge.kinds.push(kind)
    edges.set(key, edge)
  }
  return { txns, edges: [...edges.values()] }
}

// Órdenes seriales compatibles con el grafo (ordenaciones topológicas), hasta `limit`; vacío si hay ciclo.
export function serialOrders(txns: number[], edges: Edge[], limit = 20): { orders: number[][]; total: number } {
  const orders: number[][] = []
  let total = 0
  const place = (order: number[], remaining: number[]) => {
    if (remaining.length === 0) {
      total++
      if (orders.length < limit) orders.push([...order])
      return
    }
    for (const t of remaining) {
      if (edges.some((e) => e.to === t && remaining.includes(e.from))) continue
      place([...order, t], remaining.filter((r) => r !== t))
    }
  }
  place([], txns)
  return { orders, total }
}

// Un ciclo del grafo (como lista de transacciones, cerrando en la primera), o null.
export function findCycle(txns: number[], edges: Edge[]): number[] | null {
  const state = new Map<number, 0 | 1 | 2>()
  const stack: number[] = []
  const visit = (t: number): number[] | null => {
    state.set(t, 1)
    stack.push(t)
    for (const e of edges.filter((x) => x.from === t)) {
      if (state.get(e.to) === 1) return [...stack.slice(stack.indexOf(e.to)), e.to]
      if (!state.get(e.to)) {
        const cycle = visit(e.to)
        if (cycle) return cycle
      }
    }
    stack.pop()
    state.set(t, 2)
    return null
  }
  for (const t of txns) if (!state.get(t)) {
    const cycle = visit(t)
    if (cycle) return cycle
  }
  return null
}

export function anomalies(ops: Op[]): Anomaly[] {
  const found: Anomaly[] = []
  const endAt = (txn: number) => ops.findIndex((o) => o.txn === txn && (o.kind === "C" || o.kind === "A"))
  for (let j = 0; j < ops.length; j++) {
    const b = ops[j]
    if (b.item == null) continue
    for (let i = 0; i < j; i++) {
      const a = ops[i]
      if (a.item !== b.item || a.txn === b.txn) continue
      // Lectura sucia: Tj lee lo que escribió Ti y Ti aún no había terminado.
      if (a.kind === "W" && b.kind === "R") {
        const end = endAt(a.txn)
        if (end < 0 || end > j) {
          const aborts = end >= 0 && ops[end].kind === "A"
          found.push({ kind: "dirty-read", txns: [a.txn, b.txn], item: a.item!, ops: [i, j], text: `T${b.txn} lee ${a.item} escrito por T${a.txn}, que aún no ha terminado${aborts ? " y luego aborta" : ""}` })
        }
      }
      // Actualización perdida: Ti lee, Tj escribe y Ti escribe después sobre lo que leyó.
      if (a.kind === "R" && b.kind === "W") {
        for (let k = j + 1; k < ops.length; k++) {
          const c = ops[k]
          if (c.kind === "W" && c.txn === a.txn && c.item === a.item) {
            found.push({ kind: "lost-update", txns: [a.txn, b.txn], item: a.item!, ops: [i, j, k], text: `T${a.txn} lee ${a.item}, T${b.txn} lo escribe y T${a.txn} lo vuelve a escribir sin ver el cambio: se pierde la escritura de T${b.txn}` })
            break
          }
        }
        // Lectura no repetible: Ti lee dos veces y entre medias lo cambia Tj.
        for (let k = j + 1; k < ops.length; k++) {
          const c = ops[k]
          if (c.kind === "R" && c.txn === a.txn && c.item === a.item) {
            found.push({ kind: "non-repeatable-read", txns: [a.txn, b.txn], item: a.item!, ops: [i, j, k], text: `T${a.txn} lee ${a.item} dos veces y T${b.txn} lo modifica entre las dos lecturas` })
            break
          }
        }
      }
    }
  }
  return found
}

export type Recovery = {
  // ¿Hay algún commit o abort? Sin ellos no se puede decidir.
  decidable: boolean
  recoverable: boolean
  avoidsCascadingAborts: boolean
  strict: boolean
  problems: string[]
}

// «Tj lee de Ti» si lee un dato cuyo último escritor sin abortar antes de la lectura es Ti.
export function recovery(ops: Op[]): Recovery {
  const problems: string[] = []
  const endAt = (txn: number) => ops.findIndex((o) => o.txn === txn && (o.kind === "C" || o.kind === "A"))
  const decidable = ops.some((o) => o.kind === "C" || o.kind === "A")
  let recoverable = true
  let aca = true
  let strict = true
  for (let j = 0; j < ops.length; j++) {
    const b = ops[j]
    if (b.item == null) continue
    // Último escritor anterior de este dato que no haya abortado antes de j.
    let writer: number | null = null
    for (let i = j - 1; i >= 0; i--) {
      const a = ops[i]
      if (a.kind === "W" && a.item === b.item) {
        const end = endAt(a.txn)
        if (end >= 0 && end < j && ops[end].kind === "A") continue
        writer = i
        break
      }
    }
    if (writer == null || ops[writer].txn === b.txn) continue
    const ti = ops[writer].txn
    const end = endAt(ti)
    const finishedBefore = end >= 0 && end < j
    if (!finishedBefore) {
      strict = false
      if (b.kind === "R") aca = false
      if (b.kind === "R") {
        const tjEnd = endAt(b.txn)
        const tiCommitted = end >= 0 && ops[end].kind === "C"
        if (tjEnd >= 0 && ops[tjEnd].kind === "C" && (!tiCommitted || end > tjEnd)) {
          recoverable = false
          problems.push(`T${b.txn} lee ${b.item} de T${ti} y hace commit antes de que T${ti} lo haga${end >= 0 && ops[end].kind === "A" ? " (T" + ti + " aborta)" : ""}`)
        }
      }
    }
  }
  if (!recoverable) {
    aca = false
    strict = false
  }
  return { decidable, recoverable, avoidsCascadingAborts: aca, strict, problems }
}
