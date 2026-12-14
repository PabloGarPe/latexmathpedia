// Recurrencias de divide y vencerás T(n) = a·T(n/b) + f(n), con f(n) = n^k · (log₂ n)^p y T(1) = 1:
// teorema maestro (con la versión general para el caso 2), niveles del árbol de recursión y valor de T.

export type Recurrence = { a: number; b: number; k: number; p: number }

export type MasterCase = 1 | 2 | 3

export type MasterResult = {
  case: MasterCase
  // Exponente crítico log_b a.
  critical: number
  // Si log_b a = num/den exacto (con a y b enteros), para mostrarlo sin decimales.
  exact: { num: number; den: number } | null
  // Θ(n^exponent · log^logPower n)
  exponent: number
  logPower: number
  // a / b^k: cómo cambia el coste de un nivel al bajar al siguiente (sin contar el logaritmo).
  levelRatio: number
  dominates: "hojas" | "todos los niveles" | "raíz"
  tex: string
}

const EPSILON = 1e-9

export const criticalExponent = (r: Recurrence) => Math.log(r.a) / Math.log(r.b)

// log_b a = num/den cuando a^den = b^num (solo con enteros).
export function exactExponent(a: number, b: number): { num: number; den: number } | null {
  if (!Number.isInteger(a) || !Number.isInteger(b)) return null
  const e = Math.log(a) / Math.log(b)
  for (let den = 1; den <= 8; den++) {
    const num = Math.round(e * den)
    if (Math.abs(e * den - num) < 1e-9 && BigInt(a) ** BigInt(den) === BigInt(b) ** BigInt(num)) {
      const g = gcd(num, den)
      return { num: num / g, den: den / g }
    }
  }
  return null
}
const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) || 1 : gcd(y, x % y))

const formatExponent = (value: number): string => String(Number(value.toPrecision(6))).replace(".", "{,}")

export function thetaTex(exponent: number, logPower: number, exact: { num: number; den: number } | null, symbolic: string | null): string {
  let power = ""
  if (symbolic) power = `n^{${symbolic}}`
  else if (Math.abs(exponent) > EPSILON) {
    const text = exact && exact.den > 1 && Math.abs(exact.num / exact.den - exponent) < EPSILON ? `\\frac{${exact.num}}{${exact.den}}` : formatExponent(exponent)
    power = Math.abs(exponent - 1) < EPSILON ? "n" : `n^{${text}}`
  }
  const log = logPower === 0 ? "" : logPower === 1 ? "\\log n" : `\\log^{${logPower}} n`
  const body = `${power}${power && log ? "\\," : ""}${log}`
  return `\\Theta\\left(${body || "1"}\\right)`
}

export function masterTheorem(r: Recurrence): MasterResult {
  const critical = criticalExponent(r)
  const exact = exactExponent(r.a, r.b)
  const levelRatio = r.a / r.b ** r.k
  const kind: MasterCase = Math.abs(r.k - critical) < EPSILON ? 2 : r.k < critical ? 1 : 3
  if (kind === 1) {
    const symbolic = exact && exact.den === 1 ? null : `\\log_{${formatExponent(r.b)}} ${formatExponent(r.a)}`
    return { case: 1, critical, exact, exponent: critical, logPower: 0, levelRatio, dominates: "hojas", tex: thetaTex(critical, 0, exact, symbolic) }
  }
  if (kind === 2) return { case: 2, critical, exact, exponent: r.k, logPower: r.p + 1, levelRatio, dominates: "todos los niveles", tex: thetaTex(r.k, r.p + 1, exact, null) }
  return { case: 3, critical, exact, exponent: r.k, logPower: r.p, levelRatio, dominates: "raíz", tex: thetaTex(r.k, r.p, null, null) }
}

// f(x) = x^k · (log₂ x)^p; con x ≤ 1 el logaritmo no es positivo y el coste no recursivo es 0 si p > 0.
export function nonRecursiveCost(r: Recurrence, x: number): number {
  if (r.p === 0) return x ** r.k
  const log = Math.log2(x)
  return log <= 0 ? 0 : x ** r.k * log ** r.p
}

// T(x) = 1 si x ≤ 1; a·T(x/b) + f(x) si no.
export function solveT(r: Recurrence, x: number): number {
  let total = 0
  let nodes = 1
  let size = x
  while (size > 1 + 1e-12) {
    total += nodes * nonRecursiveCost(r, size)
    nodes *= r.a
    size /= r.b
  }
  return total + nodes
}

export type Level = { level: number; nodes: number; size: number; nodeCost: number; levelCost: number }

export type RecursionTree = { levels: Level[]; leaves: { nodes: number; cost: number }; depth: number; total: number }

// Niveles del árbol de recursión de tamaño n: el nivel i tiene a^i subproblemas de tamaño n/b^i. Los niveles
// internos (0 a depth−1) cuestan f(tamaño) cada nodo; el último, las hojas, T(1) = 1 cada una.
export function recursionTree(r: Recurrence, n: number): RecursionTree {
  const levels: Level[] = []
  let nodes = 1
  let size = n
  let level = 0
  while (size > 1 + 1e-12) {
    const nodeCost = nonRecursiveCost(r, size)
    levels.push({ level, nodes, size, nodeCost, levelCost: nodes * nodeCost })
    nodes *= r.a
    size /= r.b
    level++
  }
  return { levels, leaves: { nodes, cost: nodes }, depth: level, total: levels.reduce((sum, item) => sum + item.levelCost, 0) + nodes }
}

// Órdenes de crecimiento habituales, para compararlos en el mismo gráfico.
export const GROWTH_CURVES: { id: string; label: string; tex: string; fn: (n: number) => number }[] = [
  { id: "log", label: "log n", tex: "\\log n", fn: (n) => Math.log2(n) },
  { id: "n", label: "n", tex: "n", fn: (n) => n },
  { id: "nlog", label: "n log n", tex: "n\\log n", fn: (n) => n * Math.log2(n) },
  { id: "n2", label: "n²", tex: "n^2", fn: (n) => n * n },
  { id: "n3", label: "n³", tex: "n^3", fn: (n) => n ** 3 },
  { id: "2n", label: "2ⁿ", tex: "2^n", fn: (n) => 2 ** n },
]
