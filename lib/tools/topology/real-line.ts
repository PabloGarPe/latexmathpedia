import { equals, fraction, parseFraction, sub, sign, toNumber, add, div, type Fraction } from "../algebra/fraction.ts"

// Subconjuntos de ℝ que son unión finita de intervalos y puntos, con las topologías del curso. Un conjunto se
// guarda por sus puntos de corte p₁ < … < p_k y si están dentro las 2k + 1 celdas que forman:
// (−∞, p₁), {p₁}, (p₁, p₂), {p₂}, …, (p_k, ∞). Interior, clausura y derivado se deciden celda a celda mirando
// qué hay justo a la izquierda y a la derecha, así que son exactos.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type LineSet = { cuts: Fraction[]; cells: boolean[] }

const compare = (a: Fraction, b: Fraction) => sign(sub(a, b))

export const EMPTY: LineSet = { cuts: [], cells: [false] }
export const LINE: LineSet = { cuts: [], cells: [true] }

// Quita los cortes que no separan nada.
export function simplify(set: LineSet): LineSet {
  const cuts: Fraction[] = []
  const cells = [set.cells[0]]
  set.cuts.forEach((cut, i) => {
    const [left, point, right] = [cells[cells.length - 1], set.cells[2 * i + 1], set.cells[2 * i + 2]]
    if (left === point && point === right) return
    cuts.push(cut)
    cells.push(point, right)
  })
  return { cuts, cells }
}

// La misma información con más puntos de corte.
function refine(set: LineSet, cuts: Fraction[]): boolean[] {
  const cells: boolean[] = []
  let i = 0
  for (const cut of cuts) {
    cells.push(set.cells[2 * i])
    if (i < set.cuts.length && equals(set.cuts[i], cut)) {
      cells.push(set.cells[2 * i + 1])
      i++
    } else cells.push(set.cells[2 * i])
  }
  cells.push(set.cells[2 * i])
  return cells
}

export function combine(a: LineSet, b: LineSet, operate: (x: boolean, y: boolean) => boolean): LineSet {
  const cuts = [...a.cuts, ...b.cuts].sort(compare).filter((cut, i, all) => i === 0 || !equals(cut, all[i - 1]))
  const [x, y] = [refine(a, cuts), refine(b, cuts)]
  return simplify({ cuts, cells: x.map((cell, i) => operate(cell, y[i])) })
}

export const union = (a: LineSet, b: LineSet) => combine(a, b, (x, y) => x || y)
export const intersection = (a: LineSet, b: LineSet) => combine(a, b, (x, y) => x && y)
export const difference = (a: LineSet, b: LineSet) => combine(a, b, (x, y) => x && !y)
export const complement = (a: LineSet): LineSet => ({ cuts: a.cuts, cells: a.cells.map((cell) => !cell) })
export const isEmpty = (a: LineSet) => a.cells.every((cell) => !cell)
export const isLine = (a: LineSet) => a.cells.every(Boolean)
export const sameSet = (a: LineSet, b: LineSet) => isEmpty(combine(a, b, (x, y) => x !== y))

// Un intervalo; `null` en un extremo es ∓∞.
export function interval(low: Fraction | null, high: Fraction | null, closedLow = false, closedHigh = false): LineSet {
  if (low && high && equals(low, high)) return { cuts: [low], cells: [false, closedLow && closedHigh, false] }
  if (low && high) return { cuts: [low, high], cells: [false, closedLow, true, closedHigh, false] }
  if (low) return { cuts: [low], cells: [false, closedLow, true] }
  if (high) return { cuts: [high], cells: [true, closedHigh, false] }
  return LINE
}
export const point = (x: Fraction) => interval(x, x, true, true)

// Tramos maximales: puntos sueltos e intervalos.
export type Run = { low: Fraction | null; high: Fraction | null; closedLow: boolean; closedHigh: boolean }

export function runs(set: LineSet): Run[] {
  const list: Run[] = []
  let current: Run | null = null
  set.cells.forEach((inside, i) => {
    if (!inside) {
      current = null
      return
    }
    const isPoint = i % 2 === 1
    const low = isPoint ? set.cuts[(i - 1) / 2] : i === 0 ? null : set.cuts[i / 2 - 1]
    const high = isPoint ? low : i === set.cells.length - 1 ? null : set.cuts[i / 2]
    if (current) {
      current.high = high
      current.closedHigh = isPoint
    } else list.push((current = { low, high, closedLow: isPoint, closedHigh: isPoint }))
  })
  return list
}
export const isPointRun = (run: Run) => run.low !== null && run.high !== null && equals(run.low, run.high)

