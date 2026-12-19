// Normalización: dependencias funcionales → cierre de atributos, claves candidatas, recubrimiento mínimo,
// forma normal (2FN, 3FN, BCNF) y descomposición (síntesis en 3FN y descomposición en BCNF).
// Los conjuntos de atributos son máscaras de bits sobre la lista `attrs` (hasta 12 atributos).

export type Fd = { lhs: number; rhs: number }
export type Schema = { attrs: string[]; fds: Fd[] }
// `field` dice en qué campo del formulario está el fallo.
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string; field?: "attrs" | "fds" }

export const MAX_ATTRS = 12
export const MAX_FDS = 40

const bit = (i: number) => 1 << i
export const popcount = (mask: number) => {
  let count = 0
  for (let m = mask; m; m &= m - 1) count++
  return count
}
const subsetOf = (a: number, b: number) => (a & ~b) === 0

export const setToText = (mask: number, attrs: string[]) => attrs.filter((_, i) => mask & bit(i)).join("")
const needsSpaces = (attrs: string[]) => attrs.some((a) => a.length > 1)
export const formatSet = (mask: number, attrs: string[]) => (needsSpaces(attrs) ? attrs.filter((_, i) => mask & bit(i)).join(", ") : setToText(mask, attrs))
export const formatFd = (fd: Fd, attrs: string[]) => `${formatSet(fd.lhs, attrs)} → ${formatSet(fd.rhs, attrs)}`

export function parseSchema(attrText: string, fdText: string): Parsed<Schema> {
  const tokens = attrText.split(/[\s,;]+/).filter(Boolean)
  // Sin separadores, «ABCDE» son cinco atributos de una letra.
  const attrs = tokens.length === 1 && /^[A-Za-z]+$/.test(tokens[0]) && tokens[0].length > 1 ? tokens[0].split("") : tokens
  if (attrs.length === 0) return { ok: false, field: "attrs", error: "Escribe los atributos de la relación." }
  if (attrs.length > MAX_ATTRS) return { ok: false, field: "attrs", error: `Como mucho ${MAX_ATTRS} atributos.` }
  for (const a of attrs) if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ_][\wÁÉÍÓÚÜÑáéíóúüñ]*$/.test(a)) return { ok: false, field: "attrs", error: `«${a.slice(0, 16)}» no es un nombre de atributo válido.` }
  if (new Set(attrs).size !== attrs.length) return { ok: false, field: "attrs", error: "Hay atributos repetidos." }
  const index = new Map(attrs.map((a, i) => [a, i]))
  const parseSide = (text: string, line: number): Parsed<number> => {
    const parts = text.split(/[\s,;]+/).filter(Boolean)
    const names = parts.length === 1 && !index.has(parts[0]) && parts[0].split("").every((c) => index.has(c)) ? parts[0].split("") : parts
    let mask = 0
    for (const name of names) {
      const at = index.get(name)
      if (at == null) return { ok: false, field: "fds", error: `Dependencia ${line}: «${name.slice(0, 16)}» no es un atributo de la relación.` }
      mask |= bit(at)
    }
    return mask === 0 ? { ok: false, field: "fds", error: `Dependencia ${line}: falta un lado.` } : { ok: true, value: mask }
  }
  const fds: Fd[] = []
  const lines = fdText.split(/\r?\n|;/)
  let line = 0
  for (const raw of lines) {
    const text = raw.replace(/#.*/, "").trim()
    if (!text) continue
    line++
    const sides = text.split(/->|→|=>/)
    if (sides.length !== 2) return { ok: false, field: "fds", error: `Dependencia ${line}: usa «A B -> C».` }
    const lhs = parseSide(sides[0], line)
    if (!lhs.ok) return lhs
    const rhs = parseSide(sides[1], line)
    if (!rhs.ok) return rhs
    fds.push({ lhs: lhs.value, rhs: rhs.value })
  }
  if (fds.length === 0) return { ok: false, field: "fds", error: "Escribe al menos una dependencia funcional." }
  if (fds.length > MAX_FDS) return { ok: false, field: "fds", error: `Como mucho ${MAX_FDS} dependencias.` }
  return { ok: true, value: { attrs, fds } }
}

export function closure(set: number, fds: Fd[]): number {
  let result = set
  let changed = true
  while (changed) {
    changed = false
    for (const fd of fds) {
      if (subsetOf(fd.lhs, result) && !subsetOf(fd.rhs, result)) {
        result |= fd.rhs
        changed = true
      }
    }
  }
  return result
}

export const all = (n: number) => (n >= 31 ? -1 : (1 << n) - 1)

