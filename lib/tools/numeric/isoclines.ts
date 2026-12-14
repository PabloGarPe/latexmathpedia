// Campo de direcciones, curvas de nivel Γ_c = {f(t, y) = c} y la solución que pasa por un punto.
// Los segmentos se devuelven como una lista de puntos separados por NaN, que `PlotChart` corta.

export type Window = { t: [number, number]; y: [number, number] }
type Point = { x: number; y: number }
type F = (t: number, y: number) => number

const BREAK: Point = { x: NaN, y: NaN }

export function directionField(f: F, { t, y }: Window, cells = 21): Point[] {
  const [width, height] = [t[1] - t[0], y[1] - y[0]]
  const half = 0.35 / cells
  const points: Point[] = []
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < cells; j++) {
      const at = { x: t[0] + (width * (i + 0.5)) / cells, y: y[0] + (height * (j + 0.5)) / cells }
      const slope = f(at.x, at.y)
      if (!Number.isFinite(slope)) continue
      // El vector (1, f) medido en la pantalla (el dibujo es cuadrado), recortado siempre a la misma longitud.
      const [u, v] = [1 / width, slope / height]
      const size = Math.hypot(u, v)
      const [dx, dy] = [(u / size) * half * width, (v / size) * half * height]
      points.push({ x: at.x - dx, y: at.y - dy }, { x: at.x + dx, y: at.y + dy }, BREAK)
    }
  }
  return points
}

// Curva de nivel por «marching squares»: en cada celda se unen los cortes de los lados.
export function levelCurve(f: F, level: number, { t, y }: Window, cells = 120): Point[] {
  const at = (i: number, j: number) => ({ x: t[0] + ((t[1] - t[0]) * i) / cells, y: y[0] + ((y[1] - y[0]) * j) / cells })
  const values = Array.from({ length: cells + 1 }, (_, i) => Array.from({ length: cells + 1 }, (_, j) => f(at(i, j).x, at(i, j).y) - level))
  const points: Point[] = []
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < cells; j++) {
      const corners = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ]
      if (corners.some(([a, b]) => !Number.isFinite(values[a][b]))) continue
      const crossings: Point[] = []
      corners.forEach(([a, b], k) => {
        const [c, d] = corners[(k + 1) % 4]
        const [v, w] = [values[a][b], values[c][d]]
        if (v >= 0 === w >= 0) return
        const [p, q] = [at(a, b), at(c, d)]
        const s = v / (v - w)
        const cross = { x: p.x + s * (q.x - p.x), y: p.y + s * (q.y - p.y) }
        // Un cambio de signo por una discontinuidad (1/y en y = 0) no es un corte.
        if (Math.abs(f(cross.x, cross.y) - level) <= Math.abs(v - w)) crossings.push(cross)
      })
      // Con cuatro cortes (un punto de silla) se emparejan de dos en dos en orden.
      for (let k = 0; k + 1 < crossings.length; k += 2) points.push(crossings[k], crossings[k + 1], BREAK)
    }
  }
  return points
}

// RK4 desde (t₀, y₀) hacia los dos extremos; se corta al alejarse mucho del recuadro.
export function solutionThrough(f: F, t0: number, y0: number, { t, y }: Window, steps = 400): Point[] {
  const margin = y[1] - y[0]
  const march = (end: number) => {
    const h = (end - t0) / steps
    const points: Point[] = []
    let value = y0
    for (let n = 0; n < steps; n++) {
      const x = t0 + n * h
      const k1 = f(x, value)
      const k2 = f(x + h / 2, value + (h / 2) * k1)
      const k3 = f(x + h / 2, value + (h / 2) * k2)
      const k4 = f(x + h, value + h * k3)
      value += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4)
      if (!Number.isFinite(value) || value < y[0] - margin || value > y[1] + margin) break
      points.push({ x: x + h, y: value })
    }
    return points
  }
  return [...march(t[0]).reverse(), { x: t0, y: y0 }, ...march(t[1])]
}
