"use client"

import { useState } from "react"
import { domMax, LazyMotion, MotionConfig } from "motion/react"
import * as m from "motion/react-m"
import { Button } from "@/components/ui/button"
import { allowed, EMPTY_JPA, inheritanceTables, jpaStep, pendingSql, queriesNeeded, STRATEGIES, type EntityState, type Jpa, type JpaAction, type Strategy } from "@/lib/animations/repositories"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Readout } from "./plot"

const STATES: Record<EntityState, { name: string; style: string }> = {
  transient: { name: "Transient", style: "border-dashed border-muted-foreground" },
  persistent: { name: "Persistent", style: "border-emerald-500 bg-emerald-500/10" },
  detached: { name: "Detached", style: "border-orange-500 bg-orange-500/10" },
  removed: { name: "Removed", style: "border-red-500 bg-red-500/10" },
}
const START = jpaStep(EMPTY_JPA, { type: "new" })

function describe(action: JpaAction, next: Jpa): { title: string; note: string } {
  const state = next.entities.find((entity) => entity.variable === action.variable)?.state
  switch (action.type) {
    case "new":
      return { title: "Un objeto Java como otro cualquiera", note: "El gestor no sabe que existe. Si lo sueltas, se lo lleva el recolector de basura." }
    case "persist":
      return { title: "Ahora el gestor lo vigila", note: "La tabla sigue vacía: el INSERT se queda apuntado hasta el próximo flush." }
    case "set":
      return state === "persistent"
        ? { title: "Un cambio que se guardará solo", note: "No hay que llamar a nada más. Mira la línea de lo pendiente: el gestor ya sabe qué SQL hace falta." }
        : { title: "Un cambio que nadie ve", note: "Este objeto no lo vigila nadie, así que la base de datos no se entera." }
    case "merge":
      return next.entities.length > 1
        ? { title: "merge() devuelve otro objeto", note: "El vigilado es m, una copia. El c que tenías sigue desvinculado: si lo cambias a él, no se guarda." }
        : { title: "merge() lo ha vuelto a poner en sesión", note: "Su contenido se ha copiado en el objeto que vigila el gestor." }
    case "remove":
      return { title: "Marcado para borrar", note: "La fila sigue ahí hasta el próximo flush." }
    case "commit":
      return { title: "Todo lo pendiente, de una vez", note: "commit() hace flush: compara cada objeto vigilado con su fila, manda solo lo que ha cambiado y confirma." }
    case "close":
      return { title: "El gestor se va", note: "Los objetos siguen en memoria, pero ya nadie los vigila. Lo que no se había confirmado se ha perdido." }
  }
}

// Un objeto por los estados de JPA: qué vigila el EntityManager, qué SQL tiene pendiente y qué hay en la tabla.
export function EntityLifecycle() {
  const [jpa, setJpa] = useState(START)
  const [info, setInfo] = useState(describe({ type: "new" }, START))
  const run = (action: JpaAction) => {
    const next = jpaStep(jpa, action)
    setJpa(next)
    setInfo(describe(action, next))
  }
  const button = (action: JpaAction, text: string) => (
    <Button key={text} type="button" size="sm" variant="outline" disabled={!allowed(jpa, action)} className="h-7 cursor-pointer px-2 font-mono text-xs" onClick={() => run(action)}>
      {text}
    </Button>
  )
  const cards = (inside: boolean) =>
    jpa.entities
      .filter(({ state }) => (state === "persistent" || state === "removed") === inside)
      .map(({ variable, name, state }) => (
        <m.div key={variable} layoutId={`entity-${variable}`} layout="position" className={cn("space-y-2 rounded-lg border-2 bg-card p-2 transition-colors duration-300", STATES[state].style)}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
            <span className="font-mono font-semibold">{variable}: «{name}»</span>
            <span className="text-xs font-medium">{STATES[state].name}</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {button({ type: "set", variable }, "setName()")}
            {state === "transient" && button({ type: "persist", variable }, "persist()")}
            {(state === "detached" || state === "transient") && button({ type: "merge", variable }, "merge()")}
            {(state === "persistent" || state === "removed") && button({ type: "remove", variable }, "remove()")}
          </div>
        </m.div>
      ))
  const sql = pendingSql(jpa)
  return (
    <AnimationFrame title="Pulsa métodos y sigue al objeto">
      <LazyMotion features={domMax} strict>
        <MotionConfig reducedMotion="user" transition={{ duration: 0.45 }}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-h-52 space-y-2 rounded-lg border border-dashed p-2">
              <div className="text-xs font-medium text-muted-foreground">Solo en memoria</div>
              {cards(false)}
            </div>
            <div className="min-h-52 space-y-2 rounded-lg border-2 border-emerald-500/50 bg-emerald-500/5 p-2">
              <div className="text-xs font-medium text-muted-foreground">Vigilado por el EntityManager</div>
              {cards(true)}
            </div>
          </div>
        </MotionConfig>
      </LazyMotion>
      <div className="flex flex-wrap gap-2">
        {button({ type: "commit" }, "tx.commit()")}
        {button({ type: "close" }, "em.close()")}
        <Button type="button" size="sm" variant="ghost" className="h-7 cursor-pointer px-2 text-xs" onClick={() => run({ type: "new" })}>
          Empezar otra vez
        </Button>
      </div>
      <div className="grid gap-3 text-sm sm:grid-cols-[1fr_1.6fr]">
        <div className="rounded-lg border bg-background p-2">
          <div className="font-mono text-xs font-semibold">Category</div>
          <div className="grid grid-cols-[3rem_1fr] border-b py-1 text-xs text-muted-foreground"><span>id</span><span>name</span></div>
          <div className="grid grid-cols-[3rem_1fr] py-1">{jpa.row === null ? <span className="col-span-2 text-muted-foreground">sin filas</span> : <><span>1</span><span>{jpa.row}</span></>}</div>
        </div>
        <div className="min-w-0 rounded-lg border bg-background p-2 font-mono text-xs leading-5">
          <div className="min-h-10 text-orange-700 dark:text-orange-400">Pendiente: {sql ?? "nada"}</div>
          <div className="h-28 overflow-y-auto border-t pt-1 text-muted-foreground">Enviado: {jpa.log.length === 0 ? "nada" : jpa.log.map((line, i) => <span key={i} className="block text-foreground">{line}</span>)}</div>
        </div>
      </div>
      <div className="min-h-28 sm:min-h-20" aria-live="polite">
        <StepNotes steps={[info]} index={0} />
      </div>
    </AnimationFrame>
  )
}

