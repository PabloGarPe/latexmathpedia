// Cálculos de las animaciones de Repositorios de la Información (#667): transacciones, objetos de JPA y datos repartidos.

// --- Dos transacciones sobre un dato, en una base de datos con versiones -------------------------------------------

export const LEVELS = ["READ UNCOMMITTED", "READ COMMITTED", "REPEATABLE READ", "SERIALIZABLE"] as const
export type Level = (typeof LEVELS)[number]
type Tx = 1 | 2
// `rows`: la operación mira o cambia qué filas hay, no el valor de una que ya se ha leído. `from`: lo que se escribe,
// a partir de lo que leyó la propia transacción.
type Op = { tx: Tx } & ({ op: "read" | "commit" | "rollback" } | { op: "write"; from: (read: number) => number; text: string })
export type Anomaly = {
  id: string
  text: string
  datum: string
  initial: number
  rows?: boolean
  ops: Op[]
  // Compara lo leído y lo que queda al final con lo que tendría que ser.
  broken: (run: { reads: Record<Tx, number[]>; committed: number }) => boolean
  bad: string
  good: string
}
const write = (tx: Tx, text: string, from: (read: number) => number): Op => ({ tx, op: "write", text, from })
export const ANOMALIES: Anomaly[] = [
  {
    id: "sucia",
    text: "Lectura sucia",
    datum: "Saldo",
    initial: 100,
    ops: [write(1, "Saldo = 500", () => 500), { tx: 2, op: "read" }, { tx: 2, op: "commit" }, { tx: 1, op: "rollback" }],
    broken: ({ reads }) => reads[2][0] === 500,
    bad: "T2 se ha creído un saldo de 500 que nunca existió: T1 se arrepintió.",
    good: "T2 ha leído 100, el último valor confirmado. Que T1 se arrepienta le da igual.",
  },
  {
    id: "no-repetible",
    text: "Lectura no repetible",
    datum: "Saldo",
    initial: 100,
    ops: [{ tx: 1, op: "read" }, write(2, "Saldo = 50", () => 50), { tx: 2, op: "commit" }, { tx: 1, op: "read" }, { tx: 1, op: "commit" }],
    broken: ({ reads }) => reads[1][0] !== reads[1][1],
    bad: "T1 pregunta dos veces lo mismo y recibe dos respuestas distintas.",
    good: "T1 lee dos veces y las dos coinciden, aunque el saldo ya haya cambiado para los demás.",
  },
  {
    id: "fantasma",
    text: "Lectura fantasma",
    datum: "Adultos",
    initial: 1,
    rows: true,
    ops: [{ tx: 1, op: "read" }, write(2, "INSERT Bob, 22", () => 2), { tx: 2, op: "commit" }, { tx: 1, op: "read" }, { tx: 1, op: "commit" }],
    broken: ({ reads }) => reads[1][0] !== reads[1][1],
    bad: "Las filas que T1 ya había leído no han cambiado, pero ha aparecido una nueva.",
    good: "Para T1 no ha entrado nadie: ve las mismas filas de principio a fin.",
  },
  {
    id: "perdida",
    text: "Actualización perdida",
    datum: "Saldo",
    initial: 100,
    ops: [{ tx: 1, op: "read" }, { tx: 2, op: "read" }, write(2, "Saldo = leído − 10", (read) => read - 10), { tx: 2, op: "commit" }, write(1, "Saldo = leído − 50", (read) => read - 50), { tx: 1, op: "commit" }],
    broken: ({ committed }) => committed === 50,
    bad: "Deberían quedar 40. T1 ha escrito encima, y los 10 de T2 han desaparecido.",
    good: "Al confirmar, se ve que el saldo cambió después de que T1 lo leyera. T1 se deshace y tendrá que repetirse, ahora partiendo de 90.",
  },
]

export type TimelineRow = { tx: Tx; text: string; value: number | null; committed: number; pending: number | null; aborted?: boolean }

