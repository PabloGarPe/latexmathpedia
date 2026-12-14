// Cuadraturas de Gauss-Legendre, Radau y Lobatto en [−1, 1] a partir de las raíces de los polinomios de
// Legendre (Newton sobre la recurrencia).

export type GaussFamily = "legendre" | "radau-izquierda" | "radau-derecha" | "lobatto"

export type Quadrature = { x: number; weight: number }[]

// Pₙ(x), Pₙ′(x) y Pₙ₋₁(x).
export function legendre(n: number, x: number) {
  let previous = 0
  let value = 1
  let previousSlope = 0
  let slope = 0
  for (let k = 0; k < n; k++) {
    const next = ((2 * k + 1) * x * value - k * previous) / (k + 1)
    const nextSlope = previousSlope + (2 * k + 1) * value
    previous = value
    value = next
    previousSlope = slope
    slope = nextSlope
  }
  return { value, slope, previous, previousSlope }
}

function newtonRoot(start: number, step: (x: number) => number): number {
  let x = start
  for (let i = 0; i < 100; i++) {
    const delta = step(x)
    x -= delta
    if (Math.abs(delta) <= 1e-16 * Math.max(1, Math.abs(x))) break
  }
  return Math.abs(x) < 1e-15 ? 0 : x
}

function gaussLegendre(n: number): Quadrature {
  return Array.from({ length: n }, (_, i) => {
    const x = newtonRoot(-Math.cos((Math.PI * (i + 0.75)) / (n + 0.5)), (t) => {
      const p = legendre(n, t)
      return p.value / p.slope
    })
    return { x, weight: 2 / ((1 - x * x) * legendre(n, x).slope ** 2) }
  })
}

// Extremos fijos y las raíces de P′ₙ₋₁; P″ sale de la ecuación de Legendre.
function lobatto(n: number): Quadrature {
  const m = n - 1
  const interior = Array.from({ length: n - 2 }, (_, i) =>
    newtonRoot(-Math.cos((Math.PI * (i + 1)) / m), (t) => {
      const p = legendre(m, t)
      return (p.slope * (1 - t * t)) / (2 * t * p.slope - m * (m + 1) * p.value)
    }),
  )
  return [-1, ...interior, 1].map((x) => ({ x, weight: 2 / (n * m * (Math.abs(x) === 1 ? 1 : legendre(m, x).value ** 2)) }))
}

// El extremo −1 y las raíces de (Pₙ₋₁ + Pₙ)/(1 + x).
function radauLeft(n: number): Quadrature {
  const interior = Array.from({ length: n - 1 }, (_, i) =>
    newtonRoot(-Math.cos((2 * Math.PI * (i + 1)) / (2 * n - 1)), (t) => {
      const p = legendre(n, t)
      const q = p.value + p.previous
      const slope = p.slope + p.previousSlope
      return (q * (1 + t)) / (slope * (1 + t) - q)
    }),
  )
  return [
    { x: -1, weight: 2 / (n * n) },
    ...interior.map((x) => ({ x, weight: (1 - x) / (n * n * legendre(n - 1, x).value ** 2) })),
  ]
}

export const minNodes = (family: GaussFamily) => (family === "lobatto" ? 2 : 1)
export const MAX_GAUSS_NODES = 30

export function gaussRule(family: GaussFamily, n: number): Quadrature {
  if (family === "legendre") return gaussLegendre(n)
  if (family === "lobatto") return lobatto(n)
  const left = radauLeft(n)
  return family === "radau-izquierda" ? left : left.map((node) => ({ x: -node.x, weight: node.weight })).reverse()
}

export const expectedDegree = (family: GaussFamily, n: number) => (family === "legendre" ? 2 * n - 1 : family === "lobatto" ? 2 * n - 3 : 2 * n - 2)

// La fórmula trasladada de [−1, 1] a [a, b].
export const onInterval = (rule: Quadrature, a: number, b: number): Quadrature =>
  rule.map((node) => ({ x: (a + b) / 2 + ((b - a) / 2) * node.x, weight: ((b - a) / 2) * node.weight }))

export const stabilityConstant = (rule: Quadrature) => rule.reduce((sum, node) => sum + Math.abs(node.weight), 0)
