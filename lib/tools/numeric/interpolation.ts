// Interpolación polinómica (Newton con diferencias divididas, exacta) y splines cúbicos naturales.

import { add, div, mul, sub, toNumber, ZERO, type Fraction } from "../algebra/fraction.ts"

export type Node = { x: Fraction; y: Fraction }

// Tabla de diferencias divididas: `table[k][i]` es f[x_i, …, x_{i+k}]. Las x tienen que ser distintas.
export function dividedDifferences(nodes: Node[]): Fraction[][] {
  const table = [nodes.map((node) => node.y)]
  for (let k = 1; k < nodes.length; k++) {
    table.push(table[k - 1].slice(1).map((value, i) => div(sub(value, table[k - 1][i]), sub(nodes[i + k].x, nodes[i].x))))
  }
  return table
}

// Coeficientes del polinomio interpolador (de menor a mayor grado) desde la forma de Newton.
export function newtonPolynomial(nodes: Node[]): Fraction[] {
  const coefficients = dividedDifferences(nodes).map((column) => column[0])
  let result: Fraction[] = [coefficients[coefficients.length - 1]]
  for (let k = coefficients.length - 2; k >= 0; k--) {
    const shifted = [ZERO, ...result]
    result = shifted.map((value, i) => sub(value, mul(nodes[k].x, result[i] ?? ZERO)))
    result[0] = add(result[0], coefficients[k])
  }
  return result
}

export type SplinePiece = { from: number; to: number; a: number; b: number; c: number; d: number }

// Spline cúbico natural (S″ = 0 en los extremos): en [x_i, x_{i+1}], a + b·t + c·t² + d·t³ con t = x − x_i.
export function naturalSpline(nodes: Node[]): SplinePiece[] {
  const points = nodes.map((node) => ({ x: toNumber(node.x), y: toNumber(node.y) })).sort((p, q) => p.x - q.x)
  const n = points.length - 1
  if (n < 1) return []
  const h = points.slice(1).map((point, i) => point.x - points[i].x)
  // Sistema tridiagonal de las segundas derivadas (Thomas); M₀ = Mₙ = 0.
  const second = new Array<number>(n + 1).fill(0)
  const upper = new Array<number>(n).fill(0)
  const rhs = new Array<number>(n).fill(0)
  for (let i = 1; i < n; i++) {
    const right = 6 * ((points[i + 1].y - points[i].y) / h[i] - (points[i].y - points[i - 1].y) / h[i - 1])
    const diagonal = 2 * (h[i - 1] + h[i]) - h[i - 1] * upper[i - 1]
    upper[i] = h[i] / diagonal
    rhs[i] = (right - h[i - 1] * rhs[i - 1]) / diagonal
  }
  for (let i = n - 1; i >= 1; i--) second[i] = rhs[i] - upper[i] * second[i + 1]
  return h.map((width, i) => ({
    from: points[i].x,
    to: points[i + 1].x,
    a: points[i].y,
    b: (points[i + 1].y - points[i].y) / width - (width * (2 * second[i] + second[i + 1])) / 6,
    c: second[i] / 2,
    d: (second[i + 1] - second[i]) / (6 * width),
  }))
}

// Fuera de los nodos se prolonga el trozo del extremo.
export function splineValue(pieces: SplinePiece[], x: number): number {
  const piece = pieces.find((candidate) => x <= candidate.to) ?? pieces[pieces.length - 1]
  const t = x - piece.from
  return piece.a + t * (piece.b + t * (piece.c + t * piece.d))
}