export function runAnomaly({ ops, initial, rows, broken }: Anomaly, level: Level) {
  const strength = LEVELS.indexOf(level)
  let committed = initial
  let pending: { tx: Tx; value: number } | null = null
  const changedBy: Tx[] = []
  const reads: Record<Tx, number[]> = { 1: [], 2: [] }
  const timeline = ops.map((step): TimelineRow => {
    const { tx } = step
    if (step.op === "read") {
      // Repetir la lectura: una fila ya leída se conserva desde REPEATABLE READ; el conjunto de filas, solo en SERIALIZABLE.
      const kept = reads[tx].length > 0 && strength >= (rows ? 3 : 2)
      const value: number = kept ? reads[tx][0] : pending && (pending.tx === tx || strength === 0) ? pending.value : committed
      reads[tx].push(value)
      return { tx, text: "Lee", value, committed, pending: pending?.value ?? null }
    }
    if (step.op === "write") {
      pending = { tx, value: step.from(reads[tx][0]) }
      return { tx, text: step.text, value: pending.value, committed, pending: pending.value }
    }
    const conflict = step.op === "commit" && pending?.tx === tx && strength >= 2 && changedBy.some((other) => other !== tx)
    if (step.op === "commit" && pending?.tx === tx && !conflict) {
      committed = pending.value
      changedBy.push(tx)
    }
    if (pending?.tx === tx) pending = null
    return { tx, text: conflict ? "Conflicto: ROLLBACK" : step.op.toUpperCase(), value: null, committed, pending: pending?.value ?? null, aborted: conflict || step.op === "rollback" }
  })
  return { timeline, broken: broken({ reads, committed }), committed }
}

// --- La vida de un objeto en JPA ------------------------------------------------------------------------------------

export type EntityState = "transient" | "persistent" | "detached" | "removed"
export type Entity = { variable: string; name: string; state: EntityState }
export type Jpa = { entities: Entity[]; row: string | null; pending: string[]; log: string[]; count: number }
export type JpaAction = { type: "new" | "commit" | "close"; variable?: undefined } | { type: "set" | "persist" | "merge" | "remove"; variable: string }

const NAMES = ["Oro", "Plata", "Bronce", "Platino"]
export const EMPTY_JPA: Jpa = { entities: [], row: null, pending: [], log: [], count: 0 }

const managed = ({ entities }: Jpa) => entities.find((entity) => entity.state === "persistent" || entity.state === "removed")
// Lo que mandaría un flush ahora mismo: se compara lo vigilado con la fila.
export function pendingSql(jpa: Jpa): string | null {
  const entity = managed(jpa)
  if (!entity) return null
  if (entity.state === "removed") return jpa.row === null ? null : "DELETE FROM Category WHERE id = 1"
  if (jpa.row === null) return `INSERT INTO Category VALUES (1, '${entity.name}')`
  return jpa.row === entity.name ? null : `UPDATE Category SET name = '${entity.name}' WHERE id = 1`
}

export function allowed(jpa: Jpa, action: JpaAction): boolean {
  if (action.type === "new") return true
  if (action.type === "commit" || action.type === "close") return managed(jpa) !== undefined
  if (managed(jpa)?.state === "removed") return false
  const state = jpa.entities.find((entity) => entity.variable === action.variable)?.state
  if (action.type === "set") return state !== undefined && state !== "removed"
  if (action.type === "persist") return state === "transient" && !managed(jpa)
  if (action.type === "remove") return state === "persistent"
  return state === "detached" || (state === "transient" && !managed(jpa))
}

