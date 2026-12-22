// Map/Reduce (Repositorios de la Información, Tema 10): map emite pares (clave, valor) por cada registro, la fase shuffle los agrupa por clave y
// reduce combina los valores de cada clave. Se simula con M mapeadores (registros repartidos por turnos) y un combinador opcional.
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }
export type Job = "wordcount" | "sum" | "max" | "average" | "index"
export type Pair = { key: string; value: number }
export const MAX_LINES = 200

const wordsOf = (line: string) => line.toLowerCase().normalize("NFC").match(/[\p{L}\p{N}]+/gu) ?? []

export type MapOutput = { mapper: number; record: string; pairs: { key: string; value: number | string }[] }

export function mapPhase(lines: string[], job: Job, mappers: number): Parsed<MapOutput[]> {
  const out: MapOutput[] = []
  for (const [i, line] of lines.entries()) {
    const mapper = (i % mappers) + 1
    if (job === "wordcount") out.push({ mapper, record: line, pairs: wordsOf(line).map((key) => ({ key, value: 1 })) })
    else if (job === "index") out.push({ mapper, record: line, pairs: [...new Set(wordsOf(line))].map((key) => ({ key, value: `L${i + 1}` })) })
    else {
      const m = /^\s*(\S+)\s+(-?\d+(?:[.,]\d+)?)\s*$/.exec(line)
      if (!m) return { ok: false, error: `«${line.slice(0, 30)}» no es «clave valor».` }
      out.push({ mapper, record: line, pairs: [{ key: m[1], value: Number(m[2].replace(",", ".")) }] })
    }
  }
  return { ok: true, value: out }
}

export const reducers: Record<Exclude<Job, "index">, (values: number[]) => number> = {
  wordcount: (v) => v.reduce((a, b) => a + b, 0),
  sum: (v) => v.reduce((a, b) => a + b, 0),
  max: (v) => Math.max(...v),
  average: (v) => v.reduce((a, b) => a + b, 0) / v.length,
}

export type Shuffled = { key: string; values: (number | string)[]; reducer: number }

export function shuffle(map: MapOutput[], reducersCount: number): Shuffled[] {
  const groups = new Map<string, (number | string)[]>()
  for (const m of map) for (const p of m.pairs) groups.set(p.key, [...(groups.get(p.key) ?? []), p.value])
  const keys = [...groups.keys()].sort((a, b) => a.localeCompare(b, "es"))
  return keys.map((key, i) => ({ key, values: groups.get(key)!, reducer: (i % reducersCount) + 1 }))
}

export type Reduced = { key: string; value: number | string }

export function reducePhase(groups: Shuffled[], job: Job): Reduced[] {
  if (job === "index") return groups.map((g) => ({ key: g.key, value: [...new Set(g.values as string[])].join(", ") }))
  return groups.map((g) => ({ key: g.key, value: reducers[job](g.values as number[]) }))
}

// Combinador: reduce localmente en cada mapeador antes del shuffle (solo para operaciones asociativas y conmutativas: no vale para la media).
export function combinable(job: Job) {
  return job === "wordcount" || job === "sum" || job === "max"
}
export function combine(map: MapOutput[], job: Job): MapOutput[] {
  if (!combinable(job)) return map
  return map.map((m) => {
    const groups = new Map<string, number[]>()
    for (const p of m.pairs) groups.set(p.key, [...(groups.get(p.key) ?? []), p.value as number])
    return { ...m, pairs: [...groups.entries()].map(([key, values]) => ({ key, value: reducers[job as "sum"](values) })) }
  })
}

export function runJob(lines: string[], job: Job, mappers: number, reducersCount: number, useCombiner: boolean) {
  const mapped = mapPhase(lines, job, mappers)
  if (!mapped.ok) return mapped
  const afterMap = useCombiner ? combine(mapped.value, job) : mapped.value
  const groups = shuffle(afterMap, reducersCount)
  const emitted = mapped.value.reduce((a, m) => a + m.pairs.length, 0)
  const shipped = afterMap.reduce((a, m) => a + m.pairs.length, 0)
  return { ok: true as const, value: { mapped: mapped.value, afterMap, groups, result: reducePhase(groups, job), emitted, shipped } }
}
