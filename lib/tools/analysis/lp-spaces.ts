import { integrate, sampleGrid, signChanges, type F, type Integral } from "./quadrature.ts"
import { vectorNorm } from "../numeric/vector-norms.ts"

// Espacios L_p de funciones en un intervalo: normas, exponente conjugado y las desigualdades de Hölder y Minkowski.
// Y las bolas de ‖·‖_p en ℝ², con las constantes de equivalencia.

// p* con 1/p + 1/p* = 1; 1 y ∞ son conjugados.
export const conjugate = (p: number) => (p === 1 ? Infinity : p === Infinity ? 1 : p / (p - 1))

// ‖f‖_p; para p = ∞, el supremo esencial (estimado: el mayor valor en una malla que se afina).
export function lpNorm(f: F, a: number, b: number, p: number): Integral {
  if (p === Infinity) return essentialSup(f, a, b)
  const power = integrate((x) => Math.abs(f(x)) ** p, a, b, signChanges(f, a, b))
  if (power.status === "indefinida") return power
  return { ...power, value: power.status === "diverge" ? Infinity : power.value ** (1 / p) }
}

function essentialSup(f: F, a: number, b: number): Integral {
  const g = (x: number) => Math.abs(f(x))
  const near = [a, b].flatMap((end, i) => (Number.isFinite(end) ? Array.from({ length: 40 }, (_, k) => end + (i === 0 ? 1 : -1) * 2 ** -k * Math.min(1, Number.isFinite(b - a) ? (b - a) / 4 : 1)) : []))
  const grid = [...sampleGrid(a, b, 600), ...near].filter((x) => x > a && x < b).sort((x, y) => x - y)
  let best = -Infinity
  let index = 0
  grid.forEach((x, i) => {
    const value = g(x)
    if (value > best) [best, index] = [value, i]
  })
  if (best === -Infinity) return { value: NaN, error: Infinity, status: "indefinida" }
  // ¿Sigue creciendo al acercarse a un extremo (o a un polo interior)?
  const x = grid[index]
  for (const target of [a, b, 0]) {
    if (!Number.isFinite(target)) {
      if (g(Math.sign(target) * 1e9) > 1.5 * best && best > 0) return { value: Infinity, error: Infinity, status: "diverge" }
      continue
    }
    if (target < a || target > b) continue
    const side = target === b ? -1 : 1
    const [far, close] = [g(target + side * 1e-6), g(target + side * 1e-13 * Math.max(1, Math.abs(target)))]
    if (Number.isFinite(far) && close > 1.2 * far && close > 1.05 * best) return { value: Infinity, error: Infinity, status: "diverge" }
  }
  let [low, high] = [grid[Math.max(index - 1, 0)], grid[Math.min(index + 1, grid.length - 1)]]
  let at = x
  for (let round = 0; round < 8; round++) {
    const width = (high - low) / 20
    for (let k = 1; k < 20; k++) {
      const value = g(low + k * width)
      if (value > best) [best, at] = [value, low + k * width]
    }
    ;[low, high] = [Math.max(low, at - width), Math.min(high, at + width)]
  }
  // Un extremo no alcanzado (x² en (0, 1)): el supremo es el valor límite.
  for (const end of [a, b]) if (Number.isFinite(end) && g(end) > best && g(end) - best < 1e-3 * Math.max(1, best)) best = g(end)
  return { value: best, error: 1e-6 * best, status: "finita" }
}

export type Inequality = { left: Integral; right: number; holds: boolean; equality: boolean }

const compare = (left: Integral, right: number): Inequality => ({
  left,
  right,
  holds: right === Infinity || left.value <= right * (1 + 1e-6) + 1e-12,
  equality: Number.isFinite(right) && Number.isFinite(left.value) && Math.abs(left.value - right) <= 1e-6 * Math.max(1e-9, right),
})

// ‖f·g‖₁ ≤ ‖f‖_p·‖g‖_{p*}
export function holder(f: F, g: F, a: number, b: number, p: number) {
  const [nf, ng] = [lpNorm(f, a, b, p), lpNorm(g, a, b, conjugate(p))]
  const product = nf.value === 0 || ng.value === 0 ? 0 : nf.value * ng.value
  return { f: nf, g: ng, ...compare(lpNorm((x) => f(x) * g(x), a, b, 1), product) }
}
// ‖f + g‖_p ≤ ‖f‖_p + ‖g‖_p
export function minkowski(f: F, g: F, a: number, b: number, p: number) {
  const [nf, ng] = [lpNorm(f, a, b, p), lpNorm(g, a, b, p)]
  return { f: nf, g: ng, ...compare(lpNorm((x) => f(x) + g(x), a, b, p), nf.value + ng.value) }
}

// --- Bolas en ℝⁿ -------------------------------------------------------------------------------

// Las mejores constantes en c·‖x‖_q ≤ ‖x‖_p ≤ C·‖x‖_q en ℝⁿ. Si p ≤ q, ‖x‖_q ≤ ‖x‖_p ≤ n^{1/p − 1/q}‖x‖_q, y se
// alcanzan en e₁ y en (1, …, 1). Vale también con exponentes menores que 1.
export function equivalence(p: number, q: number, n: number): { low: number; high: number } {
  const factor = n ** (inverse(p) - inverse(q))
  return p <= q ? { low: 1, high: factor } : { low: factor, high: 1 }
}
const inverse = (p: number) => (p === Infinity ? 0 : 1 / p)

// Dos puntos de la bola cuyo punto medio se sale, si p < 1: e₁ y e₂.
export const midpointNorm = (p: number) => vectorNorm([0.5, 0.5], p)
// Área de la bola unidad de ℝ²: 4·Γ(1 + 1/p)²/Γ(1 + 2/p), calculada con el sector de su contorno.
export function ballArea(p: number): number {
  if (p === Infinity) return 4
  const quarter = integrate((x) => (1 - x ** p) ** (1 / p), 0, 1)
  return 4 * quarter.value
}
