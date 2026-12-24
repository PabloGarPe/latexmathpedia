"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { aggregate, AGGREGATES, CITIES, EMPLOYEES, existsSteps, existsVerdicts, FILTERS, groupBy, MIN_AVERAGE, PEOPLE, PIPELINE, runFilter, runPipeline, type Aggregate, type Clause } from "@/lib/animations/sql"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Caption, Head, Row, Sql, SqlText, type Tone } from "./bd-parts"
import { Choices, ease, TimeControl, useClock } from "./plot"

// Un color por departamento, solo para seguir las filas con la vista.
const DEPT: Record<string, string> = {
  Ventas: "border-sky-500/60 bg-sky-500/15",
  Web: "border-violet-500/60 bg-violet-500/15",
  Marketing: "border-amber-500/60 bg-amber-500/20",
}
const MOVE = "absolute inset-x-0 top-0 transition-[transform,opacity] duration-700 ease-in-out motion-reduce:transition-none"
const CELL = "truncate rounded-sm px-1 transition-colors duration-300"

const ROW = 27
const LABEL = 24
const AGES = [20, 25, 30].map((value) => ({ value, text: `edad >= ${value}` }))
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

// La consulta escrita a un lado y la tabla que va cambiando al otro, en el orden en que se ejecuta.
export function QueryPipeline() {
  const [age, setAge] = useState(25)
  const [step, setStep] = useState(2)
  const { passes, groups } = runPipeline(age)
  const kept = groups.filter((group) => group.kept)
  const alive = passes.filter(Boolean).length
  const lines = [
    { text: "SELECT departamento,", at: 4 },
    { text: "  AVG(salario) AS media", at: 4, rest: true },
    { text: "FROM empleados", at: 0 },
    { text: `WHERE edad >= ${age}`, at: 1 },
    { text: "GROUP BY departamento", at: 2 },
    { text: `HAVING AVG(salario) > ${MIN_AVERAGE}`, at: 3 },
    { text: "ORDER BY media", at: 5 },
  ]
  // Altura de cada grupo y de cada una de sus filas cuando ya están amontonadas.
  const tops = new Map<string, number>()
  const rowTop = new Map<number, number>()
  let y = 0
  for (const group of groups) {
    tops.set(group.key, y)
    y += LABEL
    for (const member of group.members) {
      rowTop.set(member, y)
      y += ROW
    }
  }
  const finalTop = (key: string) => (step >= 5 ? groups.find((group) => group.key === key)!.rank : Math.max(kept.findIndex((group) => group.key === key), 0)) * 36
  return (
    <AnimationFrame title="La consulta, en el orden en que se ejecuta">
      <Choices label="Condición del WHERE" options={AGES} value={age} onChange={setAge} />
      <div className="@container">
        <div className="grid gap-3 @xl:grid-cols-[15rem_minmax(0,1fr)]">
          <div className="self-start rounded-lg border bg-muted/40 p-1.5 font-mono text-xs leading-6">
            {lines.map((line) => (
              <div key={line.text} className={cn("flex items-center gap-2 rounded px-1.5 transition-colors duration-300", line.at === step ? "bg-orange-500/20" : line.at > step && "opacity-50")}>
                <span className={cn("grid size-4 shrink-0 place-items-center rounded-full text-[0.65rem] leading-none font-semibold", line.rest && "invisible", line.at <= step ? "bg-orange-600 text-white" : "border")}>{line.at + 1}</span>
                <SqlText>{line.text}</SqlText>
              </div>
            ))}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="grid">
              <Head columns={["nombre", "salario", "depto.", "edad"]} className={cn("col-start-1 row-start-1 transition-opacity duration-500", step >= 4 && "opacity-0")} />
              <Head columns={["departamento", "media"]} className={cn("col-start-1 row-start-1 transition-opacity duration-500", step < 4 && "opacity-0")} />
            </div>
            <div className="relative" style={{ height: EMPLOYEES.length * ROW + 3 * LABEL }}>
              {EMPLOYEES.map((employee, i) => {
                const group = groups.find((other) => other.members.includes(i))
                const gone = step >= 2 && !passes[i]
                const top = step < 2 || !group ? i * ROW : step < 4 ? rowTop.get(i)! : group.kept ? finalTop(group.key) : rowTop.get(i)!
                const failed = (step === 1 && !passes[i]) || (step === 3 && group && !group.kept)
                return (
                  <div key={employee.name} aria-hidden={gone || step >= 4} className={MOVE} style={{ transform: `translateY(${top}px)`, opacity: gone || step >= 4 ? 0 : failed ? 0.45 : 1 }}>
                    <div className={cn("grid h-6 grid-cols-4 items-center rounded border text-center text-xs tabular-nums", DEPT[employee.dept], failed && "line-through")}>
                      <span className={CELL}>{employee.name}</span>
                      <span className={cn(CELL, step === 3 && "font-bold")}>{employee.salary}</span>
                      <span className={cn(CELL, step === 2 && "font-bold")}>{employee.dept}</span>
                      <span className={cn(CELL, step === 1 && "font-bold")}>{employee.age}</span>
                    </div>
                  </div>
                )
              })}
              {groups.map((group) => (
                <div key={`label-${group.key}`} aria-hidden={step !== 2 && step !== 3} className={MOVE} style={{ transform: `translateY(${tops.get(group.key)}px)`, opacity: step === 2 || step === 3 ? 1 : 0 }}>
                  <div className="flex h-6 items-center justify-between gap-2 px-1 text-xs">
                    <strong>{group.key}</strong>
                    <span className={cn("tabular-nums transition-opacity duration-300", step < 3 && "opacity-0", group.kept ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>AVG = {group.average} {group.kept ? "✓" : "✗"}</span>
                  </div>
                </div>
              ))}
              {kept.map((group) => (
                <div key={`row-${group.key}`} aria-hidden={step < 4} className={MOVE} style={{ transform: `translateY(${finalTop(group.key)}px)`, opacity: step >= 4 ? 1 : 0 }}>
                  <div className={cn("grid h-8 grid-cols-2 items-center rounded border-2 text-center text-sm font-medium tabular-nums", DEPT[group.key])}>
                    <span>{group.key}</span>
                    <span>{group.average}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Stepper count={PIPELINE.length} index={step} onChange={setStep} intervalMs={2200} firstNumber={1} />
      <StepNotes
        index={step}
        steps={[
          { title: "1. FROM: de dónde salen las filas", note: `Se empieza por aquí, aunque esté escrito en medio. Hay ${EMPLOYEES.length} filas, y si hubiera un JOIN se haría ahora.` },
          { title: "2. WHERE: fila a fila", note: `Cada fila se juzga sola, con sus propios datos. Pasan ${alive} de ${EMPLOYEES.length}.` },
          { title: "3. GROUP BY: se amontonan", note: `Las filas con el mismo departamento van juntas. Salen ${plural(groups.length, "grupo", "grupos")}, y solo ahora tiene sentido hablar de su media.` },
          { title: "4. HAVING: grupo a grupo", note: kept.length ? `Es otro filtro, pero mira montones. ${plural(kept.length, "grupo pasa", "grupos pasan")} de ${groups.length}.` : "Es otro filtro, pero mira montones. Esta vez no pasa ninguno: el resultado saldrá vacío." },
          { title: "5. SELECT: cada grupo, una fila", note: "Aquí se calculan las columnas y se les pone nombre. El alias media nace en este momento." },
          { title: "6. ORDER BY: al final, se ordena", note: "Va después del SELECT, y por eso es la cláusula que puede usar el alias media con tranquilidad." },
        ]}
      />
    </AnimationFrame>
  )
}

const KEYS = [{ value: "departamento" as const, text: "GROUP BY departamento" }, { value: "edad" as const, text: "GROUP BY edad" }]
const COLORS = Object.values(DEPT)
// Las filas viajan a su montón y el montón se aplasta en una sola fila.
export function GroupSquash() {
  const [by, setBy] = useState<"departamento" | "edad">("departamento")
  const [fn, setFn] = useState<Aggregate>("COUNT")
  const clock = useClock(1, 4)
  const groups = groupBy(EMPLOYEES.map((_, i) => i), (employee) => (by === "edad" ? employee.age : employee.dept))
  const pile = ease(Math.min(clock.t / 0.5, 1))
  const squash = ease(Math.max((clock.t - 0.62) / 0.38, 0))
  const formula = AGGREGATES.find((option) => option.value === fn)!.text
  return (
    <AnimationFrame title="De ocho filas a una por grupo">
      <Choices label="Agrupar por" options={KEYS} value={by} onChange={setBy} />
      <Choices label="Función" options={AGGREGATES.map(({ value }) => ({ value, text: value }))} value={fn} onChange={setFn} />
      <Sql lines={[`SELECT ${by}, ${formula}`, "FROM empleados", `GROUP BY ${by}`]} />
      <div className="relative h-[11rem] overflow-hidden rounded-lg border bg-background">
        {groups.map((group, g) => (
          <div key={group.key} className="absolute top-1 w-1/3 px-1 text-center text-xs font-semibold sm:text-sm" style={{ left: `${(g * 100) / 3}%`, opacity: pile }}>
            {by === "edad" ? `${group.key} años` : group.key}
          </div>
        ))}
        {EMPLOYEES.map((employee, i) => {
          const g = groups.findIndex((group) => group.members.includes(i))
          const place = groups[g].members.indexOf(i)
          const left = (i % 3) + (g - (i % 3)) * pile
          const row = Math.floor(i / 3) + (place - Math.floor(i / 3)) * pile
          return (
            <div key={employee.name} className="absolute top-8 w-1/3 px-1" style={{ left: `${(left * 100) / 3}%`, transform: `translateY(${row * (1 - squash) * 34}px)`, opacity: 1 - squash }}>
              <div className={cn("flex h-7 items-center justify-center gap-1.5 rounded border text-xs tabular-nums sm:text-sm", COLORS[g])}>
                {employee.name} <strong>{employee.salary}</strong>
              </div>
            </div>
          )
        })}
        {groups.map((group, g) => (
          <div key={group.key} aria-hidden={squash === 0} className="absolute top-8 w-1/3 px-1" style={{ left: `${(g * 100) / 3}%`, opacity: squash }}>
            <div className={cn("grid h-10 place-items-center rounded border-2 font-semibold tabular-nums", COLORS[g])}>{aggregate(fn, group.members)}</div>
          </div>
        ))}
      </div>
      <TimeControl clock={clock} play="Agrupar" label={() => "Sueltas → grupos → una fila"} />
      <StepNotes
        index={squash > 0.5 ? 2 : pile > 0.5 ? 1 : 0}
        steps={[
          { title: "Ocho filas sueltas", note: "Si alguien pregunta a una de ellas cuántas hay en su grupo, no lo sabe: todavía no hay grupos. Aquí es donde trabaja WHERE." },
          { title: "Cada una en su montón", note: `${formula} ya se puede calcular, porque se sabe qué filas entran. Aquí es donde trabaja HAVING.` },
          { title: "Un montón, una fila", note: "Queda sitio para un solo valor por columna. ¿Qué nombre pondrías? No hay uno solo, y por eso SELECT nombre da error." },
        ]}
      />
    </AnimationFrame>
  )
}

const CLAUSES: { value: Clause; text: string }[] = [{ value: "WHERE", text: "En el WHERE" }, { value: "HAVING", text: "En el HAVING" }]
// Una condición y dos sitios donde ponerla: cuándo vale y qué error da cuando no.
export function WhereOrHaving() {
  const [id, setId] = useState("count")
  const [clause, setClause] = useState<Clause>("WHERE")
  const filter = FILTERS.find((option) => option.value === id)!
  const result = runFilter(filter, clause)
  const groups = result.ok ? result.groups : []
  const both = filter.row !== undefined && filter.group !== undefined
  return (
    <AnimationFrame title="¿WHERE o HAVING?">
      <Choices label="Condición" options={FILTERS} value={id} onChange={setId} />
      <Choices label="Dónde se pone" options={CLAUSES} value={clause} onChange={setClause} />
      <Sql
        lines={
          clause === "WHERE"
            ? ["SELECT departamento, COUNT(nombre)", "FROM empleados", `WHERE ${filter.text}`, "GROUP BY departamento"]
            : ["SELECT departamento, COUNT(nombre)", "FROM empleados", "GROUP BY departamento", `HAVING ${filter.text}`]
        }
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Caption>Lo que ve {clause} cada vez</Caption>
          <div className="flex h-[6.75rem] flex-col justify-center gap-1 rounded-lg border border-dashed p-1">
            {(clause === "WHERE" ? [1] : [0, 1, 4]).map((i) => <Row key={i} cells={[EMPLOYEES[i].name, EMPLOYEES[i].salary, EMPLOYEES[i].dept]} tone="moving" />)}
          </div>
        </div>
        <div className="space-y-1">
          <Caption>Resultado</Caption>
          <div className={cn("h-[6.75rem] space-y-1 rounded-lg border border-dashed p-1", !result.ok && "border-red-500 bg-red-500/10")}>
            {result.ok ? groups.map((group) => <Row key={group.key} cells={[group.key, group.members.length]} tone="ok" />) : <div className="grid h-full place-items-center font-mono text-sm font-semibold text-red-700 dark:text-red-400">{result.code}</div>}
          </div>
        </div>
      </div>
      <StepNotes
        index={!result.ok ? (clause === "WHERE" ? 0 : 1) : both ? 4 : clause === "WHERE" ? 2 : 3}
        steps={[
          { title: "✗ «Función de grupo no permitida aquí»", note: "WHERE tiene una sola fila delante. Contar o hacer medias necesita el montón entero, y todavía no existe." },
          { title: "✗ «No es una expresión de GROUP BY»", note: "HAVING tiene un grupo delante, con varios salarios. ¿Cuál compara? No puede elegir." },
          { title: "✓ Se decide mirando una fila", note: "Las que no cumplen no llegan a ningún grupo, así que el recuento también cambia." },
          { title: "✓ Se decide mirando el grupo", note: "Los grupos se quedan o se van enteros. El recuento de los que quedan no cambia." },
          { title: "✓ Vale en los dos sitios", note: "Todas las filas de un grupo comparten departamento, así que da igual. Mejor en WHERE: se tiran antes y se agrupa menos." },
        ]}
      />
    </AnimationFrame>
  )
}

const LIMITS = [20, 32, 50].map((value) => ({ value, text: `p.edad > ${value}` }))
const MODES = [{ value: "EXISTS" as const, text: "EXISTS" }, { value: "NOT EXISTS" as const, text: "NOT EXISTS" }]
// La subconsulta se vuelve a lanzar por cada ciudad, y se para en cuanto encuentra a alguien.
export function ExistsScan() {
  const [age, setAge] = useState(32)
  const [mode, setMode] = useState<"EXISTS" | "NOT EXISTS">("EXISTS")
  const [index, setIndex] = useState(3)
  const steps = existsSteps(age)
  const step = steps[index]
  const verdicts = existsVerdicts(steps, index)
  const city = CITIES[step.city]
  const goes = (found: boolean) => found === (mode === "EXISTS")
  const tone = (i: number): Tone => {
    const found = verdicts[i]
    if (found !== null) return goes(found) ? "ok" : "bad"
    return i === step.city ? "moving" : "idle"
  }
  const person = PEOPLE[step.person]
  return (
    <AnimationFrame title="Una subconsulta por cada fila">
      <Choices label="Operador" options={MODES} value={mode} onChange={setMode} />
      <Choices label="Condición de edad" options={LIMITS} value={age} onChange={(value) => { setAge(value); setIndex(0) }} />
      <div className="grid gap-3 sm:grid-cols-[2fr_3fr]">
        <div className="space-y-1">
          <Caption>ciudades c</Caption>
          <Head columns={["ciudad", "¿sale?"]} />
          {CITIES.map((name, i) => <Row key={name} cells={[name, verdicts[i] === null ? "…" : goes(verdicts[i]) ? "✓ sí" : "✗ no"]} tone={tone(i)} />)}
        </div>
        <div className="space-y-1">
          <Caption>personas p, para {city}</Caption>
          <Head columns={["nombre", "ciudad", "edad"]} />
          {PEOPLE.map((other, i) => {
            const read = i < step.person
            return <Row key={other.name} cells={[other.name, other.city, other.age]} tone={i === step.person ? (step.hit ? "ok" : "moving") : read ? "off" : "idle"} />
          })}
        </div>
      </div>
      <Sql lines={["SELECT * FROM personas p", `WHERE p.ciudad = '${city}'`, `  AND p.edad > ${age}`]} />
      <Stepper count={steps.length} index={index} onChange={setIndex} intervalMs={1300} firstNumber={1} />
      <StepNotes
        index={step.hit ? 0 : step.done ? 1 : 2}
        steps={[
          { title: `${person.name} cumple las dos cosas`, note: `Con una basta. ${city} ${mode === "EXISTS" ? "sale" : "no sale"}.` },
          { title: "No queda nadie más que mirar", note: `Subconsulta vacía: ${city} ${mode === "EXISTS" ? "no sale" : "sale"}.` },
          { title: `${person.name}: ${step.sameCity ? `tiene ${person.age} años` : `no es de ${city}`}`, note: "No cumple. Se pasa a la siguiente." },
        ]}
      />
    </AnimationFrame>
  )
}
