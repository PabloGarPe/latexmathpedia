// Calculadora gráfica: puntos notables de varias funciones de x en una ventana. Raíces (cambios de signo de f, afinados por bisección y por
// Newton), extremos (cambios de signo de f′, que sale exacta de los números duales de `expression.ts`) e intersecciones (cambios de signo de f − g).
import { compileFunction, type CompiledFunction } from "./expression.ts"

export type Window = { x0: number; x1: number; y0: number; y1: number }
export type Special = { kind: "raíz" | "máximo" | "mínimo" | "intersección" | "ordenada"; x: number; y: number; label: string }

const GRID = 1200

function bisect(f: (x: number) => number, a: number, b: number): number {
  let fa = f(a)
  for (let i = 0; i < 100; i++) {
    const m = (a + b) / 2
    const fm = f(m)
    if (fm === 0 || (b - a) / 2 < 1e-14 * Math.max(1, Math.abs(m))) return m
    if (Math.sign(fm) === Math.sign(fa)) (a = m, (fa = fm))
    else b = m
  }
  return (a + b) / 2
}

// Todos los cambios de signo de `f` en [x0, x1] (se descartan los saltos de polos: |f| enorme a los dos lados).
export function signChanges(f: (x: number) => number, x0: number, x1: number): number[] {
  const out: number[] = []
  let px = x0
  let pf = f(x0)
  for (let i = 1; i <= GRID; i++) {
    const x = x0 + ((x1 - x0) * i) / GRID
    const fx = f(x)
    if (Number.isFinite(pf) && Number.isFinite(fx)) {
      if (fx === 0) out.push(x)
      else if (pf !== 0 && Math.sign(pf) !== Math.sign(fx)) {
        const r = bisect(f, px, x)
        // Un polo (tan, 1/x) cambia de signo sin anularse.
        if (Math.abs(f(r)) < 1e-6 * Math.max(1, Math.abs(pf), Math.abs(fx)) || Math.abs(f(r)) < 1e-6) out.push(r)
      }
    }
    px = x
    pf = fx
  }
  return [...new Set(out.map((v) => Number(v.toPrecision(12))))]
}

export function analyze(functions: CompiledFunction[], window: Window): Special[] {
  const found: Special[] = []
  const inY = (y: number) => Number.isFinite(y) && y >= window.y0 - 1e-9 && y <= window.y1 + 1e-9
  functions.forEach((fn, i) => {
    const name = `f${i + 1}`
    for (const x of signChanges(fn.value, window.x0, window.x1)) found.push({ kind: "raíz", x, y: 0, label: name })
    const d = (x: number) => fn.withDerivative(x).derivative
    for (const x of signChanges(d, window.x0, window.x1)) {
      const y = fn.value(x)
      if (!inY(y)) continue
      // Segunda derivada por diferencia de la primera: decide máximo o mínimo.
      const h = 1e-5 * Math.max(1, Math.abs(x))
      const curvature = (d(x + h) - d(x - h)) / (2 * h)
      if (curvature < -1e-9) found.push({ kind: "máximo", x, y, label: name })
      else if (curvature > 1e-9) found.push({ kind: "mínimo", x, y, label: name })
    }
    if (window.x0 <= 0 && window.x1 >= 0) {
      const y = fn.value(0)
      if (Number.isFinite(y)) found.push({ kind: "ordenada", x: 0, y, label: name })
    }
  })
  for (let i = 0; i < functions.length; i++) for (let j = i + 1; j < functions.length; j++) {
    const diff = (x: number) => functions[i].value(x) - functions[j].value(x)
    for (const x of signChanges(diff, window.x0, window.x1)) {
      const y = functions[i].value(x)
      if (inY(y)) found.push({ kind: "intersección", x, y, label: `f${i + 1} y f${j + 1}` })
    }
  }
  return found
}

export function sample(fn: CompiledFunction, x0: number, x1: number, n = 400): { x: number; y: number }[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / n
    return { x, y: fn.value(x) }
  })
}

export function parseFunctions(lines: string[]): { ok: true; value: CompiledFunction[] } | { ok: false; error: string } {
  const value: CompiledFunction[] = []
  for (const [i, line] of lines.entries()) {
    const c = compileFunction(line.replace(/^\s*[fgh]\s*\(\s*x\s*\)\s*=/i, "").replace(/^\s*y\s*=/i, ""))
    if (!c.ok) return { ok: false, error: `Función ${i + 1}: ${c.error}` }
    value.push(c.value)
  }
  return { ok: true, value }
}