const fractionText = (x: Fraction) => (x.d === BigInt(1) ? String(x.n) : `${x.n}/${x.d}`).replace("-", "−")

export function lineText(set: LineSet): string {
  if (isEmpty(set)) return "∅"
  if (isLine(set)) return "ℝ"
  // Los puntos sueltos seguidos van juntos: {1, 2, 3}.
  const parts: string[] = []
  let points: string[] = []
  const flush = () => {
    if (points.length > 0) parts.push(`{${points.join(", ")}}`)
    points = []
  }
  for (const run of runs(set)) {
    if (isPointRun(run)) points.push(fractionText(run.low!))
    else {
      flush()
      parts.push(`${run.closedLow ? "[" : "("}${run.low ? fractionText(run.low) : "−∞"}, ${run.high ? fractionText(run.high) : "∞"}${run.closedHigh ? "]" : ")"}`)
    }
  }
  flush()
  return parts.join(" ∪ ")
}

// --- Lectura ---

const INFINITE = /^([+\-−]?)(?:∞|inf|infinito|oo)$/i
const MAX_CUTS = 24

function parseEnd(text: string): Parsed<Fraction | "-" | "+"> {
  const body = text.trim()
  const infinite = INFINITE.exec(body)
  if (infinite) return { ok: true, value: infinite[1] === "-" || infinite[1] === "−" ? "-" : "+" }
  const number = parseFraction(body)
  return number ? { ok: true, value: number } : { ok: false, error: `No entiendo el número «${body.slice(0, 16)}».` }
}

// «a, b» o «a; b»: con decimales de coma hace falta el punto y coma.
const splitItems = (text: string) => text.split(text.includes(";") ? ";" : ",")

function parseTerm(term: string): Parsed<LineSet> {
  const body = term.trim()
  if (/^(ℝ|R)$/i.test(body)) return { ok: true, value: LINE }
  if (/^(∅|\{\s*\}|vac[ií]o)$/i.test(body)) return { ok: true, value: EMPTY }
  if (/^\{.*\}$/.test(body)) {
    let set = EMPTY
    for (const item of splitItems(body.slice(1, -1))) {
      const number = parseEnd(item)
      if (!number.ok) return number
      if (typeof number.value === "string") return { ok: false, error: "∞ no es un punto de ℝ." }
      set = union(set, point(number.value))
    }
    return { ok: true, value: set }
  }
  if (/^[[(].*[\])]$/.test(body)) {
    const items = splitItems(body.slice(1, -1))
    if (items.length !== 2) return { ok: false, error: `«${body.slice(0, 24)}» no tiene dos extremos. Si usas coma decimal, sepáralos con «;».` }
    const [low, high] = items.map(parseEnd)
    if (!low.ok) return low
    if (!high.ok) return high
    if (low.value === "+" || high.value === "-") return { ok: false, error: `En «${body.slice(0, 24)}» los extremos están al revés.` }
    const closedLow = body[0] === "["
    const closedHigh = body.endsWith("]")
    if ((low.value === "-" && closedLow) || (high.value === "+" && closedHigh)) return { ok: false, error: "En ±∞ el intervalo es abierto: usa paréntesis." }
    const a = low.value === "-" ? null : (low.value as Fraction)
    const b = high.value === "+" ? null : (high.value as Fraction)
    if (a && b && compare(a, b) > 0) return { ok: false, error: `En «${body.slice(0, 24)}» el primer extremo es mayor que el segundo.` }
    return { ok: true, value: interval(a, b, closedLow, closedHigh) }
  }
  return { ok: false, error: `No entiendo «${body.slice(0, 24)}». Escribe intervalos y puntos: (0, 1] ∪ {3}.` }
}

