// Reglas de cuadratura compuestas (punto medio, trapecio y Simpson) y un valor de referencia.

export type QuadratureRule = "trapecio" | "simpson" | "punto-medio"

type F = (x: number) => number

// Nodos con su peso: la aproximación es Σ peso·f(x). Simpson necesita n par.
export function quadratureNodes(rule: QuadratureRule, a: number, b: number, n: number): { x: number; weight: number }[] {
  const h = (b - a) / n
  if (rule === "punto-medio") return Array.from({ length: n }, (_, i) => ({ x: a + (i + 0.5) * h, weight: h }))
  return Array.from({ length: n + 1 }, (_, i) => {
    const end = i === 0 || i === n
    const weight = rule === "trapecio" ? (end ? h / 2 : h) : (h / 3) * (end ? 1 : i % 2 === 1 ? 4 : 2)
    return { x: i === n ? b : a + i * h, weight }
  })
}

export const integrate = (rule: QuadratureRule, f: F, a: number, b: number, n: number) =>
  quadratureNodes(rule, a, b, n).reduce((sum, node) => sum + node.weight * f(node.x), 0)

// Gauss-Legendre de 5 puntos.
const GAUSS = [
  { t: 0, w: 128 / 225 },
  { t: Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3, w: (322 + 13 * Math.sqrt(70)) / 900 },
  { t: -Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3, w: (322 + 13 * Math.sqrt(70)) / 900 },
  { t: Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3, w: (322 - 13 * Math.sqrt(70)) / 900 },
  { t: -Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3, w: (322 - 13 * Math.sqrt(70)) / 900 },
]

// Valor de referencia: Gauss en muchos subintervalos (no evalúa los extremos).
export function referenceIntegral(f: F, a: number, b: number, pieces = 2000): number {
  const half = (b - a) / pieces / 2
  let sum = 0
  for (let i = 0; i < pieces; i++) {
    const middle = a + (2 * i + 1) * half
    for (const { t, w } of GAUSS) sum += w * half * f(middle + half * t)
  }
  return sum
}

// La función que de verdad integra cada regla (escalones, poligonal o parábolas), para dibujarla.
export function approximant(rule: QuadratureRule, f: F, a: number, b: number, n: number): F {
  const h = (b - a) / n
  return (x) => {
    if (x < a || x > b) return 0
    const i = Math.min(n - 1, Math.floor((x - a) / h))
    if (rule === "punto-medio") return f(a + (i + 0.5) * h)
    if (rule === "trapecio") {
      const t = (x - a) / h - i
      return f(a + i * h) * (1 - t) + f(a + (i + 1) * h) * t
    }
    const start = Math.min(n - 2, i - (i % 2))
    const t = (x - a) / h - start
    const [y0, y1, y2] = [f(a + start * h), f(a + (start + 1) * h), f(a + (start + 2) * h)]
    return (y0 * (t - 1) * (t - 2)) / 2 - y1 * t * (t - 2) + (y2 * t * (t - 1)) / 2
  }
}
