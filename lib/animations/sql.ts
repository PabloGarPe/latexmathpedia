// Cálculos de las animaciones de Bases de Datos (#688): emparejar filas y lo que hace cada cláusula de una consulta.
// Las tablas son las de los apuntes; los tests contrastan los resultados con SQLite.

// --- JOIN -----------------------------------------------------------------------------------------------------------

export type Seller = { name: string; earned: number; id: string }
export type Buyer = { spent: number; id: string }
export const SELLERS: Seller[] = [
  { name: "Luis", earned: 1000, id: "1A" },
  { name: "María", earned: 1200, id: "3B" },
  { name: "Pedro", earned: 4300, id: "7A" },
]
export const BUYERS: Buyer[] = [
  { spent: 100, id: "3B" },
  { spent: 320, id: "2B" },
  { spent: 1080, id: "1A" },
]

export const CONDITIONS = [
  { value: "cross", text: "Sin condición", sql: "CROSS JOIN compradores c", fits: () => true, check: () => "vale" },
  { value: "id", text: "v.id = c.id", sql: "JOIN compradores c ON v.id = c.id", fits: (v: Seller, c: Buyer) => v.id === c.id, check: (v: Seller, c: Buyer) => `${v.id} = ${c.id}` },
  { value: "more", text: "v.obtenido > c.gastado", sql: "JOIN compradores c ON v.obtenido > c.gastado", fits: (v: Seller, c: Buyer) => v.earned > c.spent, check: (v: Seller, c: Buyer) => `${v.earned} > ${c.spent}` },
] as const
export type ConditionId = (typeof CONDITIONS)[number]["value"]

export type JoinKind = "INNER" | "LEFT" | "RIGHT" | "FULL"
export const JOIN_KINDS: JoinKind[] = ["INNER", "LEFT", "RIGHT", "FULL"]
// Índices de las filas que se juntan; `null` es el lado que se rellena con NULL.
export type JoinedRow = { left: number | null; right: number | null }
export type JoinStep = JoinedRow & { fits: boolean; added: boolean }

// Cada vendedor mira a todos los compradores. Los que se quedan solos tienen su propio paso en todos los tipos: así el
// mismo paso se puede comparar entre ellos.
export function joinSteps(kind: JoinKind): JoinStep[] {
  const steps: JoinStep[] = []
  const matched = new Set<number>()
  SELLERS.forEach((seller, left) => {
    let alone = true
    BUYERS.forEach((buyer, right) => {
      const fits = seller.id === buyer.id
      if (fits) {
        alone = false
        matched.add(right)
      }
      steps.push({ left, right, fits, added: fits })
    })
    if (alone) steps.push({ left, right: null, fits: false, added: kind === "LEFT" || kind === "FULL" })
  })
  BUYERS.forEach((_, right) => {
    if (!matched.has(right)) steps.push({ left: null, right, fits: false, added: kind === "RIGHT" || kind === "FULL" })
  })
  return steps
}

export const joined = (kind: JoinKind, upTo = Infinity): JoinedRow[] =>
  joinSteps(kind)
    .filter((step, i) => step.added && i <= upTo)
    .map(({ left, right }) => ({ left, right }))

// --- Varias filas que casan con la misma ----------------------------------------------------------------------------

export const PURCHASES = [
  [600, 300, 180],
  [100, 40, 75],
]
export type FannedRow = { seller: number; spent: number | null; repeated: boolean }
export const fanOut = (counts: number[], kind: "INNER" | "LEFT"): FannedRow[] =>
  counts.flatMap((count, seller): FannedRow[] =>
    count === 0
      ? kind === "LEFT" ? [{ seller, spent: null, repeated: false }] : []
      : PURCHASES[seller].slice(0, count).map((spent, i) => ({ seller, spent, repeated: i > 0 })),
  )
export const earnedSum = (rows: { seller: number }[]) => rows.reduce((total, row) => total + SELLERS[row.seller].earned, 0)

// --- El filtro, en el ON o en el WHERE -------------------------------------------------------------------------------

export type FilteredRow = { seller: number; spent: number | null; kept: boolean }
export const filterInOn = (limit: number): FilteredRow[] =>
  SELLERS.map((seller, i) => ({ seller: i, spent: BUYERS.find((buyer) => buyer.id === seller.id && buyer.spent > limit)?.spent ?? null, kept: true }))
export const filterInWhere = (limit: number): FilteredRow[] =>
  SELLERS.map((seller, i) => {
    const spent = BUYERS.find((buyer) => buyer.id === seller.id)?.spent ?? null
    return { seller: i, spent, kept: spent !== null && spent > limit }
  })

// --- Una consulta por dentro -----------------------------------------------------------------------------------------

export type Employee = { name: string; salary: number; dept: string; age: number }
export const EMPLOYEES: Employee[] = [
  { name: "Luis", salary: 1000, dept: "Ventas", age: 30 },
  { name: "María", salary: 3000, dept: "Ventas", age: 25 },
  { name: "Inés", salary: 2500, dept: "Web", age: 25 },
  { name: "Saúl", salary: 1700, dept: "Marketing", age: 25 },
  { name: "Ramiro", salary: 2000, dept: "Ventas", age: 20 },
  { name: "Pedro", salary: 2000, dept: "Web", age: 30 },
  { name: "Laura", salary: 2500, dept: "Marketing", age: 25 },
  { name: "Paula", salary: 1890, dept: "Web", age: 20 },
]

