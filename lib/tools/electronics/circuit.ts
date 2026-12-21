// Circuitos resistivos lineales (resistencias y fuentes independientes) resueltos por nudos con el
// análisis nodal modificado (MNA) y fracciones exactas: tensiones, corrientes y potencias, equivalentes
// de Thévenin y de Norton entre dos nudos y superposición fuente a fuente.
//
// Convenciones (las de SPICE):
//   R1 a b 1k   resistencia; la corriente positiva va de a a b.
//   V1 a b 10   a es el borne «+»: V(a) − V(b) = 10.
//   I1 a b 2m   la fuente empuja 2 mA de a a b *por dentro de la fuente*; es decir, saca corriente del
//               nudo a y la entrega al nudo b. Una fuente que inyecta corriente en el nudo x es «I1 0 x 2m».
// El nudo de referencia (0 V) es `0` (o `GND`, `masa`, `tierra`).

import { add, div, mul, neg, ONE, sub, ZERO, type Fraction } from "../algebra/fraction.ts"
import { solveSystem, type Matrix } from "../algebra/matrix.ts"
import { parseSIFraction } from "./si.ts"

export type Kind = "R" | "V" | "I"
export type Component = { name: string; kind: Kind; a: string; b: string; value: Fraction }

export const MAX_COMPONENTS = 40
export const GROUND = "0"

const GROUND_NAMES = new Set(["0", "gnd", "masa", "tierra", "ground"])
export const nodeName = (raw: string) => (GROUND_NAMES.has(raw.toLowerCase()) ? GROUND : raw)

export type ParsedCircuit = { ok: true; components: Component[]; nodes: string[] } | { ok: false; error: string }

