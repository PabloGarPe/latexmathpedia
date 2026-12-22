// Programación dinámica (Algoritmia, bloque 2): mochila 0/1, subsecuencia común más larga, distancia de edición, cambio de monedas
// y producto encadenado de matrices. Cada función devuelve la tabla completa y la recuperación de los objetos (el camino de vuelta por
// el principio de optimalidad de Bellman).
export const MAX_CAPACITY = 300
export const INF = Number.POSITIVE_INFINITY

export type Knapsack = { table: number[][]; best: number; chosen: number[]; weight: number }

export function knapsack01(weights: number[], values: number[], capacity: number): Knapsack {
  const n = weights.length
  const table = Array.from({ length: n + 1 }, () => new Array<number>(capacity + 1).fill(0))
  for (let i = 1; i <= n; i++) {
    for (let w = 0; w <= capacity; w++) {
      table[i][w] = table[i - 1][w]
      if (weights[i - 1] <= w) table[i][w] = Math.max(table[i][w], table[i - 1][w - weights[i - 1]] + values[i - 1])
    }
  }
  const chosen: number[] = []
  let w = capacity
  for (let i = n; i >= 1; i--) {
    if (table[i][w] !== table[i - 1][w]) {
      chosen.push(i - 1)
      w -= weights[i - 1]
    }
  }
  chosen.reverse()
  return { table, best: table[n][capacity], chosen, weight: chosen.reduce((s, i) => s + weights[i], 0) }
}

export type Lcs = { table: number[][]; length: number; sequence: string; path: [number, number][] }

export function lcs(a: string, b: string): Lcs {
  const t = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) t[i][j] = a[i - 1] === b[j - 1] ? t[i - 1][j - 1] + 1 : Math.max(t[i - 1][j], t[i][j - 1])
  let i = a.length
  let j = b.length
  let sequence = ""
  const path: [number, number][] = []
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) (sequence = a[i - 1] + sequence, path.push([i, j]), i--, j--)
    else if (t[i - 1][j] >= t[i][j - 1]) i--
    else j--
  }
  return { table: t, length: t[a.length][b.length], sequence, path }
}

export type EditOp = { op: "igual" | "sustituir" | "insertar" | "borrar"; from: string; to: string }
export type Edit = { table: number[][]; distance: number; operations: EditOp[] }

export function editDistance(a: string, b: string): Edit {
  const t = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) t[i][j] = Math.min(t[i - 1][j] + 1, t[i][j - 1] + 1, t[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  const operations: EditOp[] = []
  let i = a.length
  let j = b.length
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && t[i][j] === t[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) {
      operations.push({ op: a[i - 1] === b[j - 1] ? "igual" : "sustituir", from: a[i - 1], to: b[j - 1] })
      i--
      j--
    } else if (i > 0 && t[i][j] === t[i - 1][j] + 1) (operations.push({ op: "borrar", from: a[i - 1], to: "" }), i--)
    else (operations.push({ op: "insertar", from: "", to: b[j - 1] }), j--)
  }
  operations.reverse()
  return { table: t, distance: t[a.length][b.length], operations }
}

export type Coins = { table: number[]; count: number | null; used: number[] }

export function coinChange(coins: number[], amount: number): Coins {
  const t = new Array<number>(amount + 1).fill(INF)
  const last = new Array<number>(amount + 1).fill(-1)
  t[0] = 0
  for (let a = 1; a <= amount; a++) {
    coins.forEach((c, k) => {
      if (c <= a && t[a - c] + 1 < t[a]) (t[a] = t[a - c] + 1, (last[a] = k))
    })
  }
  const used: number[] = []
  if (t[amount] !== INF) for (let a = amount; a > 0; a -= coins[last[a]]) used.push(coins[last[a]])
  return { table: t, count: t[amount] === INF ? null : t[amount], used }
}

export type Chain = { cost: number[][]; split: number[][]; best: number; parenthesization: string }

// dims: una lista de n + 1 dimensiones para n matrices A₁…Aₙ, con Aᵢ de tamaño dims[i−1] × dims[i].
export function matrixChain(dims: number[]): Chain {
  const n = dims.length - 1
  const m = Array.from({ length: n + 1 }, () => new Array<number>(n + 1).fill(0))
  const s = Array.from({ length: n + 1 }, () => new Array<number>(n + 1).fill(0))
  for (let len = 2; len <= n; len++) {
    for (let i = 1; i + len - 1 <= n; i++) {
      const j = i + len - 1
      m[i][j] = INF
      for (let k = i; k < j; k++) {
        const q = m[i][k] + m[k + 1][j] + dims[i - 1] * dims[k] * dims[j]
        if (q < m[i][j]) (m[i][j] = q, (s[i][j] = k))
      }
    }
  }
  const paren = (i: number, j: number): string => (i === j ? `A${i}` : `(${paren(i, s[i][j])} ${paren(s[i][j] + 1, j)})`)
  return { cost: m, split: s, best: m[1][n], parenthesization: n === 0 ? "" : paren(1, n) }
}