// Uniones y diferencias de izquierda a derecha: «(0, 1] ∪ {3} ∪ [4, ∞)», «ℝ \ {0}». La «U» vale como ∪.
export function parseLineSet(text: string): Parsed<LineSet> {
  const tokens = text.match(/[[(][^\])}]*[\])]|\{[^}]*\}|∅|ℝ|[∪Uu\\∖]|[^\s∪\\∖]+/g) ?? []
  if (tokens.length === 0) return { ok: false, error: "Escribe un conjunto, como (0, 1] ∪ {3}." }
  let set = EMPTY
  let operator: "∪" | "\\" | null = "∪"
  for (const token of tokens) {
    if (/^[∪Uu\\∖]$/.test(token)) {
      if (operator) return { ok: false, error: `Sobra «${token}» o falta un conjunto a su lado.` }
      operator = /[∪Uu]/.test(token) ? "∪" : "\\"
      continue
    }
    if (!operator) return { ok: false, error: `Falta «∪» antes de «${token.slice(0, 16)}».` }
    const term = parseTerm(token)
    if (!term.ok) return term
    set = operator === "∪" ? union(set, term.value) : difference(set, term.value)
    if (set.cuts.length > MAX_CUTS) return { ok: false, error: `Como mucho ${MAX_CUTS} extremos y puntos.` }
    operator = null
  }
  return operator ? { ok: false, error: "Falta un conjunto al final." } : { ok: true, value: set }
}

// --- Topologías ---

export type LineTopology = "usual" | "sorgenfrey" | "superior" | "derechas" | "izquierdas" | "semirrectas" | "cofinita" | "discreta" | "indiscreta"

export const LINE_TOPOLOGIES: { id: LineTopology; label: string; name: string; base: string }[] = [
  { id: "usual", label: "Usual", name: "usual", base: "(a, b)" },
  { id: "sorgenfrey", label: "Sorgenfrey (límite inferior)", name: "de Sorgenfrey", base: "[a, b)" },
  { id: "superior", label: "Límite superior", name: "del límite superior", base: "(a, b]" },
  { id: "derechas", label: "A derechas", name: "a derechas", base: "[x, ∞)" },
  { id: "izquierdas", label: "A izquierdas", name: "a izquierdas", base: "(−∞, x]" },
  { id: "semirrectas", label: "Semirrectas abiertas", name: "de las semirrectas abiertas", base: "(r, ∞)" },
  { id: "cofinita", label: "Cofinita", name: "cofinita", base: "ℝ sin un conjunto finito" },
  { id: "discreta", label: "Discreta", name: "discreta", base: "{x}" },
  { id: "indiscreta", label: "Indiscreta", name: "indiscreta", base: "ℝ" },
]

// Lo que se ve de A desde un punto x de la celda: si x está, qué hay pegado a cada lado y qué queda más allá.
type Local = {
  here: boolean
  left: boolean
  right: boolean
  // (x, ∞) y (−∞, x): si A corta a la semirrecta y si la contiene entera.
  someRight: boolean
  allRight: boolean
  someLeft: boolean
  allLeft: boolean
  // Hay puntos de A distintos de x, y A es infinito.
  other: boolean
  infinite: boolean
}

function localAt(set: LineSet, i: number): Local {
  const { cells } = set
  const isPoint = i % 2 === 1
  // Desde un punto de una celda abierta, la propia celda sigue a los dos lados.
  const rightCells = cells.slice(isPoint ? i + 1 : i)
  const leftCells = cells.slice(0, isPoint ? i : i + 1)
  const someRight = rightCells.some(Boolean)
  const someLeft = leftCells.some(Boolean)
  return {
    here: cells[i],
    left: isPoint ? cells[i - 1] : cells[i],
    right: isPoint ? cells[i + 1] : cells[i],
    someRight,
    allRight: rightCells.every(Boolean),
    someLeft,
    allLeft: leftCells.every(Boolean),
    other: someLeft || someRight,
    infinite: isInfinite(set),
  }
}

export const isInfinite = (set: LineSet) => set.cells.some((cell, i) => cell && i % 2 === 0)

// x es punto de acumulación: todo abierto que contiene a x corta a A en otro punto.
const ACCUMULATES: Record<LineTopology, (at: Local) => boolean> = {
  usual: (at) => at.left || at.right,
  sorgenfrey: (at) => at.right,
  superior: (at) => at.left,
  derechas: (at) => at.someRight,
  izquierdas: (at) => at.someLeft,
  semirrectas: (at) => at.left || at.someRight,
  cofinita: (at) => at.infinite,
  discreta: () => false,
  indiscreta: (at) => at.other,
}

const pointwise = (set: LineSet, test: (at: Local) => boolean): LineSet => simplify({ cuts: set.cuts, cells: set.cells.map((_, i) => test(localAt(set, i))) })

