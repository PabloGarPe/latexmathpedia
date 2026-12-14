// Método de la potencia, potencia inversa y con desplazamiento.

export type PowerVariant = "potencia" | "inversa" | "desplazada"

export type PowerStep = { k: number; lambda: number; vector: number[]; change: number }

// Gauss con pivoteo parcial; null si la matriz es singular.
export function solveLinear(a: number[][], b: number[]): number[] | null {
  const n = a.length
  const m = a.map((row, i) => [...row, b[i]])
  const scale = Math.max(1e-300, ...a.flat().map(Math.abs))
  for (let k = 0; k < n; k++) {
    let p = k
    for (let i = k + 1; i < n; i++) if (Math.abs(m[i][k]) > Math.abs(m[p][k])) p = i
    if (Math.abs(m[p][k]) <= 1e-14 * scale) return null
    ;[m[k], m[p]] = [m[p], m[k]]
    for (let i = k + 1; i < n; i++) {
      const factor = m[i][k] / m[k][k]
      for (let j = k; j <= n; j++) m[i][j] -= factor * m[k][j]
    }
  }
  const x = new Array<number>(n).fill(0)
  for (let i = n - 1; i >= 0; i--) x[i] = (m[i][n] - m[i].slice(i + 1, n).reduce((sum, value, j) => sum + value * x[i + 1 + j], 0)) / m[i][i]
  return x
}

const apply = (a: number[][], x: number[]) => a.map((row) => row.reduce((sum, value, j) => sum + value * x[j], 0))
const dot = (x: number[], y: number[]) => x.reduce((sum, value, i) => sum + value * y[i], 0)
export const rayleigh = (a: number[][], x: number[]) => dot(x, apply(a, x)) / dot(x, x)

// Norma infinito, con la componente mayor positiva (así el vector no va cambiando de signo).
function normalize(x: number[]): number[] {
  const largest = x.reduce((best, value) => (Math.abs(value) > Math.abs(best) * (1 + 1e-10) ? value : best), 0)
  return largest === 0 ? x : x.map((value) => value / largest)
}

export function powerIteration(a: number[][], x0: number[], variant: PowerVariant, shift: number, tolerance: number, maxIterations: number) {
  const shifted = variant === "potencia" ? a : a.map((row, i) => row.map((value, j) => (i === j ? value - (variant === "desplazada" ? shift : 0) : value)))
  let x = normalize(x0)
  const rows: PowerStep[] = [{ k: 0, lambda: rayleigh(a, x), vector: x, change: NaN }]
  let converged = false
  let problem: string | null = x0.every((value) => value === 0) ? "El vector inicial no puede ser el vector nulo." : null
  for (let k = 1; k <= maxIterations && !converged && !problem; k++) {
    const y = variant === "potencia" ? apply(a, x) : solveLinear(shifted, x)
    if (!y) {
      problem = variant === "inversa" ? "A es singular: 0 es autovalor y no se puede iterar con A⁻¹." : "A − σI es singular: σ ya es un autovalor."
      break
    }
    if (y.every((value) => value === 0)) {
      problem = "La iteración da el vector nulo (x está en el núcleo): cambia el vector inicial."
      break
    }
    const next = normalize(y)
    const lambda = rayleigh(a, next)
    const change = Math.abs(lambda - rows[rows.length - 1].lambda)
    const moved = Math.max(...next.map((value, i) => Math.abs(value - x[i])))
    x = next
    rows.push({ k, lambda, vector: next, change })
    converged = change < tolerance && moved < Math.sqrt(tolerance)
  }
  return { rows, converged, problem }
}

// Razón de convergencia del vector a partir de los autovalores: |μ₂/μ₁|, con μ los de la matriz que se
// itera (A, A⁻¹ o (A − σI)⁻¹).
export function convergenceRatio(eigenvalues: { re: number; im: number }[], variant: PowerVariant, shift: number): number | null {
  if (eigenvalues.length < 2) return null
  const sizes = eigenvalues
    .map(({ re, im }) => {
      if (variant === "potencia") return Math.hypot(re, im)
      const distance = Math.hypot(re - (variant === "desplazada" ? shift : 0), im)
      return distance === 0 ? Infinity : 1 / distance
    })
    .sort((x, y) => y - x)
  return sizes[0] === 0 || !Number.isFinite(sizes[0]) ? null : sizes[1] / sizes[0]
}