export type Group = { key: string; members: number[] }
export function groupBy(rows: number[], key: (employee: Employee) => string | number): Group[] {
  const groups = new Map<string, number[]>()
  for (const i of rows) {
    const name = String(key(EMPLOYEES[i]))
    groups.set(name, [...(groups.get(name) ?? []), i])
  }
  return [...groups].map(([name, members]) => ({ key: name, members }))
}

export const AGGREGATES = [
  { value: "COUNT", text: "COUNT(nombre)" },
  { value: "SUM", text: "SUM(salario)" },
  { value: "AVG", text: "AVG(salario)" },
  { value: "MAX", text: "MAX(salario)" },
] as const
export type Aggregate = (typeof AGGREGATES)[number]["value"]
export function aggregate(fn: Aggregate, members: number[]) {
  const salaries = members.map((i) => EMPLOYEES[i].salary)
  const sum = salaries.reduce((total, salary) => total + salary, 0)
  return { COUNT: salaries.length, SUM: sum, AVG: sum / salaries.length, MAX: Math.max(...salaries) }[fn]
}

export const PIPELINE = ["FROM", "WHERE", "GROUP BY", "HAVING", "SELECT", "ORDER BY"] as const
export type PipelineGroup = Group & { average: number; kept: boolean; rank: number }
export type Pipeline = { passes: boolean[]; groups: PipelineGroup[] }
export const MIN_AVERAGE = 2000
// WHERE edad >= minAge · GROUP BY departamento · HAVING AVG(salario) > 2000 · ORDER BY media. `rank`: puesto en el
// resultado, o −1 si el grupo no llega.
export function runPipeline(minAge: number): Pipeline {
  const passes = EMPLOYEES.map((employee) => employee.age >= minAge)
  const groups = groupBy(EMPLOYEES.map((_, i) => i).filter((i) => passes[i]), (employee) => employee.dept).map((group) => {
    const average = aggregate("AVG", group.members)
    return { ...group, average, kept: average > MIN_AVERAGE }
  })
  const order = groups.filter((group) => group.kept).sort((a, b) => a.average - b.average).map((group) => group.key)
  return { passes, groups: groups.map((group) => ({ ...group, rank: order.indexOf(group.key) })) }
}

// --- WHERE o HAVING --------------------------------------------------------------------------------------------------

export type Clause = "WHERE" | "HAVING"
type Filter = { value: string; text: string; row?: (employee: Employee) => boolean; group?: (group: Group) => boolean }
// `row`: se puede decidir mirando una fila suelta. `group`: mirando el grupo entero.
export const FILTERS: Filter[] = [
  { value: "count", text: "COUNT(nombre) > 2", group: ({ members }) => members.length > 2 },
  { value: "salary", text: "salario > 1800", row: ({ salary }) => salary > 1800 },
  { value: "average", text: "AVG(salario) > 2000", group: ({ members }) => aggregate("AVG", members) > 2000 },
  { value: "dept", text: "departamento <> 'Web'", row: ({ dept }) => dept !== "Web", group: ({ key }) => key !== "Web" },
]
export type FilterResult = { ok: true; groups: Group[] } | { ok: false; code: string }
export function runFilter(filter: Filter, clause: Clause): FilterResult {
  const all = EMPLOYEES.map((_, i) => i)
  const dept = (employee: Employee) => employee.dept
  if (clause === "WHERE") return filter.row ? { ok: true, groups: groupBy(all.filter((i) => filter.row!(EMPLOYEES[i])), dept) } : { ok: false, code: "ORA-00934" }
  return filter.group ? { ok: true, groups: groupBy(all, dept).filter(filter.group) } : { ok: false, code: "ORA-00979" }
}

// --- EXISTS ----------------------------------------------------------------------------------------------------------

export const CITIES = ["Madrid", "Barcelona", "Valladolid"]
export const PEOPLE = [
  { name: "Luis", city: "Madrid", age: 30 },
  { name: "María", city: "Barcelona", age: 25 },
  { name: "Pedro", city: "Barcelona", age: 40 },
  { name: "Laura", city: "Valladolid", age: 35 },
]
export type ExistsStep = { city: number; person: number; sameCity: boolean; older: boolean; hit: boolean; done: boolean }
// Por cada ciudad se recorren las personas, y se para en la primera que cumple todo.
export function existsSteps(age: number): ExistsStep[] {
  return CITIES.flatMap((name, city) => {
    const steps: ExistsStep[] = []
    for (const [person, { city: home, age: years }] of PEOPLE.entries()) {
      const [sameCity, older] = [home === name, years > age]
      const hit = sameCity && older
      steps.push({ city, person, sameCity, older, hit, done: hit || person === PEOPLE.length - 1 })
      if (hit) break
    }
    return steps
  })
}
// Lo que se sabe de cada ciudad al llegar a un paso: si hay alguien, si no, o todavía nada.
export const existsVerdicts = (steps: ExistsStep[], upTo: number) =>
  CITIES.map((_, city) => {
    const end = steps.findIndex((step) => step.city === city && step.done)
    return end <= upTo ? steps[end].hit : null
  })
