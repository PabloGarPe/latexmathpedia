// Euler, Heun y Runge-Kutta de orden 4 para el problema de valor inicial y′ = f(x, y), y(x₀) = y₀.

export type OdeMethod = "euler" | "heun" | "rk4"

export const ODE_ORDER: Record<OdeMethod, number> = { euler: 1, heun: 2, rk4: 4 }

type F = (x: number, y: number) => number

// Un paso de tamaño h, con las pendientes usadas.
export function odeStep(method: OdeMethod, f: F, x: number, y: number, h: number): { next: number; slopes: number[] } {
  const k1 = f(x, y)
  if (method === "euler") return { next: y + h * k1, slopes: [k1] }
  if (method === "heun") {
    const k2 = f(x + h, y + h * k1)
    return { next: y + (h / 2) * (k1 + k2), slopes: [k1, k2] }
  }
  const k2 = f(x + h / 2, y + (h / 2) * k1)
  const k3 = f(x + h / 2, y + (h / 2) * k2)
  const k4 = f(x + h, y + h * k3)
  return { next: y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4), slopes: [k1, k2, k3, k4] }
}

// `n` pasos iguales de x₀ a xEnd. Si la solución se sale de rango, se corta ahí.
export function solveOde(method: OdeMethod, f: F, x0: number, y0: number, xEnd: number, n: number) {
  const h = (xEnd - x0) / n
  const points = [{ x: x0, y: y0 }]
  const slopes: number[][] = []
  let y = y0
  for (let i = 0; i < n; i++) {
    const step = odeStep(method, f, x0 + i * h, y, h)
    if (!Number.isFinite(step.next)) return { h, points, slopes, end: null }
    y = step.next
    slopes.push(step.slopes)
    points.push({ x: i === n - 1 ? xEnd : x0 + (i + 1) * h, y })
  }
  return { h, points, slopes, end: y }
}

// Valor en xEnd con n, 2n y 4n pasos, su error y el orden observado log₂(e(h)/e(h/2)).
export function compareSteps(f: F, x0: number, y0: number, xEnd: number, n: number, reference: number) {
  return (["euler", "heun", "rk4"] as const).map((method) => {
    let previous: number | null = null
    const runs = [n, 2 * n, 4 * n].map((steps) => {
      const { h, end } = solveOde(method, f, x0, y0, xEnd, steps)
      const error = end == null ? null : Math.abs(end - reference)
      // Con errores a nivel de redondeo el cociente no dice nada.
      const noise = 1e-13 * Math.max(1, Math.abs(reference))
      const order = previous != null && error != null && previous > noise && error > noise ? Math.log2(previous / error) : null
      previous = error
      return { steps, h, end, error, order }
    })
    return { method, runs }
  })
}
