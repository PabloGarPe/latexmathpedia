// Espacios topológicos finitos. Un subconjunto de X es una máscara de bits (el bit i es el punto i) y una
// topología se guarda por sus abiertos y por el menor abierto que contiene a cada punto, U_x (la intersección de
// todos los abiertos que lo contienen, que en un espacio finito es abierta). Con U_x casi todo se decide punto a
// punto: x ∈ Int(A) ⟺ U_x ⊆ A, y x ∈ cl(A) ⟺ U_x ∩ A ≠ ∅.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const MAX_POINTS = 7

export type Space = {
  points: string[]
  // Abiertos, de menor a mayor número de puntos.
  opens: number[]
  // Menor abierto que contiene a cada punto.
  minimal: number[]
}

export const full = (n: number) => (1 << n) - 1
export const has = (set: number, i: number) => ((set >> i) & 1) === 1
export const contains = (big: number, small: number) => (small & ~big) === 0
export const complement = (set: number, n: number) => full(n) & ~set
export const members = (set: number): number[] => {
  const list: number[] = []
  for (let i = 0; set >> i; i++) if (has(set, i)) list.push(i)
  return list
}
export const size = (set: number) => members(set).length
const maskOf = (indices: number[]) => indices.reduce((set, i) => set | (1 << i), 0)
const bySize = (a: number, b: number) => size(a) - size(b) || a - b
const unique = (sets: number[]) => [...new Set(sets)].sort(bySize)

// «{a, c}», y «∅» o «X» cuando son el vacío o el total.
export function setText(set: number, points: string[], total = "X"): string {
  if (set === 0) return "∅"
  if (total !== "" && set === full(points.length)) return total
  return `{${members(set).map((i) => points[i]).join(", ")}}`
}

export const familyText = (sets: number[], points: string[], total = "X") => sets.map((set) => setText(set, points, total)).join(", ")

// --- Lectura ---

const RESERVED = /[{}()∅;→↦>=|]/

export function parsePoints(text: string, max = MAX_POINTS): Parsed<string[]> {
  const points = text.replace(/[{}]/g, " ").split(/[\s,;]+/).filter(Boolean)
  if (points.length === 0) return { ok: false, error: "Escribe los puntos del conjunto, separados por espacios o comas." }
  if (points.length > max) return { ok: false, error: `Como mucho ${max} puntos.` }
  const wrong = points.find((point) => RESERVED.test(point) || point.length > 6)
  if (wrong !== undefined) return { ok: false, error: `«${wrong.slice(0, 12)}» no vale como punto: usa letras o números (hasta 6 caracteres).` }
  const repeated = points.find((point, i) => points.indexOf(point) !== i)
  if (repeated !== undefined) return { ok: false, error: `El punto «${repeated}» está repetido.` }
  return { ok: true, value: points }
}

const EMPTY_NAMES = new Set(["∅", "vacío", "vacio"])

function parseMembers(text: string, points: string[]): Parsed<number> {
  let set = 0
  for (const name of text.split(/[\s,;]+/).filter(Boolean)) {
    const i = points.indexOf(name)
    if (i < 0) return { ok: false, error: `«${name.slice(0, 12)}» no es un punto del conjunto.` }
    set |= 1 << i
  }
  return { ok: true, value: set }
}

// Un subconjunto: «{a, c}», «a c», «∅» o «X».
export function parseSubset(text: string, points: string[], total = "X"): Parsed<number> {
  const body = text.trim()
  if (body === "" || EMPTY_NAMES.has(body)) return { ok: true, value: 0 }
  if (body === total && !points.includes(total)) return { ok: true, value: full(points.length) }
  const inner = body.startsWith("{") && body.endsWith("}") ? body.slice(1, -1) : body
  if (/[{}]/.test(inner)) return { ok: false, error: "Escribe un solo subconjunto, como {a, c}." }
  return parseMembers(inner, points)
}