export function parseCircuit(text: string): ParsedCircuit {
  const components: Component[] = []
  const names = new Set<string>()
  const lines = text.split("\n")
  for (const [index, raw] of lines.entries()) {
    const line = raw.replace(/(#|\/\/).*$/, "").trim()
    if (line === "") continue
    const parts = line.split(/\s+/)
    const where = `Línea ${index + 1}`
    if (parts.length !== 4) return { ok: false, error: `${where}: escribe «nombre nudo1 nudo2 valor», por ejemplo «R1 a b 1k».` }
    const [name, a, b, valueText] = parts
    const kind = name[0].toUpperCase()
    if (kind !== "R" && kind !== "V" && kind !== "I") return { ok: false, error: `${where}: el nombre «${name}» debe empezar por R (resistencia), V (fuente de tensión) o I (fuente de corriente).` }
    if (names.has(name.toUpperCase())) return { ok: false, error: `${where}: el nombre «${name}» está repetido.` }
    names.add(name.toUpperCase())
    const value = parseSIFraction(valueText)
    if (!value) return { ok: false, error: `${where}: no entiendo el valor «${valueText.slice(0, 20)}» (usa 4k7, 2,2k, 10m, 100n…).` }
    if (kind === "R" && value.n <= BigInt(0)) return { ok: false, error: `${where}: una resistencia tiene que ser positiva (para un cable, une los nudos con el mismo nombre).` }
    const na = nodeName(a)
    const nb = nodeName(b)
    if (na === nb) return { ok: false, error: `${where}: «${name}» tiene sus dos extremos en el mismo nudo.` }
    components.push({ name, kind, a: na, b: nb, value })
  }
  if (components.length === 0) return { ok: false, error: "Escribe al menos un componente." }
  if (components.length > MAX_COMPONENTS) return { ok: false, error: `Como mucho ${MAX_COMPONENTS} componentes.` }
  const nodes = [...new Set(components.flatMap((c) => [c.a, c.b]))]
  if (!nodes.includes(GROUND)) return { ok: false, error: "Falta el nudo de referencia: llama «0» (o GND) a uno de los nudos." }
  return { ok: true, components, nodes: [GROUND, ...nodes.filter((n) => n !== GROUND)] }
}

export type Solution = {
  // Tensión de cada nudo respecto a tierra.
  voltage: Map<string, Fraction>
  // Corriente por cada componente, de a a b por dentro del componente.
  current: Map<string, Fraction>
  // Potencia absorbida por cada componente (negativa si entrega).
  power: Map<string, Fraction>
  unknowns: string[]
  matrix: Matrix
}

export type SolveResult = { ok: true; solution: Solution } | { ok: false; error: string }

const SINGULAR = "El circuito no tiene una solución única: revisa que no haya nudos sin camino a tierra, lazos de fuentes de tensión ni nudos con solo fuentes de corriente."

export function solveCircuit(components: Component[]): SolveResult {
  const nodes = [GROUND, ...[...new Set(components.flatMap((c) => [c.a, c.b]))].filter((n) => n !== GROUND)]
  const free = nodes.slice(1)
  const sources = components.filter((c) => c.kind === "V")
  const size = free.length + sources.length
  const index = (node: string) => free.indexOf(node)
  const matrix: Matrix = Array.from({ length: size }, () => Array.from({ length: size + 1 }, () => ZERO))
  const stamp = (row: number, column: number, value: Fraction) => {
    if (row >= 0 && column >= 0) matrix[row][column] = add(matrix[row][column], value)
  }
  const rhs = (row: number, value: Fraction) => {
    if (row >= 0) matrix[row][size] = add(matrix[row][size], value)
  }
  for (const c of components) {
    const ia = index(c.a)
    const ib = index(c.b)
    if (c.kind === "R") {
      const g = div(ONE, c.value)
      stamp(ia, ia, g)
      stamp(ib, ib, g)
      stamp(ia, ib, neg(g))
      stamp(ib, ia, neg(g))
    } else if (c.kind === "I") {
      // Saca `value` del nudo a y lo entrega a b (KCL: suma de corrientes que salen de cada nudo = 0).
      rhs(ia, neg(c.value))
      rhs(ib, c.value)
    }
  }
  sources.forEach((source, k) => {
    const row = free.length + k
    const ia = index(source.a)
    const ib = index(source.b)
    // La corriente de la fuente (de a a b por dentro) sale del nudo a y entra en b.
    stamp(ia, row, ONE)
    stamp(ib, row, neg(ONE))
    stamp(row, ia, ONE)
    stamp(row, ib, neg(ONE))
    matrix[row][size] = source.value
  })
  const solved = solveSystem(matrix)
  if (solved.kind !== "SCD" || !solved.particular) return { ok: false, error: SINGULAR }
  const x = solved.particular
  const voltage = new Map<string, Fraction>([[GROUND, ZERO]])
  free.forEach((node, i) => voltage.set(node, x[i]))
  const current = new Map<string, Fraction>()
  const power = new Map<string, Fraction>()
  for (const c of components) {
    const drop = sub(voltage.get(c.a)!, voltage.get(c.b)!)
    let i: Fraction
    if (c.kind === "R") i = div(drop, c.value)
    else if (c.kind === "I") i = c.value
    else i = x[free.length + sources.indexOf(c)]
    current.set(c.name, i)
    power.set(c.name, mul(drop, i))
  }
  return { ok: true, solution: { voltage, current, power, unknowns: [...free.map((n) => `V_{${n}}`), ...sources.map((s) => `I_{${s.name}}`)], matrix } }
}

export const voltageBetween = (solution: Solution, p: string, q: string) => sub(solution.voltage.get(p) ?? ZERO, solution.voltage.get(q) ?? ZERO)

// Todas las fuentes apagadas: las de tensión en cortocircuito (0 V) y las de corriente en abierto.
export const deactivate = (components: Component[], keep?: string): Component[] =>
  components
    .filter((c) => c.kind !== "I" || c.name === keep)
    .map((c) => (c.kind === "V" && c.name !== keep ? { ...c, value: ZERO } : c))

export type Equivalent =
  | {
      ok: true
      // Tensión en circuito abierto entre p y q.
      vth: Fraction
      // Resistencia vista desde p y q con las fuentes apagadas; `null` si es infinita.
      rth: Fraction | null
      // Corriente de cortocircuito de p a q (la de Norton).
      isc: Fraction | null
    }
  | { ok: false; error: string }

// Thévenin y Norton entre p y q. Los terminales son nudos del propio circuito (sin carga conectada).
export function equivalent(components: Component[], p: string, q: string): Equivalent {
  const open = solveCircuit(components)
  if (!open.ok) return open
  const vth = voltageBetween(open.solution, p, q)

  // R_TH: se apagan las fuentes y se inyecta 1 A en p (sale por q).
  const test: Component = { name: "ITEST", kind: "I", a: q, b: p, value: ONE }
  const dead = solveCircuit([...deactivate(components), test])
  const rth = dead.ok ? voltageBetween(dead.solution, p, q) : null

  // I_N: se cortocircuitan p y q con una fuente de 0 V y se lee su corriente (de p a q).
  const short: Component = { name: "VSHORT", kind: "V", a: p, b: q, value: ZERO }
  const shorted = solveCircuit([...components, short])
  const isc = shorted.ok ? shorted.solution.current.get("VSHORT")! : null
  return { ok: true, vth, rth, isc }
}

// Carga R_L entre p y q: tensión, corriente (de p a q por la carga) y potencia, a partir del equivalente.
export function loadFromEquivalent(vth: Fraction, rth: Fraction, load: Fraction) {
  const current = div(vth, add(rth, load))
  return { current, voltage: mul(current, load), power: mul(mul(current, current), load) }
}

export type Contribution = { source: string; kind: Kind; voltage: Map<string, Fraction>; terminal: Fraction | null }

// Superposición: un circuito por fuente independiente con las demás apagadas.
export function superposition(components: Component[], p?: string, q?: string): { contributions: Contribution[]; total: Map<string, Fraction> } | { error: string } {
  const independent = components.filter((c) => c.kind !== "R")
  const contributions: Contribution[] = []
  const total = new Map<string, Fraction>()
  for (const source of independent) {
    const result = solveCircuit(deactivate(components, source.name))
    if (!result.ok) return { error: result.error }
    for (const [node, value] of result.solution.voltage) total.set(node, add(total.get(node) ?? ZERO, value))
    contributions.push({ source: source.name, kind: source.kind, voltage: result.solution.voltage, terminal: p && q ? voltageBetween(result.solution, p, q) : null })
  }
  return { contributions, total }
}

// Para la comprobación de potencias: en un circuito que obedece las leyes de Kirchhoff, Σ potencias absorbidas = 0.
export const totalPower = (solution: Solution) => [...solution.power.values()].reduce((sum, value) => add(sum, value), ZERO)
