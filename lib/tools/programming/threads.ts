// Hilos que incrementan un contador compartido (Metodología de la Programación, tema 8): `x++` se parte en LEER y
// ESCRIBIR, y se enumeran todos los intercalados posibles con programación dinámica. Sin `synchronized` se pierden
// actualizaciones; con él cada incremento es indivisible y solo hay un resultado.
export type Op = { thread: number; kind: "leer" | "escribir"; step: number }

export type Interleavings = {
  // Valor final → número de intercalados que lo producen.
  outcomes: Map<number, bigint>
  total: bigint
  // Un intercalado que da el valor mínimo posible, con el estado tras cada paso.
  witness: { op: Op; shared: number; local: (number | null)[] }[]
  min: number
  max: number
}

export const MAX_THREADS = 4
export const MAX_INCREMENTS = 4

export function interleavings(threads: number, increments: number): Interleavings {
  const stepsPerThread = increments * 2
  type State = { pcs: number[]; x: number; tmp: (number | null)[] }
  const key = (s: State) => `${s.pcs.join(",")}|${s.x}|${s.tmp.map((t) => (t === null ? "_" : t)).join(",")}`
  const memo = new Map<string, Map<number, bigint>>()
  const best = new Map<string, { value: number; next: number | null }>()

  const advance = (s: State, t: number): State => {
    const pcs = [...s.pcs]
    const tmp = [...s.tmp]
    let x = s.x
    if (s.pcs[t] % 2 === 0) tmp[t] = x
    else {
      x = (tmp[t] as number) + 1
      tmp[t] = null
    }
    pcs[t]++
    return { pcs, x, tmp }
  }

  const solve = (s: State): Map<number, bigint> => {
    const k = key(s)
    const cached = memo.get(k)
    if (cached) return cached
    const result = new Map<number, bigint>()
    let done = true
    let bestValue = Infinity
    let bestThread: number | null = null
    for (let t = 0; t < threads; t++) {
      if (s.pcs[t] >= stepsPerThread) continue
      done = false
      const sub = solve(advance(s, t))
      for (const [v, c] of sub) result.set(v, (result.get(v) ?? BigInt(0)) + c)
      const subBest = best.get(key(advance(s, t)))!.value
      if (subBest < bestValue) (bestValue = subBest, (bestThread = t))
    }
    if (done) {
      result.set(s.x, BigInt(1))
      best.set(k, { value: s.x, next: null })
    } else best.set(k, { value: bestValue, next: bestThread })
    memo.set(k, result)
    return result
  }

  const start: State = { pcs: new Array(threads).fill(0), x: 0, tmp: new Array(threads).fill(null) }
  const outcomes = solve(start)
  const witness: Interleavings["witness"] = []
  let s = start
  for (;;) {
    const next = best.get(key(s))!.next
    if (next === null) break
    const op: Op = { thread: next, kind: s.pcs[next] % 2 === 0 ? "leer" : "escribir", step: Math.floor(s.pcs[next] / 2) + 1 }
    s = advance(s, next)
    witness.push({ op, shared: s.x, local: [...s.tmp] })
  }
  const values = [...outcomes.keys()].sort((a, b) => a - b)
  const total = [...outcomes.values()].reduce((a, b) => a + b, BigInt(0))
  return { outcomes, total, witness, min: values[0], max: values[values.length - 1] }
}