export function jpaStep(jpa: Jpa, action: JpaAction): Jpa {
  if (!allowed(jpa, action)) return jpa
  const map = (change: (entity: Entity) => Entity) => jpa.entities.map(change)
  switch (action.type) {
    case "new":
      return { ...EMPTY_JPA, entities: [{ variable: "c", name: NAMES[0], state: "transient" }] }
    case "set": {
      const count = jpa.count + 1
      return { ...jpa, count, entities: map((entity) => (entity.variable === action.variable ? { ...entity, name: NAMES[count % NAMES.length] } : entity)) }
    }
    case "persist":
      return { ...jpa, entities: map((entity) => (entity.variable === action.variable ? { ...entity, state: "persistent" } : entity)) }
    case "remove":
      return { ...jpa, entities: map((entity) => (entity.variable === action.variable ? { ...entity, state: "removed" } : entity)) }
    case "merge": {
      const source = jpa.entities.find((entity) => entity.variable === action.variable)!
      const current = managed(jpa)
      if (current) return { ...jpa, entities: map((entity) => (entity === current ? { ...entity, name: source.name, state: "persistent" } : entity)) }
      const copy: Entity = { variable: "m", name: source.name, state: "persistent" }
      const log = jpa.row === null ? jpa.log : [...jpa.log, "SELECT * FROM Category WHERE id = 1"]
      return { ...jpa, log, entities: [...jpa.entities.filter((entity) => entity.variable !== "m"), copy] }
    }
    case "commit": {
      const sql = pendingSql(jpa)
      const entity = managed(jpa)!
      return {
        ...jpa,
        log: sql ? [...jpa.log, sql] : jpa.log,
        row: entity.state === "removed" ? null : entity.name,
        entities: map((other) => (other.state === "removed" ? { ...other, state: "transient" } : other)),
      }
    }
    case "close":
      return { ...jpa, entities: map((entity) => (entity.state === "persistent" || entity.state === "removed" ? { ...entity, state: "detached" } : entity)) }
  }
}

// --- Una jerarquía de clases en tablas -------------------------------------------------------------------------------

export const STRATEGIES = ["SINGLE_TABLE", "TABLE_PER_CLASS", "JOINED"] as const
export type Strategy = (typeof STRATEGIES)[number]
export type Payment = { id: number; kind: "tarjeta" | "cuenta"; owner: string; first: string; second: string }
export const PAYMENTS: Payment[] = [
  { id: 1, kind: "tarjeta", owner: "Ana", first: "4921", second: "12/28" },
  { id: 2, kind: "cuenta", owner: "Luis", first: "ES76", second: "BBVAES" },
  { id: 3, kind: "tarjeta", owner: "Eva", first: "5310", second: "03/27" },
]
const COLUMNS = { tarjeta: ["number", "expiry"], cuenta: ["account", "swift"] }
// `field` identifica de dónde sale cada celda, para moverla de una tabla a otra; null es un hueco NULL.
export type Cell = { text: string; field: string } | null
export type Table = { name: string; columns: string[]; rows: { payment: Payment; cells: Cell[] }[] }

export function inheritanceTables(strategy: Strategy): Table[] {
  const cell = (payment: Payment, field: "id" | "owner" | "first" | "second", copy = ""): Cell => ({ text: String(payment[field]), field: `${payment.id}-${field}${copy}` })
  const own = (kind: Payment["kind"]) => PAYMENTS.filter((payment) => payment.kind === kind)
  if (strategy === "SINGLE_TABLE")
    return [
      {
        name: "BILLING_DETAILS",
        columns: ["id", "type", "owner", ...COLUMNS.tarjeta, ...COLUMNS.cuenta],
        rows: PAYMENTS.map((payment) => {
          const own = [cell(payment, "first"), cell(payment, "second")]
          return { payment, cells: [cell(payment, "id"), { text: payment.kind === "tarjeta" ? "CC" : "BA", field: `${payment.id}-type` }, cell(payment, "owner"), ...(payment.kind === "tarjeta" ? [...own, null, null] : [null, null, ...own])] }
        }),
      },
    ]
  const child = (kind: Payment["kind"], common: boolean): Table => ({
    name: kind === "tarjeta" ? "CREDIT_CARD" : "BANK_ACCOUNT",
    columns: ["id", ...(common ? ["owner"] : []), ...COLUMNS[kind]],
    rows: own(kind).map((payment) => ({ payment, cells: [cell(payment, "id", common ? "" : "-fk"), ...(common ? [cell(payment, "owner")] : []), cell(payment, "first"), cell(payment, "second")] })),
  })
  if (strategy === "TABLE_PER_CLASS") return [child("tarjeta", true), child("cuenta", true)]
  return [{ name: "BILLING_DETAILS", columns: ["id", "owner"], rows: PAYMENTS.map((payment) => ({ payment, cells: [cell(payment, "id"), cell(payment, "owner")] })) }, child("tarjeta", false), child("cuenta", false)]
}

// --- Consultas al recorrer un grafo ----------------------------------------------------------------------------------

export const queriesNeeded = (clients: number, visited: number, fetched: boolean) => (fetched ? 1 : 1 + Math.min(visited, clients))