// Claves candidatas: superclaves mínimas. Las que están en el lado izquierdo de alguna dependencia y en
// ninguno derecho forman parte de todas las claves; las que solo están en un lado derecho, de ninguna.
export function candidateKeys(n: number, fds: Fd[]): number[] {
  const full = all(n)
  const onRhs = fds.reduce((m, fd) => m | fd.rhs, 0)
  const onLhs = fds.reduce((m, fd) => m | fd.lhs, 0)
  const core = full & ~onRhs
  const never = onRhs & ~onLhs
  const optional = full & ~core & ~never
  const keys: number[] = []
  // Subconjuntos de `optional` por tamaño creciente; se descartan los que contienen una clave ya hallada.
  const subsets: number[] = []
  for (let s = optional; ; s = (s - 1) & optional) {
    subsets.push(s)
    if (s === 0) break
  }
  subsets.sort((a, b) => popcount(a) - popcount(b))
  for (const s of subsets) {
    const candidate = core | s
    if (keys.some((k) => subsetOf(k, candidate))) continue
    if (closure(candidate, fds) === full) keys.push(candidate)
  }
  return keys
}

export type CoverStep = { description: string; fds: Fd[] }

// Recubrimiento mínimo: lados derechos de un atributo, sin atributos raros a la izquierda y sin dependencias
// redundantes. Devuelve el resultado y las tres fases.
export function minimalCover(fds: Fd[], n: number): { cover: Fd[]; steps: CoverStep[] } {
  const steps: CoverStep[] = []
  let current: Fd[] = []
  for (const fd of fds) for (let i = 0; i < n; i++) if (fd.rhs & bit(i) && !(fd.lhs & bit(i))) current.push({ lhs: fd.lhs, rhs: bit(i) })
  current = dedupe(current)
  steps.push({ description: "Lado derecho de un solo atributo (y se quitan las triviales)", fds: current })

  current = current.map((fd) => {
    let lhs = fd.lhs
    for (let i = 0; i < n; i++) {
      if (!(lhs & bit(i)) || popcount(lhs) === 1) continue
      const reduced = lhs & ~bit(i)
      if (closure(reduced, current) & fd.rhs) lhs = reduced
    }
    return { lhs, rhs: fd.rhs }
  })
  current = dedupe(current)
  steps.push({ description: "Sin atributos redundantes en el lado izquierdo", fds: current })

  for (let i = 0; i < current.length; ) {
    const rest = current.filter((_, j) => j !== i)
    if (closure(current[i].lhs, rest) & current[i].rhs) current = rest
    else i++
  }
  steps.push({ description: "Sin dependencias redundantes", fds: current })
  return { cover: current, steps }
}

