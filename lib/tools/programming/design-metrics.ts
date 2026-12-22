// Métricas de diseño (Diseño del Software, principios SOLID): acoplamiento aferente y eferente, inestabilidad, abstracción y distancia a la
// secuencia principal de Martin, ciclos de dependencias (ADP), dependencias hacia lo menos estable (SDP) y cohesión LCOM de una clase.
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type Module = { name: string; abstract: number; total: number; deps: string[] }

export const MAX_MODULES = 20

export function parseModules(text: string): Parsed<Module[]> {
  const modules: Module[] = []
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\/\/.*$/, "").trim()
    if (!line) continue
    const m = /^([A-Za-z_][\w.]*)\s*(?:\[\s*(\d+)\s*\/\s*(\d+)\s*\])?\s*(?:->|:)?\s*(.*)$/.exec(line)
    if (!m) return { ok: false, error: `«${line}» no es «módulo [abstractas/total] -> dependencias».` }
    const abstract = m[2] ? Number(m[2]) : 0
    const total = m[3] ? Number(m[3]) : 0
    if (abstract > total) return { ok: false, error: `${m[1]}: no puede haber más clases abstractas (${abstract}) que clases (${total}).` }
    modules.push({ name: m[1], abstract, total, deps: m[4].split(/[\s,;]+/).filter(Boolean) })
  }
  if (modules.length < 2 || modules.length > MAX_MODULES) return { ok: false, error: `Escribe entre 2 y ${MAX_MODULES} módulos.` }
  const names = new Set(modules.map((x) => x.name))
  if (names.size !== modules.length) return { ok: false, error: "Los nombres de módulo deben ser distintos." }
  for (const x of modules) {
    const bad = x.deps.find((d) => !names.has(d))
    if (bad) return { ok: false, error: `${x.name} depende de «${bad}», que no está definido.` }
    x.deps = [...new Set(x.deps.filter((d) => d !== x.name))]
  }
  return { ok: true, value: modules }
}

export type Metrics = { name: string; ca: number; ce: number; instability: number; abstractness: number | null; distance: number | null; zone: string }

export type DesignReport = {
  metrics: Metrics[]
  cycles: string[][]
  // Dependencias de un módulo más estable hacia uno menos estable… al revés: «a → b» con I(b) > I(a) las cumple el SDP; estas son las que lo violan.
  sdpViolations: { from: string; to: string }[]
}

const round = (x: number) => Math.round(x * 1e6) / 1e6

export function analyse(modules: Module[]): DesignReport {
  const index = new Map(modules.map((m, i) => [m.name, i]))
  const ca = modules.map(() => 0)
  for (const m of modules) for (const d of m.deps) ca[index.get(d)!]++
  const metrics: Metrics[] = modules.map((m, i) => {
    const ce = m.deps.length
    const instability = ca[i] + ce === 0 ? 0 : ce / (ca[i] + ce)
    const abstractness = m.total > 0 ? m.abstract / m.total : null
    const distance = abstractness === null ? null : Math.abs(abstractness + instability - 1)
    const zone = abstractness === null ? "sin clases" : instability < 0.25 && abstractness < 0.25 ? "zona de dolor (estable y concreto)" : instability > 0.75 && abstractness > 0.75 ? "zona de inutilidad (inestable y abstracto)" : distance! <= 0.25 ? "cerca de la secuencia principal" : "lejos de la secuencia principal"
    return { name: m.name, ca: ca[i], ce, instability: round(instability), abstractness: abstractness === null ? null : round(abstractness), distance: distance === null ? null : round(distance), zone }
  })
  const instabilityOf = new Map(metrics.map((x) => [x.name, x.instability]))
  const sdpViolations = modules.flatMap((m) => m.deps.filter((d) => instabilityOf.get(d)! > instabilityOf.get(m.name)!).map((d) => ({ from: m.name, to: d })))
  return { metrics, cycles: cycles(modules), sdpViolations }
}

// Componentes fuertemente conexos con más de un módulo (cada uno es un ciclo de dependencias).
export function cycles(modules: Module[]): string[][] {
  const adj = new Map(modules.map((m) => [m.name, m.deps]))
  const reach = (start: string) => {
    const seen = new Set<string>()
    const stack = [...adj.get(start)!]
    while (stack.length) {
      const v = stack.pop()!
      if (seen.has(v)) continue
      seen.add(v)
      stack.push(...adj.get(v)!)
    }
    return seen
  }
  const reachable = new Map(modules.map((m) => [m.name, reach(m.name)]))
  const done = new Set<string>()
  const out: string[][] = []
  for (const m of modules) {
    if (done.has(m.name) || !reachable.get(m.name)!.has(m.name)) continue
    const group = modules.map((x) => x.name).filter((n) => n === m.name || (reachable.get(m.name)!.has(n) && reachable.get(n)!.has(m.name)))
    group.forEach((g) => done.add(g))
    out.push(group)
  }
  return out
}

// ---------------------------------------------------------------------------------------------------------------
// Cohesión de una clase

export type ClassMethod = { name: string; attributes: string[] }

export function parseClass(text: string): Parsed<ClassMethod[]> {
  const methods: ClassMethod[] = []
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\/\/.*$/, "").trim()
    if (!line) continue
    const m = /^([A-Za-z_]\w*(?:\(\))?)\s*:\s*(.*)$/.exec(line)
    if (!m) return { ok: false, error: `«${line}» no es «método: atributos».` }
    methods.push({ name: m[1].replace("()", ""), attributes: [...new Set(m[2].split(/[\s,;]+/).filter(Boolean))] })
  }
  if (methods.length < 2 || methods.length > 20) return { ok: false, error: "Escribe entre 2 y 20 métodos." }
  if (new Set(methods.map((x) => x.name)).size !== methods.length) return { ok: false, error: "Los métodos deben tener nombres distintos." }
  return { ok: true, value: methods }
}

export type Cohesion = {
  methods: number
  attributes: string[]
  disjointPairs: number
  sharingPairs: number
  lcom1: number
  lcom4: number
  components: string[][]
  lcomHS: number | null
}

export function cohesion(methods: ClassMethod[]): Cohesion {
  const attributes = [...new Set(methods.flatMap((m) => m.attributes))]
  let disjoint = 0
  let sharing = 0
  for (let i = 0; i < methods.length; i++)
    for (let j = i + 1; j < methods.length; j++) {
      if (methods[i].attributes.some((a) => methods[j].attributes.includes(a))) sharing++
      else disjoint++
    }
  // Componentes conexas del grafo método — atributo.
  const parent = methods.map((_, i) => i)
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])))
  for (const a of attributes) {
    const users = methods.flatMap((m, i) => (m.attributes.includes(a) ? [i] : []))
    for (const u of users.slice(1)) parent[find(u)] = find(users[0])
  }
  const groups = new Map<number, string[]>()
  methods.forEach((m, i) => groups.set(find(i), [...(groups.get(find(i)) ?? []), m.name]))
  const m = methods.length
  const sum = attributes.reduce((s, a) => s + methods.filter((x) => x.attributes.includes(a)).length, 0)
  const lcomHS = attributes.length === 0 ? null : (m - sum / attributes.length) / (m - 1)
  return { methods: m, attributes, disjointPairs: disjoint, sharingPairs: sharing, lcom1: Math.max(disjoint - sharing, 0), lcom4: groups.size, components: [...groups.values()], lcomHS: lcomHS === null ? null : round(lcomHS) }
}