export const derived = (set: LineSet, topology: LineTopology) => pointwise(set, ACCUMULATES[topology])
export const closure = (set: LineSet, topology: LineTopology) => pointwise(set, (at) => at.here || ACCUMULATES[topology](at))
export const interior = (set: LineSet, topology: LineTopology) => complement(closure(complement(set), topology))
export const boundary = (set: LineSet, topology: LineTopology) => difference(closure(set, topology), interior(set, topology))
export const isolated = (set: LineSet, topology: LineTopology) => difference(set, derived(set, topology))
export const exterior = (set: LineSet, topology: LineTopology) => complement(closure(set, topology))
export const isOpen = (set: LineSet, topology: LineTopology) => sameSet(interior(set, topology), set)
export const isClosed = (set: LineSet, topology: LineTopology) => sameSet(closure(set, topology), set)

// --- Compacidad y conexión ---

export type Verdict = { holds: boolean; reason: string }

const firstRun = (set: LineSet) => runs(set)[0]
const lastRun = (set: LineSet) => runs(set)[runs(set).length - 1]

export function compactness(set: LineSet, topology: LineTopology): Verdict {
  if (isEmpty(set)) return { holds: true, reason: "Es el vacío: de cualquier recubrimiento basta con no tomar ningún abierto." }
  const finite = !isInfinite(set)
  switch (topology) {
    case "usual": {
      const bounded = firstRun(set).low !== null && lastRun(set).high !== null
      const closed = isClosed(set, "usual")
      if (bounded && closed) return { holds: true, reason: "Es cerrado y acotado (Heine-Borel)." }
      return { holds: false, reason: `No es ${[!closed && "cerrado", !bounded && "acotado"].filter(Boolean).join(" ni ")}, y en ℝ usual un compacto es cerrado y acotado.` }
    }
    case "sorgenfrey":
    case "superior":
      return finite
        ? { holds: true, reason: "Es finito." }
        : {
            holds: false,
            reason:
              topology === "sorgenfrey"
                ? "Contiene un intervalo: con dₙ ↑ d dentro de él, los abiertos (−∞, d₁), [d₁, d₂), [d₂, d₃)…, [d, ∞) recubren A y ninguna cantidad finita basta. Aquí los compactos son numerables."
                : "Contiene un intervalo: con dₙ ↓ d dentro de él, los abiertos (d₁, ∞), (d₂, d₁], (d₃, d₂]…, (−∞, d] recubren A y ninguna cantidad finita basta. Aquí los compactos son numerables.",
          }
    case "derechas":
    case "semirrectas": {
      const run = firstRun(set)
      if (run.low && run.closedLow) return { holds: true, reason: `Tiene mínimo, ${fractionText(run.low)}: el abierto del recubrimiento que lo contiene ya contiene todo lo que hay a su derecha.` }
      return { holds: false, reason: `No tiene mínimo: los abiertos ${topology === "derechas" ? "[x, ∞)" : "(x, ∞)"} con x ∈ A lo recubren y ninguna cantidad finita basta.` }
    }
    case "izquierdas": {
      const run = lastRun(set)
      if (run.high && run.closedHigh) return { holds: true, reason: `Tiene máximo, ${fractionText(run.high)}: el abierto del recubrimiento que lo contiene ya contiene todo lo que hay a su izquierda.` }
      return { holds: false, reason: "No tiene máximo: los abiertos (−∞, x] con x ∈ A lo recubren y ninguna cantidad finita basta." }
    }
    case "cofinita":
      return { holds: true, reason: "Un solo abierto no vacío del recubrimiento deja fuera una cantidad finita de puntos, y con otro abierto para cada uno basta." }
    case "discreta":
      return finite ? { holds: true, reason: "Es finito." } : { holds: false, reason: "Es infinito, y el recubrimiento por puntos {x} no tiene subrecubrimiento finito." }
    case "indiscreta":
      return { holds: true, reason: "El único abierto no vacío es ℝ, que basta por sí solo." }
  }
}

export type Connection = { holds: boolean; reason: string; components: string; separation: [LineSet, LineSet] | null }

