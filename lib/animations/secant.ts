// Geometría de la animación «de la secante a la tangente».

export type SecantFunction = { id: string; tex: string; f: (x: number) => number; derivative: (x: number) => number; x: [number, number]; y: [number, number] }

export const SECANT_FUNCTIONS: SecantFunction[] = [
  { id: "parabola", tex: "\\tfrac{1}{2}x^2", f: (x) => (x * x) / 2, derivative: (x) => x, x: [-3, 4], y: [-1.5, 6] },
  { id: "seno", tex: "\\operatorname{sen}(x)", f: Math.sin, derivative: Math.cos, x: [-3.5, 3.5], y: [-2, 2] },
  { id: "cubica", tex: "\\tfrac{1}{4}x^3-x", f: (x) => x ** 3 / 4 - x, derivative: (x) => (3 * x * x) / 4 - 1, x: [-3, 3], y: [-3, 3] },
]

export const H_MIN = 0.01

export const secantSlope = (f: (x: number) => number, a: number, h: number) => (f(a + h) - f(a)) / h

// Extremos del tramo de la recta que pasa por (a, b) con pendiente m y queda dentro de la ventana.
export function clipLine(a: number, b: number, m: number, [x0, x1]: [number, number], [y0, y1]: [number, number]): [[number, number], [number, number]] {
  let from = x0
  let to = x1
  if (m !== 0) {
    const cuts = [a + (y0 - b) / m, a + (y1 - b) / m].sort((p, q) => p - q)
    from = Math.max(from, cuts[0])
    to = Math.min(to, cuts[1])
  }
  return [
    [from, b + m * (from - a)],
    [to, b + m * (to - a)],
  ]
}
