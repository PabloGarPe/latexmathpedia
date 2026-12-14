// Tablas hash de enteros: encadenamiento (hashing abierto) y direccionamiento cerrado con exploración lineal,
// cuadrática o doble, con borrado perezoso, factor de carga y redispersión al superar el umbral.

export type HashStrategy = "chaining" | "linear" | "quadratic" | "double"

export type Slot = { kind: "empty" } | { kind: "deleted" } | { kind: "key"; key: number }

export type HashTable = {
  size: number
  strategy: HashStrategy
  // Encadenamiento: una lista por cubeta. Direccionamiento cerrado: una casilla por posición.
  buckets: number[][]
  slots: Slot[]
}

export type HashOp = { type: "insert" | "delete" | "search"; key: number }

export type HashStep = {
  label: string
  table: HashTable
  count: number
  loadFactor: number
  // Posiciones que se han mirado, en orden, y la posición donde acaba la operación.
  probes: number[]
  finalIndex: number | null
  events: string[]
  accesses: number
  rehashes: number
}

export const MAX_TABLE_SIZE = 97

export function isPrime(n: number): boolean {
  if (n < 2) return false
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false
  return true
}
export const nextPrime = (n: number): number => {
  let candidate = Math.max(2, n)
  while (!isPrime(candidate)) candidate++
  return candidate
}
const previousPrime = (n: number): number => {
  let candidate = n - 1
  while (candidate > 1 && !isPrime(candidate)) candidate--
  return Math.max(candidate, 1)
}

export const primaryHash = (key: number, size: number) => key % size
// Segunda función de la exploración doble: R − (k mod R), con R el mayor primo menor que el tamaño.
export const secondaryHash = (key: number, size: number) => {
  const r = previousPrime(size)
  return r - (key % r)
}

function emptyTable(size: number, strategy: HashStrategy): HashTable {
  return {
    size,
    strategy,
    buckets: strategy === "chaining" ? Array.from({ length: size }, () => []) : [],
    slots: strategy === "chaining" ? [] : Array.from({ length: size }, () => ({ kind: "empty" as const })),
  }
}

const cloneTable = (table: HashTable): HashTable => ({ ...table, buckets: table.buckets.map((bucket) => [...bucket]), slots: table.slots.map((slot) => ({ ...slot })) })

export function probeIndex(strategy: HashStrategy, key: number, attempt: number, size: number): number {
  const h = primaryHash(key, size)
  if (strategy === "linear") return (h + attempt) % size
  if (strategy === "quadratic") return (h + attempt * attempt) % size
  if (strategy === "double") return (h + attempt * secondaryHash(key, size)) % size
  return h
}

// Busca la clave: devuelve dónde está (o null) y el camino de exploración, parando en la primera casilla vacía.
function findKey(table: HashTable, key: number): { index: number | null; probes: number[]; firstFree: number | null } {
  if (table.strategy === "chaining") {
    const index = primaryHash(key, table.size)
    return { index: table.buckets[index].includes(key) ? index : null, probes: [index], firstFree: index }
  }
  const probes: number[] = []
  let firstFree: number | null = null
  for (let attempt = 0; attempt < table.size; attempt++) {
    const index = probeIndex(table.strategy, key, attempt, table.size)
    if (probes.includes(index)) continue
    probes.push(index)
    const slot = table.slots[index]
    if (slot.kind === "key" && slot.key === key) return { index, probes, firstFree }
    if (slot.kind === "empty") return { index: null, probes, firstFree: firstFree ?? index }
    if (slot.kind === "deleted" && firstFree === null) firstFree = index
  }
  return { index: null, probes, firstFree }
}

export const tableKeys = (table: HashTable): number[] => (table.strategy === "chaining" ? table.buckets.flat() : table.slots.flatMap((slot) => (slot.kind === "key" ? [slot.key] : [])))

const formatNumber = (value: number) => String(Math.round(value * 1000) / 1000).replace(".", ",")