const KINDS = { tarjeta: "bg-blue-500/15 border-blue-500/60", cuenta: "bg-orange-500/15 border-orange-500/60" }
const INHERITANCE: Record<Strategy, { title: string; note: string; all: string; one: string; costs: [string, string] }> = {
  SINGLE_TABLE: {
    title: "Todo junto, con huecos",
    note: "Una columna dice de qué tipo es cada fila. Leer es muy rápido, pero la mitad de las columnas propias están vacías y la base de datos no puede exigir que no lo estén.",
    all: "SELECT * FROM BILLING_DETAILS",
    one: "SELECT * FROM BILLING_DETAILS WHERE type = 'CC'",
    costs: ["1 tabla", "1 tabla"],
  },
  TABLE_PER_CLASS: {
    title: "Cada clase concreta, por su cuenta",
    note: "Sin huecos y sin joins para una clase. Pero owner está repetido en las dos tablas, y preguntar por todos los pagos obliga a juntarlas.",
    all: "SELECT … FROM CREDIT_CARD UNION ALL SELECT … FROM BANK_ACCOUNT",
    one: "SELECT * FROM CREDIT_CARD",
    costs: ["2 tablas y una unión", "1 tabla"],
  },
  JOINED: {
    title: "Cada dato, una sola vez",
    note: "Lo común va en una tabla, y lo propio de cada clase, en la suya. No sobra ni se repite nada, pero cada objeto está partido en dos y hay que recomponerlo.",
    all: "SELECT … FROM BILLING_DETAILS LEFT JOIN CREDIT_CARD … LEFT JOIN BANK_ACCOUNT …",
    one: "SELECT … FROM CREDIT_CARD JOIN BILLING_DETAILS …",
    costs: ["3 tablas, 2 joins", "2 tablas, 1 join"],
  },
}
const QUERIES = [{ id: "todos", text: "Todos los pagos" }, { id: "tarjetas", text: "Solo las tarjetas" }]

