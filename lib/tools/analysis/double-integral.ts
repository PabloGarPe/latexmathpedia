import type { CompiledField } from "../numeric/expression.ts"
import { integrate, signChanges, type F, type Integral, type Options } from "./quadrature.ts"

// Integrales dobles sobre recintos entre dos curvas (Fubini y Tonelli, y el cambio a polares o elípticas).
//   «y»: M = {a ≤ x ≤ b, g₁(x) ≤ y ≤ g₂(x)}, y primero se integra en y (sección E_x).
//   «x»: lo mismo con los papeles cambiados.

export type InnerVariable = "y" | "x"
export type Region = { inner: InnerVariable; from: number; to: number; low: F; high: F }

const INNER: Options = { maxLevel: 7, tolerance: 1e-9 }
const OUTER: Options = { maxLevel: 6, tolerance: 1e-9 }

// ∫ (∫ h(u, v) dv) du con v entre low(u) y high(u). Si la integral de dentro diverge en algún u, la de fuera también
// se da por no finita.
function iterated(h: (u: number, v: number) => number, from: number, to: number, sections: (u: number) => [number, number][], breaks: number[] = [], split: (u: number) => number[] = () => []): Integral {
  let bad: Integral["status"] | null = null
  const phi: F = (u) => {
    let sum = 0
    for (const [low, high] of sections(u)) {
      if (!(high > low)) continue
      const inner = integrate((v) => h(u, v), low, high, split(u), INNER)
      if (inner.status === "indefinida") return NaN
      if (inner.status === "diverge") return inner.value
      // Pegado a los extremos la sección pesa menos que el redondeo: ahí no cuenta.
      if (inner.status === "dudosa" && Math.min(u - from, to - u) > 1e-6 * (to - from) && inner.error > 1e-3 * Math.max(1, Math.abs(inner.value))) bad = "dudosa"
      sum += inner.value
    }
    return sum
  }
  const result = integrate(phi, from, to, breaks, OUTER)
  return bad && result.status === "finita" ? { ...result, status: bad } : result
}

// El tramo de cada sección en el orden dado.
const own = ({ low, high }: Region) => (u: number): [number, number][] => [[low(u), high(u)]]

// La sección en el otro orden: para v fijo, los u de [from, to] con low(u) ≤ v ≤ high(u).
export function crossSection({ from, to, low, high }: Region, v: number): [number, number][] {
  const inside = (u: number) => Math.min(v - low(u), high(u) - v)
  // Muestras a intervalos iguales y, junto a cada extremo, en escala logarítmica: con y = 10⁻⁹ la sección de
  // x² ≤ y ≤ x es [10⁻⁹, 3·10⁻⁵], que una malla uniforme no ve. Hacia un extremo en 0 se llega a 10⁻³⁰⁰.
  const width = to - from
  const distances = Array.from({ length: 160 }, (_, k) => (width / 96) * 10 ** (-k / 10))
  const tiny = Array.from({ length: 72 }, (_, k) => width * 10 ** (-18 - 4 * k))
  const near = (end: number, side: 1 | -1) => [...distances, ...(end === 0 ? tiny : [])].map((d) => end + side * d)
  const grid = [...new Set([from, ...near(from, 1), ...Array.from({ length: 95 }, (_, k) => from + (width * (k + 1)) / 96), ...near(to, -1), to])].sort((a, b) => a - b)
  const cuts = [from]
  let previous = inside(grid[0])
  for (let i = 1; i < grid.length; i++) {
    const value = inside(grid[i])
    if ((value > 0) !== (previous > 0)) {
      let [a, b] = [grid[i - 1], grid[i]]
      for (let k = 0; k < 70; k++) {
        const middle = (a + b) / 2
        if (inside(middle) > 0 === previous > 0) a = middle
        else b = middle
      }
      if (b > from && b < to) cuts.push(b)
    }
    previous = value
  }
  cuts.push(to)
  const list: [number, number][] = []
  for (let i = 1; i < cuts.length; i++) {
    if (cuts[i] - cuts[i - 1] < 1e-13 * Math.abs(cuts[i]) || !(inside((cuts[i - 1] + cuts[i]) / 2) > 0)) continue
    const last = list[list.length - 1]
    if (last && Math.abs(last[1] - cuts[i - 1]) <= 1e-13 * Math.abs(cuts[i])) last[1] = cuts[i]
    else list.push([cuts[i - 1], cuts[i]])
  }
  return list
}

// Rango de la variable de dentro en todo el recinto, y sus valores en los extremos (donde la sección cambia de forma).
export function innerRange({ from, to, low, high }: Region): { min: number; max: number; breaks: number[] } {
  let [min, max] = [Infinity, -Infinity]
  const count = 400
  const lows: number[] = []
  const highs: number[] = []
  for (let i = 0; i <= count; i++) {
    const u = from + ((to - from) * i) / count
    const at = i === 0 ? from + (to - from) * 1e-12 : i === count ? to - (to - from) * 1e-12 : u
    lows.push(low(at))
    highs.push(high(at))
  }
  for (const value of [...lows, ...highs]) if (Number.isFinite(value)) [min, max] = [Math.min(min, value), Math.max(max, value)]
  // Extremos relativos de cada curva.
  const breaks = [lows, highs].flatMap((list) => list.filter((value, i) => i === 0 || i === count || (value - list[i - 1]) * (list[i + 1] - value) < 0))
  const tidy = (x: number) => {
    const rounded = Number(x.toPrecision(10))
    return Math.abs(rounded) < 1e-10 ? 0 : rounded
  }
  return { min: tidy(min), max: tidy(max), breaks: [...new Set(breaks.map(tidy))] }
}