// `initialSize` tamaño inicial, `threshold` factor de carga a partir del cual se redispersa (α > umbral).
export function runHash(strategy: HashStrategy, initialSize: number, threshold: number, ops: HashOp[]): HashStep[] {
  let table = emptyTable(initialSize, strategy)
  let count = 0
  let rehashes = 0
  const stepOf = (label: string, events: string[], probes: number[], finalIndex: number | null, accesses: number): HashStep => ({
    label,
    table: cloneTable(table),
    count,
    loadFactor: count / table.size,
    probes,
    finalIndex,
    events,
    accesses,
    rehashes,
  })
  const steps: HashStep[] = [stepOf("Tabla vacía", [`Tabla de ${initialSize} posiciones, función h(k) = k mod ${initialSize}.`], [], null, 0)]

  const place = (target: HashTable, key: number): { ok: boolean; index: number | null; probes: number[] } => {
    if (target.strategy === "chaining") {
      const index = primaryHash(key, target.size)
      target.buckets[index].push(key)
      return { ok: true, index, probes: [index] }
    }
    const { firstFree, probes } = findKey(target, key)
    if (firstFree === null) return { ok: false, index: null, probes }
    target.slots[firstFree] = { kind: "key", key }
    // El camino acaba en la casilla elegida (la primera borrada que se encontró o la vacía del final).
    return { ok: true, index: firstFree, probes: probes.slice(0, probes.indexOf(firstFree) + 1) }
  }

  const rehash = (events: string[]) => {
    const keys = tableKeys(table)
    const newSize = nextPrime(2 * table.size)
    events.push(`Redispersión: α = ${count}/${table.size} = ${formatNumber(count / table.size)} supera el umbral ${formatNumber(threshold)}. La tabla pasa de ${table.size} a ${newSize} posiciones (primo ≥ 2·m) y se reinsertan las ${keys.length} claves en el orden de la tabla antigua con h(k) = k mod ${newSize}.`)
    const next = emptyTable(newSize, strategy)
    for (const key of keys) place(next, key)
    table = next
    rehashes++
  }

  for (const op of ops) {
    const events: string[] = []
    const found = findKey(table, op.key)
    if (op.type === "search") {
      const text = strategy === "chaining" ? `h(${op.key}) = ${found.probes[0]}: se recorre la lista de la cubeta ${found.probes[0]}.` : `Se explora ${found.probes.join(" → ")}.`
      events.push(text, found.index !== null ? `${op.key} está en la posición ${found.index}.` : `${op.key} no está en la tabla.`)
      steps.push(stepOf(`Buscar ${op.key}`, events, found.probes, found.index, found.probes.length))
    } else if (op.type === "delete") {
      if (found.index === null) {
        events.push(`${op.key} no está en la tabla: no hay nada que borrar.`)
        steps.push(stepOf(`Borrar ${op.key}`, events, found.probes, null, found.probes.length))
      } else {
        if (strategy === "chaining") {
          table.buckets[found.index] = table.buckets[found.index].filter((key) => key !== op.key)
          events.push(`Se quita ${op.key} de la lista de la cubeta ${found.index}.`)
        } else {
          table.slots[found.index] = { kind: "deleted" }
          events.push(`Se explora ${found.probes.join(" → ")}. ${op.key} se marca como borrado (†) y no como vacío, para no cortar las búsquedas de otras claves que pasaron por aquí.`)
        }
        count--
        steps.push(stepOf(`Borrar ${op.key}`, events, found.probes, found.index, found.probes.length))
      }
    } else if (found.index !== null) {
      events.push(`${op.key} ya está en la posición ${found.index}: no se inserta.`)
      steps.push(stepOf(`Insertar ${op.key}`, events, found.probes, found.index, found.probes.length))
    } else {
      let accesses = 0
      let result = place(table, op.key)
      if (!result.ok) {
        // La exploración no encuentra hueco (cuadrática o doble con mala suerte): se redispersa y se reintenta.
        events.push(`h(${op.key}) = ${primaryHash(op.key, table.size)}: tras recorrer ${result.probes.join(" → ")} no se encuentra ninguna posición libre.`)
        accesses += result.probes.length
        rehash(events)
        result = place(table, op.key)
      }
      if (!result.ok) {
        events.push(`${op.key} no cabe ni tras redispersar: no se inserta.`)
        steps.push(stepOf(`Insertar ${op.key}`, events, result.probes, null, accesses + result.probes.length))
        continue
      }
      count++
      accesses += result.probes.length
      const h = primaryHash(op.key, table.size)
      if (strategy === "chaining") {
        events.push(`h(${op.key}) = ${op.key} mod ${table.size} = ${h}: se añade al final de la lista de la cubeta ${h}${table.buckets[h].length > 1 ? ` (colisión: ya había ${table.buckets[h].length - 1})` : ""}.`)
      } else if (result.probes.length === 1) {
        events.push(`h(${op.key}) = ${op.key} mod ${table.size} = ${h}: la posición ${h} está libre.`)
      } else {
        const hop = strategy === "linear" ? "exploración lineal: h + i" : strategy === "quadratic" ? "exploración cuadrática: h + i²" : `exploración doble: h + i·h₂(k), con h₂(${op.key}) = ${secondaryHash(op.key, table.size)}`
        events.push(`h(${op.key}) = ${h}: ${result.probes.slice(0, -1).join(", ")} ${result.probes.length > 2 ? "están ocupadas" : "está ocupada"} (colisión). Con ${hop} se llega a la ${result.probes.at(-1)} y se inserta ahí.`)
      }
      if (count / table.size > threshold) {
        rehash(events)
        steps.push(stepOf(`Insertar ${op.key}`, events, [], null, accesses))
        continue
      }
      steps.push(stepOf(`Insertar ${op.key}`, events, result.probes, result.index, accesses))
    }
  }
  return steps
}