// La misma jerarquía en las tres estrategias: las celdas son las mismas y cambian de sitio.
export function InheritanceTables() {
  const [strategy, setStrategy] = useState<Strategy>("SINGLE_TABLE")
  const [query, setQuery] = useState("todos")
  const { all, one, costs } = INHERITANCE[strategy]
  return (
    <AnimationFrame title="Tres pagos, tres maneras de guardarlos">
      <Choices label="Estrategia" options={STRATEGIES.map((value) => ({ value, text: value }))} value={strategy} onChange={setStrategy} />
      <LazyMotion features={domMax} strict>
        <MotionConfig reducedMotion="user" transition={{ duration: 0.6, ease: "easeInOut" }}>
          <div className="@container">
            <div className="flex h-68 flex-wrap content-start items-start gap-3 overflow-x-auto overflow-y-hidden @2xl:h-40">
              {inheritanceTables(strategy).map((table) => (
                <div key={table.name} className="rounded-lg border bg-background p-2 text-[11px] sm:text-xs">
                  <div className="font-mono font-semibold">{table.name}</div>
                  <div className="grid gap-1 pt-1 sm:gap-x-1.5" style={{ gridTemplateColumns: `repeat(${table.columns.length}, minmax(2.1rem, auto))` }}>
                    {table.columns.map((column) => (
                      <span key={column} className="text-muted-foreground sm:min-w-14 sm:px-1">{column}</span>
                    ))}
                    {table.rows.flatMap(({ payment, cells }) =>
                      cells.map((cell, i) =>
                        cell ? (
                          <m.span key={cell.field} layoutId={cell.field} className={cn("rounded border px-0.5 py-0.5 tabular-nums sm:px-1", KINDS[payment.kind])}>{cell.text}</m.span>
                        ) : (
                          <span key={`${payment.id}-${i}`} className="rounded border border-dashed border-red-500/60 px-0.5 py-0.5 sm:px-1 text-red-700 dark:text-red-400">NULL</span>
                        ),
                      ),
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </MotionConfig>
      </LazyMotion>
      <Choices label="Consulta" options={QUERIES} value={query} onChange={setQuery} />
      <div className="min-h-10 font-mono text-xs leading-5">{query === "todos" ? all : one}</div>
      <Readout items={[{ label: "Hay que mirar", value: costs[query === "todos" ? 0 : 1], tone: "moving" }]} />
      <StepNotes index={STRATEGIES.indexOf(strategy)} steps={STRATEGIES.map((value) => INHERITANCE[value])} />
    </AnimationFrame>
  )
}

const CLIENTS = [["Ana", "Ibiza", "Golf"], ["Luis", "Clio"], ["Eva", "Fiat 500", "Yaris"], ["Pablo", "Corsa"]]
const MODES = [{ id: "lazy", text: "Carga perezosa" }, { id: "fetch", text: "join fetch" }]

// Recorrer clientes y sus vehículos: cuántas veces se va a la base de datos.
export function LazyLoading() {
  const [mode, setMode] = useState("lazy")
  const [visited, setVisited] = useState<number[]>([])
  const [closed, setClosed] = useState(false)
  const [failed, setFailed] = useState<number | null>(null)
  const fetched = mode === "fetch"
  const loaded = (i: number) => fetched || visited.includes(i)
  const reset = (value: string) => {
    setMode(value)
    setVisited([])
    setClosed(false)
    setFailed(null)
  }
  const visit = (i: number) => {
    if (loaded(i)) return setFailed(null)
    if (closed) return setFailed(i)
    setVisited([...visited, i])
  }
  const count = queriesNeeded(CLIENTS.length, visited.length, fetched)
  const log = fetched ? ["SELECT … FROM Client c LEFT JOIN Vehicle v ON v.client_id = c.id"] : ["SELECT * FROM Client", ...visited.map((i) => `SELECT * FROM Vehicle WHERE client_id = ${i + 1}`)]
  return (
    <AnimationFrame title="Pulsa un cliente para ver sus vehículos">
      <Choices label="Tipo de carga" options={MODES} value={mode} onChange={reset} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CLIENTS.map(([name, ...vehicles], i) => (
          <button key={name} type="button" onClick={() => visit(i)} className={cn("min-h-28 cursor-pointer rounded-lg border-2 p-2 text-left text-sm transition-colors duration-300", failed === i ? "border-red-500 bg-red-500/10" : loaded(i) ? "border-emerald-500 bg-emerald-500/10" : "border-dashed hover:border-foreground/50")}>
            <span className="block font-semibold">{name}</span>
            {loaded(i) ? vehicles.map((vehicle) => <span key={vehicle} className="mt-1 block rounded border bg-background px-1.5 py-0.5 text-xs">{vehicle}</span>) : <span className="mt-1 block text-xs text-muted-foreground">{failed === i ? "LazyInitialization­Exception" : "vehículos sin cargar"}</span>}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={fetched || closed || visited.length === CLIENTS.length} onClick={() => setVisited([...visited, ...CLIENTS.map((_, i) => i).filter((i) => !visited.includes(i))])}>
          Recorrerlos todos
        </Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={closed} onClick={() => setClosed(true)}>
          Cerrar el EntityManager
        </Button>
        <Button type="button" size="sm" variant="ghost" className="cursor-pointer" onClick={() => reset(mode)}>
          Empezar otra vez
        </Button>
      </div>
      <Readout items={[{ label: "Consultas:", value: count, tone: count > 1 ? "bad" : "ok" }, { label: "Con 100 clientes serían", value: fetched ? 1 : 101 }]} />
      <div className="h-32 overflow-y-auto rounded-lg border bg-background p-2 font-mono text-xs leading-5">
        {log.map((line, i) => <div key={i}>{line}</div>)}
      </div>
      <StepNotes
        index={closed ? (fetched ? 3 : 2) : fetched ? 1 : 0}
        steps={[
          { title: "Cada salto, una consulta", note: "Los clientes vienen con una lista de vehículos de mentira. Al usarla, el mapeador va a buscarlos sin decirte nada." },
          { title: "Todo en un solo viaje", note: "La consulta ya dice que harán falta los vehículos, y vienen con sus clientes. Recorrerlos no cuesta nada." },
          { title: "Sin gestor no hay quien los traiga", note: "Lo que ya estaba cargado se puede seguir usando. Pulsa un cliente sin cargar y verás el error." },
          { title: "Cerrado, pero con todo en memoria", note: "Como los vehículos ya habían venido, se puede navegar por ellos sin problema." },
        ]}
      />
    </AnimationFrame>
  )
}