// Una familia: «∅, X, {a}, {c, d}», con o sin las llaves de fuera y con o sin «τ =» delante.
export function parseFamily(text: string, points: string[], total = "X"): Parsed<number[]> {
  let body = text.replace(/^[^{=]*=/, "").trim()
  const nested = /^\{\s*(?:[^{}]*\{|(?:∅|X|Y|vac[ií]o)\s*[,}])/.test(body) && body.endsWith("}")
  if (nested && !(body.startsWith(`{${total}`) && points.includes(total))) body = body.slice(1, -1)
  const sets: number[] = []
  let rest = body
  for (const match of body.matchAll(/\{([^{}]*)\}/g)) {
    const set = parseMembers(match[1].replace(/∅/g, ""), points)
    if (!set.ok) return set
    sets.push(set.value)
    rest = rest.replace(match[0], " ")
  }
  for (const word of rest.split(/[\s,;]+/).filter(Boolean)) {
    if (EMPTY_NAMES.has(word)) sets.push(0)
    else if (word === total) sets.push(full(points.length))
    else return { ok: false, error: `No entiendo «${word.slice(0, 16)}». Escribe cada conjunto entre llaves: {a}, {a, b}.` }
  }
  return { ok: true, value: unique(sets) }
}

// Una aplicación: «a→1, b→2» (también «a->1», «a 1» no), con imagen para todos los puntos.
export function parseMap(text: string, from: string[], to: string[]): Parsed<number[]> {
  const images: (number | undefined)[] = from.map(() => undefined)
  let rest = text
  for (const match of text.matchAll(/([^\s,;(){}→↦=>-]+)\s*(?:→|↦|-+>|=>|=)\s*([^\s,;(){}→↦=>-]+)/g)) {
    const i = from.indexOf(match[1])
    const j = to.indexOf(match[2])
    if (i < 0) return { ok: false, error: `«${match[1].slice(0, 12)}» no es un punto del conjunto de salida.` }
    if (j < 0) return { ok: false, error: `«${match[2].slice(0, 12)}» no es un punto del conjunto de llegada.` }
    if (images[i] !== undefined && images[i] !== j) return { ok: false, error: `«${match[1]}» tiene dos imágenes.` }
    images[i] = j
    rest = rest.replace(match[0], " ")
  }
  const leftover = rest.replace(/[\s,;]+/g, "")
  if (leftover !== "") return { ok: false, error: `No entiendo «${leftover.slice(0, 16)}». Escribe a→1, b→2.` }
  const missing = images.findIndex((image) => image === undefined)
  if (missing >= 0) return { ok: false, error: `Falta la imagen de «${from[missing]}».` }
  return { ok: true, value: images as number[] }
}

// Una partición: «{a, b, c}, {d, e}»; los puntos que no salen forman su propia clase.
export function parsePartition(text: string, points: string[]): Parsed<number[]> {
  const family = parseFamily(text, points)
  if (!family.ok) return family
  const blocks = family.value.filter((block) => block !== 0)
  let seen = 0
  for (const block of blocks) {
    if (seen & block) return { ok: false, error: `Las clases tienen que ser disjuntas: ${setText(seen & block, points, "")} está en dos.` }
    seen |= block
  }
  const alone = members(complement(seen, points.length)).map((i) => 1 << i)
  return { ok: true, value: [...blocks, ...alone].sort((a, b) => members(a)[0] - members(b)[0]) }
}

// --- Axiomas ---

export type PairFailure = { a: number; b: number; result: number }

export type TopologyCheck = {
  holds: boolean
  // ∅ o X, si falta alguno (T1).
  missing: number[]
  union: PairFailure | null
  intersection: PairFailure | null
}

// En un conjunto finito basta con mirar uniones e intersecciones de dos en dos.
export function checkTopology(family: number[], n: number): TopologyCheck {
  const sets = new Set(family)
  const missing = [0, full(n)].filter((set) => !sets.has(set))
  const find = (operate: (a: number, b: number) => number): PairFailure | null => {
    for (const a of family) for (const b of family) if (a < b && !sets.has(operate(a, b))) return { a, b, result: operate(a, b) }
    return null
  }
  const union = find((a, b) => a | b)
  const intersection = find((a, b) => a & b)
  return { holds: missing.length === 0 && !union && !intersection, missing, union, intersection }
}

export type BaseCheck = {
  holds: boolean
  // Puntos que no están en ningún miembro (falla B1).
  uncovered: number
  // x ∈ B₁ ∩ B₂ sin ningún B con x ∈ B ⊆ B₁ ∩ B₂ (falla B2).
  failure: { a: number; b: number; point: number } | null
}

export function checkBase(family: number[], n: number): BaseCheck {
  const uncovered = complement(family.reduce((union, set) => union | set, 0), n)
  let failure: BaseCheck["failure"] = null
  for (const a of family) {
    for (const b of family) {
      if (failure || a >= b) continue
      const point = members(a & b).find((x) => !family.some((set) => has(set, x) && contains(a & b, set)))
      if (point !== undefined) failure = { a, b, point }
    }
  }
  return { holds: uncovered === 0 && !failure, uncovered, failure }
}

// --- Construir un espacio ---

export function spaceFromMinimal(points: string[], minimal: number[]): Space {
  const opens: number[] = []
  for (let set = 0; set <= full(points.length); set++) if (members(set).every((x) => contains(set, minimal[x]))) opens.push(set)
  return { points, minimal, opens: opens.sort(bySize) }
}

// La topología menos fina que contiene a la familia (la que tiene a la familia por subbase, con el convenio de
// que la intersección de la subfamilia vacía es X).
export function generate(points: string[], family: number[]): Space {
  const n = points.length
  return spaceFromMinimal(points, points.map((_, x) => family.filter((set) => has(set, x)).reduce((meet, set) => meet & set, full(n))))
}

export const closedSets = (space: Space) => space.opens.map((set) => complement(set, space.points.length)).sort(bySize)

// La menor base: los U_x. Toda base los contiene, porque U_x solo se escribe como unión de básicos si él es uno.
export const minimalBase = (space: Space) => unique(space.minimal)

// τ₁ ⊆ τ₂.
export const isCoarser = (a: Space, b: Space) => a.opens.every((set) => b.opens.includes(set))

// Los abiertos por filas para dibujar el retículo: la fila de uno es la cadena más larga que hay de ∅ a él. Como el
// retículo es distributivo, un abierto y los que lo contienen sin otro en medio están siempre en filas seguidas.
export function latticeRows(space: Space): { rows: number[][]; covers: [number, number][] } {
  const { opens } = space
  const inside = (small: number, big: number) => small !== big && contains(big, small)
  const rank = new Map<number, number>()
  for (const set of opens) rank.set(set, Math.max(0, ...opens.filter((other) => inside(other, set)).map((other) => rank.get(other)! + 1)))
  const rows: number[][] = []
  for (const set of opens) (rows[rank.get(set)!] ??= []).push(set)
  const covers = opens.flatMap((small) => opens.filter((big) => inside(small, big) && !opens.some((middle) => inside(small, middle) && inside(middle, big))).map((big): [number, number] => [small, big]))
  return { rows, covers }
}

// --- Conjuntos destacados ---

export const interior = (space: Space, set: number) => maskOf(space.points.map((_, x) => x).filter((x) => contains(set, space.minimal[x])))
export const closure = (space: Space, set: number) => maskOf(space.points.map((_, x) => x).filter((x) => (space.minimal[x] & set) !== 0))
export const boundary = (space: Space, set: number) => closure(space, set) & ~interior(space, set)
export const derived = (space: Space, set: number) => maskOf(space.points.map((_, x) => x).filter((x) => (space.minimal[x] & ~(1 << x) & set) !== 0))
export const isolated = (space: Space, set: number) => set & ~derived(space, set)
export const exterior = (space: Space, set: number) => interior(space, complement(set, space.points.length))
export const isOpen = (space: Space, set: number) => interior(space, set) === set
export const isClosed = (space: Space, set: number) => closure(space, set) === set
export const hull = (space: Space, set: number) => members(set).reduce((union, x) => union | space.minimal[x], 0)

// Entornos de x: los conjuntos que contienen a U_x.
export function neighbourhoods(space: Space, x: number): number[] {
  const list: number[] = []
  for (let set = 0; set <= full(space.points.length); set++) if (contains(set, space.minimal[x])) list.push(set)
  return list.sort(bySize)
}

// --- Separación ---

export type SeparationId = "T0" | "T1" | "T2" | "regular" | "normal" | "T3" | "T4"

// Si falla, el contraejemplo: dos puntos (T0–T2), un punto y un cerrado (regular) o dos cerrados (normal).
export type Separation = { id: SeparationId; holds: boolean; points?: [number, number]; point?: number; closed?: number[] }

export function separation(space: Space): Separation[] {
  const { minimal, points } = space
  const n = points.length
  const closed = closedSets(space).filter((set) => set !== 0)
  const pair = (fails: (x: number, y: number) => boolean): [number, number] | undefined => {
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (x !== y && fails(x, y)) return [x, y]
    return undefined
  }
  const t0 = pair((x, y) => has(minimal[x], y) && has(minimal[y], x))
  // Ningún abierto contiene a x y deja fuera a y.
  const t1 = pair((x, y) => has(minimal[x], y))
  const t2 = pair((x, y) => (minimal[x] & minimal[y]) !== 0)
  let regular: { point: number; closed: number[] } | undefined
  for (const set of closed) for (let x = 0; x < n; x++) if (!regular && !has(set, x) && minimal[x] & hull(space, set)) regular = { point: x, closed: [set] }
  let normal: number[] | undefined
  for (const a of closed) for (const b of closed) if (!normal && a < b && (a & b) === 0 && hull(space, a) & hull(space, b)) normal = [a, b]
  return [
    { id: "T0", holds: !t0, points: t0 },
    { id: "T1", holds: !t1, points: t1 },
    { id: "T2", holds: !t2, points: t2 },
    { id: "regular", holds: !regular, ...regular },
    { id: "normal", holds: !normal, closed: normal },
    { id: "T3", holds: !t1 && !regular },
    { id: "T4", holds: !t1 && !normal },
  ]
}

// --- Conexión ---

// Componentes conexas del subespacio A (por omisión, de X). En un espacio finito son abiertas y cerradas.
export function components(space: Space, set = full(space.points.length)): number[] {
  const parts: number[] = []
  let left = set
  while (left) {
    let part = left & -left
    for (;;) {
      let next = part
      for (const x of members(set)) if (space.minimal[x] & set & part || (has(part, x) && space.minimal[x] & set & ~part)) next |= (1 << x) | (has(part, x) ? space.minimal[x] & set : 0)
      if (next === part) break
      part = next
    }
    parts.push(part)
    left &= ~part
  }
  return parts
}

// --- Aplicaciones ---

export const image = (map: number[], set: number) => maskOf(members(set).map((x) => map[x]))
export const preimage = (map: number[], set: number) => maskOf(map.map((_, x) => x).filter((x) => has(set, map[x])))

export type MapReport = {
  injective: boolean
  surjective: boolean
  // Puntos en los que f es continua.
  continuousAt: number
  continuous: boolean
  // Abierto V de Y cuya preimagen no es abierta.
  badOpen: number | null
  open: boolean
  // Abierto de X con imagen no abierta.
  badImage: number | null
  closed: boolean
  // Cerrado de X con imagen no cerrada.
  badClosedImage: number | null
  homeomorphism: boolean
  embedding: boolean
  identification: boolean
}

export function analyseMap(x: Space, y: Space, map: number[]): MapReport {
  const everything = full(x.points.length)
  const injective = new Set(map).size === map.length
  const surjective = image(map, everything) === full(y.points.length)
  // f es continua en x si f(U_x) ⊆ V_{f(x)}.
  const continuousAt = maskOf(map.map((_, i) => i).filter((i) => contains(y.minimal[map[i]], image(map, x.minimal[i]))))
  const badOpen = y.opens.find((set) => !isOpen(x, preimage(map, set))) ?? null
  const badImage = x.opens.find((set) => !isOpen(y, image(map, set))) ?? null
  const badClosedImage = closedSets(x).find((set) => !isClosed(y, image(map, set))) ?? null
  const continuous = badOpen === null
  return {
    injective,
    surjective,
    continuousAt,
    continuous,
    badOpen,
    open: badImage === null,
    badImage,
    closed: badClosedImage === null,
    badClosedImage,
    homeomorphism: injective && surjective && continuous && badImage === null,
    embedding: injective && x.minimal.every((set, i) => set === preimage(map, y.minimal[map[i]])),
    identification: surjective && sameOpens(y, finalTopology(x, y.points, map)),
  }
}

export const sameOpens = (a: Space, b: Space) => a.minimal.length === b.minimal.length && a.minimal.every((set, i) => set === b.minimal[i])

// Todos los homeomorfismos entre dos espacios finitos: cuántos hay y el primero.
export function homeomorphisms(x: Space, y: Space): { count: number; first: number[] | null } {
  const n = x.points.length
  if (n !== y.points.length || x.opens.length !== y.opens.length) return { count: 0, first: null }
  const map: number[] = []
  let count = 0
  let first: number[] | null = null
  const extend = (used: number) => {
    const i = map.length
    if (i === n) {
      count++
      first ??= [...map]
      return
    }
    for (let j = 0; j < n; j++) {
      if (has(used, j) || size(x.minimal[i]) !== size(y.minimal[j])) continue
      if (map.some((image, k) => has(x.minimal[i], k) !== has(y.minimal[j], image) || has(x.minimal[k], i) !== has(y.minimal[image], j))) continue
      map.push(j)
      extend(used | (1 << j))
      map.pop()
    }
  }
  extend(0)
  return { count, first }
}

// --- Construcciones ---

export function subspace(space: Space, set: number): Space {
  const kept = members(set)
  const compress = (mask: number) => maskOf(kept.map((_, i) => i).filter((i) => has(mask, kept[i])))
  return spaceFromMinimal(kept.map((i) => space.points[i]), kept.map((i) => compress(space.minimal[i])))
}

// Topología producto: el menor abierto de (x, y) es U_x × V_y. El punto (i, j) es el i·m + j.
export function product(x: Space, y: Space): Space {
  const m = y.points.length
  const points = x.points.flatMap((a) => y.points.map((b) => `(${a}, ${b})`))
  const minimal = x.minimal.flatMap((u) => y.minimal.map((v) => maskOf(members(u).flatMap((i) => members(v).map((j) => i * m + j)))))
  return spaceFromMinimal(points, minimal)
}

// Topología suma de dos espacios disjuntos.
export function sum(x: Space, y: Space): Space {
  return spaceFromMinimal([...x.points, ...y.points], [...x.minimal, ...y.minimal.map((set) => set << x.points.length)])
}

// Topología final asociada a g: V es abierto si g⁻¹(V) lo es. Con la proyección p: X → X/R es la cociente.
export function finalTopology(x: Space, points: string[], map: number[]): Space {
  const opens: number[] = []
  for (let set = 0; set <= full(points.length); set++) if (isOpen(x, preimage(map, set))) opens.push(set)
  return generate(points, opens)
}

// Topología inicial asociada a varias aplicaciones f_i: X → Y_i: la que tiene por subbase las f_i⁻¹(V).
export function initialTopology(points: string[], maps: { map: number[]; target: Space }[]): { space: Space; subbase: number[] } {
  const subbase = unique(maps.flatMap(({ map, target }) => target.opens.map((set) => preimage(map, set))))
  return { space: generate(points, subbase), subbase }
}

export const projection = (partition: number[], n: number) => Array.from({ length: n }, (_, x) => partition.findIndex((block) => has(block, x)))

// R[W] = p⁻¹(p(W)).
export const saturation = (partition: number[], set: number) => partition.filter((block) => block & set).reduce((union, block) => union | block, 0)

export function quotient(space: Space, partition: number[]): { space: Space; saturatedOpens: number[] } {
  const names = partition.map((block) => `[${space.points[members(block)[0]]}]`)
  return {
    space: finalTopology(space, names, projection(partition, space.points.length)),
    saturatedOpens: space.opens.filter((set) => saturation(partition, set) === set),
  }
}
