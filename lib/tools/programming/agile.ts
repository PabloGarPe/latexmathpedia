// Planificación ágil (Ingeniería del Proceso Software, SCRUM): reparto de un backlog priorizado en sprints según la velocidad, tamaño
// recomendado de una historia (entre 1/10 y 1/6 de la velocidad), previsión de sprints a partir de la velocidad histórica y burndown.
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type Story = { name: string; points: number; epic: string }

export const MAX_STORIES = 60

// Una historia por línea, en orden de prioridad: «nombre: puntos» o «nombre: puntos [épica]».
export function parseBacklog(text: string): Parsed<Story[]> {
  const stories: Story[] = []
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\/\/.*$/, "").trim()
    if (!line) continue
    const m = /^(.+?)\s*[:|]\s*(\d+(?:[.,]\d+)?)\s*(?:pts?|puntos?)?\s*(?:\[(.*)\])?$/i.exec(line)
    if (!m) return { ok: false, error: `«${line}» no es «historia: puntos».` }
    const points = Number(m[2].replace(",", "."))
    if (!(points > 0)) return { ok: false, error: `«${m[1]}» necesita más de 0 puntos.` }
    stories.push({ name: m[1].trim(), points, epic: (m[3] ?? "").trim() })
  }
  if (stories.length === 0 || stories.length > MAX_STORIES) return { ok: false, error: `Escribe entre 1 y ${MAX_STORIES} historias.` }
  return { ok: true, value: stories }
}

export type Sizing = "demasiado grande" | "grande" | "adecuada" | "muy pequeña"

// Tamaño recomendado: de 1/10 a 1/6 de la velocidad. Más de la velocidad no cabe en un sprint.
export function sizing(points: number, velocity: number): Sizing {
  if (points > velocity / 6) return points > velocity ? "demasiado grande" : "grande"
  return points < velocity / 10 ? "muy pequeña" : "adecuada"
}

export type Sprint = { number: number; stories: Story[]; points: number }

export type Plan = { sprints: Sprint[]; unfit: Story[]; total: number }

// Rellena cada sprint en orden de prioridad sin saltarse historias (`skip` permite rellenar huecos con otras más pequeñas).
export function planSprints(stories: Story[], velocity: number, skip = false): Plan {
  const sprints: Sprint[] = []
  const unfit = stories.filter((s) => s.points > velocity)
  let pending = stories.filter((s) => s.points <= velocity)
  while (pending.length) {
    const sprint: Sprint = { number: sprints.length + 1, stories: [], points: 0 }
    const rest: Story[] = []
    let closed = false
    for (const s of pending) {
      if (!closed && sprint.points + s.points <= velocity) (sprint.stories.push(s), (sprint.points += s.points))
      else {
        if (!skip) closed = true
        rest.push(s)
      }
    }
    sprints.push(sprint)
    pending = rest
  }
  return { sprints, unfit, total: stories.reduce((a, s) => a + s.points, 0) }
}

export type Forecast = { mean: number; min: number; max: number; deviation: number; remaining: number; optimistic: number; probable: number; pessimistic: number }

export function forecast(history: number[], remaining: number): Forecast {
  const mean = history.reduce((a, b) => a + b, 0) / history.length
  const min = Math.min(...history)
  const max = Math.max(...history)
  const deviation = Math.sqrt(history.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, history.length - 1))
  const sprints = (v: number) => Math.ceil(remaining / v - 1e-9)
  return { mean, min, max, deviation, remaining, optimistic: sprints(max), probable: sprints(mean), pessimistic: sprints(min) }
}

// Línea ideal del burndown: de `total` puntos a 0 en `days` días.
export const idealBurndown = (total: number, days: number): number[] => Array.from({ length: days + 1 }, (_, d) => total - (total * d) / days)

export function parseNumbers(text: string): Parsed<number[]> {
  const values: number[] = []
  for (const token of text.split(/[\s;]+/).filter(Boolean)) {
    const v = Number(token.replace(",", "."))
    if (!Number.isFinite(v) || v < 0) return { ok: false, error: `«${token}» no es un número válido.` }
    values.push(v)
  }
  return { ok: true, value: values }
}