export type DoubleReport = {
  value: Integral
  // ∬ |f|: si es finita, f ∈ L₁(M) y vale Fubini.
  absolute: Integral
  // El otro orden, y los límites de la variable de fuera.
  swapped: Integral | null
  range: { min: number; max: number } | null
  area: Integral
  sign: "positiva" | "negativa" | "cambia"
  // φ(u) = ∫ f sobre la sección, en unos cuantos u.
  sections: { u: number; low: number; high: number; phi: Integral }[]
}

export function checkRegion(region: Region): string | null {
  for (let i = 1; i < 60; i++) {
    const u = region.from + ((region.to - region.from) * i) / 60
    const [low, high] = [region.low(u), region.high(u)]
    if (Number.isNaN(low) || Number.isNaN(high)) return `Una de las curvas no está definida en ${format(u)}.`
    if (low > high + 1e-9) return `En ${format(u)} la curva de abajo pasa por encima de la de arriba.`
  }
  return null
}
const format = (x: number) => String(Number(x.toPrecision(3))).replace(".", ",")

export function doubleIntegral(field: Pick<CompiledField, "value">, region: Region): DoubleReport | { error: string } {
  const wrong = checkRegion(region)
  if (wrong) return { error: wrong }
  // h(u, v): u es la variable de fuera.
  const h = region.inner === "y" ? (u: number, v: number) => field.value(u, v) : (u: number, v: number) => field.value(v, u)
  let [positive, negative] = [false, false]
  for (let i = 1; i < 24; i++) {
    const u = region.from + ((region.to - region.from) * (i - 0.37)) / 24
    const [low, high] = [region.low(u), region.high(u)]
    for (let k = 1; k < 24; k++) {
      const value = h(u, low + ((high - low) * (k - 0.41)) / 24)
      if (value > 0) positive = true
      if (value < 0) negative = true
      if (Number.isNaN(value)) return { error: "f no está definida en parte del recinto." }
    }
  }
  const sections = own(region)
  const value = iterated(h, region.from, region.to, sections)
  const absolute = positive && negative ? iterated((u, v) => Math.abs(h(u, v)), region.from, region.to, sections, [], (u) => signChanges((v) => h(u, v), region.low(u), region.high(u), 48)) : { ...value, value: Math.abs(value.value) }
  const finite = Number.isFinite(region.from) && Number.isFinite(region.to)
  const range = finite ? innerRange(region) : null
  const swapped = range && Number.isFinite(range.min) && Number.isFinite(range.max) ? iterated((v, u) => h(u, v), range.min, range.max, (v) => crossSection(region, v), range.breaks) : null
  const width = region.to - region.from
  return {
    value,
    absolute,
    swapped,
    range,
    area: integrate((u) => region.high(u) - region.low(u), region.from, region.to, [], OUTER),
    sign: positive && negative ? "cambia" : negative ? "negativa" : "positiva",
    sections: (finite ? [0.1, 0.25, 0.5, 0.75, 0.9] : []).map((t) => {
      const u = region.from + t * width
      return { u, low: region.low(u), high: region.high(u), phi: integrate((v) => h(u, v), region.low(u), region.high(u), [], INNER) }
    }),
  }
}

// Cambio x = a·r·cosθ, y = b·r·senθ, con |det J| = a·b·r. r va entre dos funciones de θ.
export type PolarRegion = { a: number; b: number; from: number; to: number; low: F; high: F }

export function polarIntegral(field: Pick<CompiledField, "value">, { a, b, from, to, low, high }: PolarRegion): { value: Integral; absolute: Integral; area: Integral } | { error: string } {
  for (let i = 1; i < 60; i++) {
    const theta = from + ((to - from) * i) / 60
    const [r1, r2] = [low(theta), high(theta)]
    if (Number.isNaN(r1) || Number.isNaN(r2)) return { error: `Uno de los radios no está definido en θ = ${format(theta)}.` }
    if (r1 < -1e-9) return { error: "El radio no puede ser negativo." }
    if (r1 > r2 + 1e-9) return { error: `En θ = ${format(theta)} el radio menor es mayor que el otro.` }
    if (Number.isNaN(field.value(a * ((r1 + r2) / 2) * Math.cos(theta), b * ((r1 + r2) / 2) * Math.sin(theta)))) return { error: "f no está definida en parte del recinto." }
  }
  const h = (theta: number, r: number) => {
    const value = field.value(a * r * Math.cos(theta), b * r * Math.sin(theta))
    // En la frontera el redondeo puede sacar a f de su dominio (√(1 − r²) con r = 1).
    return (Number.isNaN(value) ? 0 : value) * a * b * r
  }
  const sections = (theta: number): [number, number][] => [[Math.max(low(theta), 0), high(theta)]]
  return {
    value: iterated(h, from, to, sections),
    absolute: iterated((theta, r) => Math.abs(h(theta, r)), from, to, sections, [], (theta) => signChanges((r) => h(theta, r), low(theta), high(theta), 48)),
    area: iterated((_, r) => a * b * r, from, to, sections),
  }
}