function dedupe(fds: Fd[]): Fd[] {
  const seen = new Set<string>()
  return fds.filter((fd) => {
    const key = `${fd.lhs}:${fd.rhs}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export type NormalForm = "1FN" | "2FN" | "3FN" | "BCNF"
export type Violation = { fd: Fd; reason: string }
export type Analysis = {
  keys: number[]
  prime: number
  closureOfKeys: number
  form: NormalForm
  // Dependencias que rompen cada forma normal.
  violates2nf: Violation[]
  violates3nf: Violation[]
  violatesBcnf: Violation[]
}

// La forma normal de la relación, partiendo de que está en 1FN (valores atómicos). Se mira con un
// recubrimiento mínimo: las dependencias triviales no cuentan.
export function analyze(n: number, fds: Fd[], attrs: string[]): Analysis {
  const keys = candidateKeys(n, fds)
  const prime = keys.reduce((m, k) => m | k, 0)
  const full = all(n)
  const { cover } = minimalCover(fds, n)
  const isSuperkey = (set: number) => closure(set, fds) === full

  const violatesBcnf: Violation[] = cover.filter((fd) => !isSuperkey(fd.lhs)).map((fd) => ({ fd, reason: `${formatSet(fd.lhs, attrs)} no es superclave` }))
  const violates3nf: Violation[] = cover
    .filter((fd) => !isSuperkey(fd.lhs) && !(fd.rhs & prime))
    .map((fd) => ({ fd, reason: `${formatSet(fd.lhs, attrs)} no es superclave y ${formatSet(fd.rhs, attrs)} no es primo` }))
  const violates2nf: Violation[] = []
  for (const key of keys) {
    if (popcount(key) < 2) continue
    for (let sub = (key - 1) & key; sub > 0; sub = (sub - 1) & key) {
      const determined = closure(sub, fds) & ~sub & ~prime
      for (let i = 0; i < n; i++)
        if (determined & bit(i) && !violates2nf.some((v) => v.fd.lhs === sub && v.fd.rhs === bit(i)))
          violates2nf.push({ fd: { lhs: sub, rhs: bit(i) }, reason: `${attrs[i]} (no primo) depende solo de una parte de la clave ${formatSet(key, attrs)}` })
    }
  }
  const form: NormalForm = violates2nf.length ? "1FN" : violates3nf.length ? "2FN" : violatesBcnf.length ? "3FN" : "BCNF"
  return { keys, prime, closureOfKeys: full, form, violates2nf, violates3nf, violatesBcnf }
}

export type Decomposition = { schemas: number[]; description: string[]; preservesDependencies: boolean; lostFds: Fd[] }

// ¿Se puede recuperar cada dependencia de F con las de las relaciones de la descomposición (sin juntarlas)?
export function preservesDependencies(schemas: number[], fds: Fd[]): { preserved: boolean; lost: Fd[] } {
  const lost: Fd[] = []
  for (const fd of fds) {
    let z = fd.lhs
    let changed = true
    while (changed) {
      changed = false
      for (const r of schemas) {
        const next = z | (closure(z & r, fds) & r)
        if (next !== z) {
          z = next
          changed = true
        }
      }
    }
    if (!subsetOf(fd.rhs, z)) lost.push(fd)
  }
  return { preserved: lost.length === 0, lost }
}

// Síntesis en 3FN (Bernstein): una relación por cada lado izquierdo del recubrimiento mínimo, más una con la
// clave si ninguna la contiene, sin relaciones contenidas en otras. Conserva datos y dependencias.
export function synthesize3nf(n: number, fds: Fd[], attrs: string[]): Decomposition {
  const { cover } = minimalCover(fds, n)
  const keys = candidateKeys(n, fds)
  const description: string[] = []
  const groups = new Map<number, number>()
  for (const fd of cover) groups.set(fd.lhs, (groups.get(fd.lhs) ?? fd.lhs) | fd.rhs)
  let schemas = [...groups.values()]
  description.push(`Una relación por cada lado izquierdo del recubrimiento mínimo: ${schemas.map((s) => `R(${formatSet(s, attrs)})`).join(", ") || "ninguna"}.`)
  if (!schemas.some((s) => keys.some((k) => subsetOf(k, s)))) {
    schemas.push(keys[0])
    description.push(`Ninguna contiene una clave candidata: se añade R(${formatSet(keys[0], attrs)}).`)
  }
  const covered = schemas.reduce((m, s) => m | s, 0)
  const missing = all(n) & ~covered
  if (missing) {
    schemas.push(missing)
    description.push(`Atributos sin dependencias: se añade R(${formatSet(missing, attrs)}).`)
  }
  const before = schemas.length
  schemas = schemas.filter((s, i) => !schemas.some((t, j) => i !== j && subsetOf(s, t) && (s !== t || j < i)))
  if (schemas.length < before) description.push("Se quitan las relaciones contenidas en otras.")
  const { preserved, lost } = preservesDependencies(schemas, fds)
  return { schemas, description, preservesDependencies: preserved, lostFds: lost }
}

// Dependencias de F+ proyectadas sobre un subconjunto (cierres de todos sus subconjuntos).
export function projectFds(fds: Fd[], subset: number): Fd[] {
  const projected: Fd[] = []
  for (let x = subset; x > 0; x = (x - 1) & subset) {
    const rhs = closure(x, fds) & subset & ~x
    if (rhs) projected.push({ lhs: x, rhs })
  }
  return projected
}

// Descomposición en BCNF: mientras una relación tenga X → Y con X no superclave, se parte en
// (X⁺ ∩ R) y (X ∪ (R − X⁺)). No pierde datos, pero puede perder dependencias.
export function decomposeBcnf(n: number, fds: Fd[], attrs: string[]): Decomposition {
  const description: string[] = []
  const done: number[] = []
  const queue = [all(n)]
  while (queue.length) {
    const r = queue.shift()!
    let split: { x: number; plus: number } | null = null
    for (let x = r; x > 0 && !split; x = (x - 1) & r) {
      const plus = closure(x, fds) & r
      if (plus !== x && plus !== r) split = { x, plus }
    }
    if (!split) {
      done.push(r)
      continue
    }
    const left = split.plus
    const right = split.x | (r & ~split.plus)
    description.push(`R(${formatSet(r, attrs)}) viola BCNF con ${formatSet(split.x, attrs)} → ${formatSet(split.plus & ~split.x, attrs)}: se parte en R(${formatSet(left, attrs)}) y R(${formatSet(right, attrs)}).`)
    queue.push(left, right)
  }
  if (description.length === 0) description.push("La relación ya está en BCNF: no hay nada que descomponer.")
  const schemas = done.filter((s, i) => !done.some((t, j) => i !== j && subsetOf(s, t) && (s !== t || j < i)))
  const { preserved, lost } = preservesDependencies(schemas, fds)
  return { schemas, description, preservesDependencies: preserved, lostFds: lost }
}
