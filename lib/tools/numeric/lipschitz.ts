// Condición de Lipschitz respecto de y en la franja [a, b] × ℝ, estimada muestreando |∂f/∂y| (exacta, con
// números duales). Es una estimación numérica: no demuestra nada, orienta.

import type { CompiledField } from "./expression.ts"

export const RADII = [1, 10, 100, 1000]

export type StripEstimate = { radius: number; bound: number; x: number; y: number; unbounded: boolean }

export type LipschitzKind = "global" | "local" | "ninguna"

const linspace = (from: number, to: number, count: number) => Array.from({ length: count }, (_, i) => from + ((to - from) * i) / (count - 1))

function samplesY(radius: number) {
  const values = linspace(-radius, radius, 201)
  for (let exponent = -6; 10 ** exponent <= radius; exponent++) {
    for (const mantissa of [1, 2, 5]) if (mantissa * 10 ** exponent <= radius) values.push(mantissa * 10 ** exponent, -mantissa * 10 ** exponent)
  }
  return values
}

export function estimateStrip(f: CompiledField, a: number, b: number, radius: number) {
  let best = { bound: 0, x: a, y: 0 }
  let undefinedSomewhere = false
  const visit = (x: number, y: number) => {
    const { value, dy } = f.partials(x, y)
    if (!Number.isFinite(value)) {
      // NaN es «fuera del dominio»; un infinito suele ser desbordamiento (e^y con y grande).
      undefinedSomewhere ||= Number.isNaN(value)
      return
    }
    const size = Math.abs(dy)
    if (!Number.isNaN(size) && size > best.bound) best = { bound: size, x, y }
  }
  const ys = samplesY(radius)
  for (const x of linspace(a, b, 41)) for (const y of ys) visit(x, y)

  // Se acerca al máximo afinando la ventana. Empieza en un paso de la malla, o menos si el máximo está
  // pegado a y = 0 (donde suelen estar los picos).
  let [hx, hy] = [(b - a) / 40, Math.min(Math.max(Math.abs(best.y), 1e-6), radius / 100)]
  for (let level = 0; level < 12 && Number.isFinite(best.bound); level++) {
    const center = best
    for (const x of linspace(Math.max(a, center.x - hx), Math.min(b, center.x + hx), 11)) {
      for (const y of linspace(Math.max(-radius, center.y - hy), Math.min(radius, center.y + hy), 41)) visit(x, y)
    }
    hx /= 8
    hy /= 8
  }

  // Un máximo de verdad apenas cambia a 10⁻⁷ de distancia; el de una singularidad se desploma.
  const step = 1e-7 * Math.max(1, Math.abs(best.y))
  const beside = [best.y - step, best.y + step].map((y) => Math.abs(f.partials(best.x, y).dy)).filter(Number.isFinite)
  const unbounded = !Number.isFinite(best.bound) || (beside.length > 0 && best.bound > 1.5 * Math.max(...beside) + 1e-6)
  return { radius, ...best, unbounded, undefinedSomewhere }
}

export function lipschitzStudy(f: CompiledField, a: number, b: number) {
  const strips: StripEstimate[] = []
  let undefinedSomewhere = false
  for (const radius of RADII) {
    const strip = estimateStrip(f, a, b, radius)
    undefinedSomewhere ||= strip.undefinedSomewhere
    const previous = strips.at(-1)
    // La franja grande contiene a la pequeña: la cota no puede bajar.
    const keep = previous && previous.bound > strip.bound ? previous : strip
    strips.push({ radius, bound: keep.bound, x: keep.x, y: keep.y, unbounded: strip.unbounded || (previous?.unbounded ?? false) })
  }
  const [wide, widest] = strips.slice(-2)
  const kind: LipschitzKind = widest.unbounded ? "ninguna" : widest.bound > 1.01 * wide.bound + 1e-9 ? "local" : "global"
  return { strips, kind, undefinedSomewhere }
}

// Trayectorias desde y₀ y desde y₀ ± δ: si se separan mucho, el dato inicial no determina bien la solución.
export function trajectory(f: CompiledField, x0: number, y0: number, end: number, steps = 800) {
  const h = (end - x0) / steps
  const points = [{ x: x0, y: y0 }]
  let y = y0
  let blowUp: number | null = null
  for (let n = 0; n < steps; n++) {
    const x = x0 + n * h
    const k1 = f.value(x, y)
    const k2 = f.value(x + h / 2, y + (h / 2) * k1)
    const k3 = f.value(x + h / 2, y + (h / 2) * k2)
    const k4 = f.value(x + h, y + h * k3)
    y += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4)
    if (!Number.isFinite(y) || Math.abs(y) > 1e6) {
      blowUp = x + h
      break
    }
    points.push({ x: x + h, y })
  }
  return { points, blowUp }
}