// --- Datos repartidos ------------------------------------------------------------------------------------------------

export const SERVERS = 4
// Reparto por hash: el fragmento de una clave y las copias en los servidores siguientes.
export const shardOf = (key: string) => [...key].reduce((hash, letter) => (hash * 31 + letter.codePointAt(0)!) % 1009, 7) % SERVERS
export const holders = (key: string, copies: number) => Array.from({ length: copies }, (_, i) => (shardOf(key) + i) % SERVERS)
export const available = (key: string, copies: number, down: number[]) => holders(key, copies).some((server) => !down.includes(server))

// Maestro con dos esclavos: qué valor tiene cada nodo en el instante t si las copias tardan `delay` (el segundo esclavo, el doble).
export const WRITES = [{ at: 0, value: 100 }, { at: 1.5, value: 80 }, { at: 6, value: 30 }]
export const lagOf = (node: number, delay: number) => node * delay
export const valueAt = (node: number, t: number, delay: number) => WRITES.filter(({ at }) => at === 0 || at + lagOf(node, delay) <= t).at(-1)!.value
// Copias de camino: por dónde va cada una, de 0 a 1.
export const travelling = (t: number, delay: number) =>
  [1, 2].flatMap((node) => WRITES.slice(1).flatMap(({ at, value }) => { const progress = lagOf(node, delay) === 0 ? 1 : (t - at) / lagOf(node, delay); return progress > 0 && progress < 1 ? [{ node, value, progress }] : [] }))

// La última habitación de un hotel, en dos nodos con la red cortada o no.
export const POLICIES = ["consistencia", "maestro", "disponibilidad"] as const
export type Policy = (typeof POLICIES)[number]
export type Hotel = { cut: boolean; rooms: [string | null, string | null]; message: string; tone: "ok" | "bad" | "neutral" }
export const EMPTY_HOTEL: Hotel = { cut: false, rooms: [null, null], message: "Queda una habitación, y los dos nodos lo saben.", tone: "neutral" }

export function book({ cut, rooms }: Hotel, node: 0 | 1, guest: string, policy: Policy): Hotel {
  const name = `N${node + 1}`
  if (rooms[node]) return { cut, rooms, message: `${name} rechaza a ${guest}: la habitación ya es de ${rooms[node]}.`, tone: "ok" }
  if (!cut) return { cut, rooms: [guest, guest], message: `${name} apunta a ${guest} y se lo cuenta al otro nodo. Los dos dicen lo mismo.`, tone: "ok" }
  if (policy === "consistencia") return { cut, rooms, message: `${name} no puede avisar al otro, así que no reserva. ${guest} se queda sin respuesta, pero nadie se equivoca.`, tone: "bad" }
  if (policy === "maestro" && node === 1) return { cut, rooms, message: `N2 no manda sobre este hotel y no llega al maestro: ${guest} no puede reservar.`, tone: "bad" }
  const next: Hotel["rooms"] = node === 0 ? [guest, rooms[1]] : [rooms[0], guest]
  return next[0] && next[1] && next[0] !== next[1]
    ? { cut, rooms: next, message: `${name} también reserva. Ahora la misma habitación es de ${next[0]} y de ${next[1]}, y nadie lo sabe todavía.`, tone: "bad" }
    : { cut, rooms: next, message: `${name} apunta a ${guest}. El otro nodo aún la cree libre.`, tone: policy === "maestro" ? "ok" : "neutral" }
}

export function toggleNetwork({ cut, rooms }: Hotel): Hotel {
  if (!cut) return { cut: true, rooms, message: "Red cortada. Cada nodo sigue vivo, pero no sabe nada del otro.", tone: "neutral" }
  if (rooms[0] && rooms[1] && rooms[0] !== rooms[1]) return { cut: false, rooms, message: `Vuelve la red y aparece el conflicto: ${rooms[0]} y ${rooms[1]} tienen la misma habitación. Alguien tendrá que decidir.`, tone: "bad" }
  const guest = rooms[0] ?? rooms[1]
  return { cut: false, rooms: [guest, guest], message: guest ? `Vuelve la red y el otro nodo se entera: la habitación es de ${guest}.` : "Vuelve la red. No hay nada que poner de acuerdo.", tone: "ok" }
}