export function connection(set: LineSet, topology: LineTopology): Connection {
  const list = runs(set)
  const single = list.length === 1 && isPointRun(list[0])
  const whole = (reason: string): Connection => ({ holds: true, reason, components: "1", separation: null })
  if (single) return whole("Es un solo punto.")
  const points = `cada punto (${isInfinite(set) ? "infinitas" : list.length})`
  // Un punto de A que no es el primero, y otro que no es el último.
  const first = list[0]
  const inFirst = isPointRun(first) ? first.low! : insideRun(first)
  switch (topology) {
    case "usual": {
      if (list.length === 1) return whole("Es un intervalo, y los conexos de ℝ usual son los intervalos.")
      const gap = between(list[0].high!, list[1].low!)
      return { holds: false, reason: "No es un intervalo: entre dos de sus puntos falta otro.", components: String(list.length), separation: [interval(null, gap), interval(gap, null)] }
    }
    case "sorgenfrey": {
      const cut = isPointRun(first) ? pointOf(list[1]) : inFirst
      return { holds: false, reason: "Tiene más de un punto, y (−∞, b) y [b, ∞) son abiertos disjuntos: el espacio es totalmente disconexo.", components: points, separation: [interval(null, cut), interval(cut, null, true)] }
    }
    case "superior":
      return { holds: false, reason: "Tiene más de un punto, y (−∞, b] y (b, ∞) son abiertos disjuntos: el espacio es totalmente disconexo.", components: points, separation: [interval(null, inFirst, false, true), interval(inFirst, null)] }
    case "derechas":
    case "izquierdas":
    case "semirrectas":
      return whole("De dos abiertos, uno está siempre dentro del otro: no hay dos abiertos disjuntos y no vacíos en A.")
    case "cofinita":
      if (isInfinite(set)) return whole("Es infinito, y dos abiertos no vacíos de la cofinita siempre se cortan en él.")
      return { holds: false, reason: "Es finito con más de un punto, y la topología inducida es la discreta.", components: points, separation: [complement(difference(set, point(inFirst))), complement(point(inFirst))] }
    case "discreta":
      return { holds: false, reason: "Tiene más de un punto, y todo conjunto es abierto.", components: points, separation: [point(inFirst), complement(point(inFirst))] }
    case "indiscreta":
      return whole("El único abierto no vacío es ℝ.")
  }
}

const between = (a: Fraction, b: Fraction) => div(add(a, b), fraction(2))
const insideRun = (run: Run) => (run.low && run.high ? between(run.low, run.high) : run.low ? add(run.low, fraction(1)) : run.high ? sub(run.high, fraction(1)) : fraction(0))
const pointOf = (run: Run) => (isPointRun(run) ? run.low! : insideRun(run))

// --- Comparación ---

// Un abierto básico de cada tipo: como las topologías son invariantes por traslación, basta un representante.
const sample = (a: number, b: number, closedLow: boolean, closedHigh: boolean) => interval(fraction(a), fraction(b), closedLow, closedHigh)
const BASIC: Record<LineTopology, LineSet> = {
  usual: sample(0, 1, false, false),
  sorgenfrey: sample(0, 1, true, false),
  superior: sample(0, 1, false, true),
  derechas: interval(fraction(0), null, true),
  izquierdas: interval(null, fraction(0), false, true),
  semirrectas: interval(fraction(0), null),
  cofinita: complement(point(fraction(0))),
  discreta: point(fraction(0)),
  indiscreta: LINE,
}

// τ_a ⊆ τ_b: los básicos de a son abiertos de b.
export const isCoarser = (a: LineTopology, b: LineTopology) => isOpen(BASIC[a], b)
export function compareTopologies(a: LineTopology, b: LineTopology): "=" | "⊊" | "⊋" | "—" {
  const [less, more] = [isCoarser(a, b), isCoarser(b, a)]
  return less && more ? "=" : less ? "⊊" : more ? "⊋" : "—"
}

// Propiedades del espacio entero (T0, T1, T2, separable, 1.º y 2.º numerable, conexo, compacto, Lindelöf).
export type LineProperties = { t0: boolean; t1: boolean; t2: boolean; separable: boolean; first: boolean; second: boolean; connected: boolean; compact: boolean; lindelof: boolean }
const row = (bits: string): LineProperties => {
  const [t0, t1, t2, separable, first, second, connected, compact, lindelof] = [...bits].map((bit) => bit === "1")
  return { t0, t1, t2, separable, first, second, connected, compact, lindelof }
}
export const LINE_PROPERTIES: Record<LineTopology, LineProperties> = {
  usual: row("111111101"),
  sorgenfrey: row("111110001"),
  superior: row("111110001"),
  derechas: row("100110101"),
  izquierdas: row("100110101"),
  semirrectas: row("100111101"),
  cofinita: row("110100111"),
  discreta: row("111010000"),
  indiscreta: row("000111111"),
}

export const cutNumbers = (set: LineSet) => set.cuts.map(toNumber)
