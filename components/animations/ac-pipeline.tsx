"use client"

import { useState } from "react"
import { colorOf } from "@/components/tools/pipeline-chart"
import { Stepper } from "@/components/tools/stepper"
import { assembly, branch, finished, hazard, type Block, type HazardId, type PipeRun } from "@/lib/animations/architecture"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Readout, TimeControl, useClock } from "./plot"

const LINES = [
  { id: "apuntes", text: "Etapas de 20, 10 y 5", stages: [20, 10, 5], title: "Manda la más lenta", note: "En cadena, cada producto tarda más: 60 en vez de 35, porque en las etapas cortas toca esperar. Pero a partir del primero sale uno cada 20, y no cada 35." },
  { id: "partida", text: "Partir en dos la de 20", stages: [10, 10, 10, 5], title: "Partir la lenta es lo que funciona", note: "Ahora la etapa más larga dura 10, así que sale un producto cada 10. Partir la de 5 no habría servido de nada." },
]
const STAGE_COLORS = ["bg-sky-600", "bg-violet-600", "bg-amber-600", "bg-emerald-600"]
const ITEMS = 5
const END = 180

function Line({ items, t, clock }: { items: Block[][]; t: number; clock: number | null }) {
  const place = (start: number, end: number) => ({ left: `${((100 * start) / END).toFixed(3)}%`, width: `${((100 * Math.max(0, Math.min(end, t) - start)) / END).toFixed(3)}%` })
  return (
    <div className="space-y-0.5 rounded-md border bg-background p-1" aria-hidden="true">
      {items.map((blocks, i) => (
        <div key={i} className="relative h-4">
          {clock !== null && blocks.map(({ stage, start }) => start < t && <span key={`w${stage}`} style={place(start, start + clock)} className="absolute inset-y-0 rounded-sm bg-muted-foreground/25" />)}
          {blocks.map(({ stage, start, end }) => start < t && <span key={stage} style={place(start, end)} className={cn("absolute inset-y-0 rounded-sm", STAGE_COLORS[stage])} />)}
        </div>
      ))}
    </div>
  )
}
// La cadena de montaje de los apuntes: de uno en uno y en cadena, sobre el mismo reloj.
export function AssemblyLine() {
  const [id, setId] = useState("apuntes")
  const clock = useClock(END, 9, 100)
  const index = LINES.findIndex((line) => line.id === id)
  const { stages } = LINES[index]
  const run = assembly(stages, ITEMS)
  return (
    <AnimationFrame title="Cinco productos, una cadena de montaje">
      <Choices label="Etapas" options={LINES} value={id} onChange={setId} />
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {STAGE_COLORS.map((color, i) => <span key={color} className={cn("flex items-center gap-1.5", i >= stages.length && "invisible")}><span className={cn("size-3 rounded-sm", color)} />E{i + 1}</span>)}
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-muted-foreground/25" />espera</span>
      </div>
      {([["De uno en uno", run.apart, null], ["En cadena", run.chained, run.clock]] as const).map(([name, line, beat]) => (
        <div key={name} className="space-y-1 text-sm">
          <div className="flex flex-wrap justify-between gap-x-3">
            <span className="font-medium">{name}</span>
            <span className="tabular-nums text-muted-foreground">Acabados: <strong className="text-foreground">{finished(line, ITEMS, clock.t)}</strong> · cada uno tarda {line.latency}</span>
          </div>
          <Line items={line.items} t={clock.t} clock={beat} />
        </div>
      ))}
      <TimeControl clock={clock} label={(t) => `t = ${t}`} />
      <StepNotes index={index} steps={LINES} />
    </AnimationFrame>
  )
}

const ROWS = 5
// Cronograma con el texto de cada instrucción encima de su fila, para que quepa en el móvil sin desplazarse.
function Chart({ run, until, columns }: { run: PipeRun; until: number; columns: number }) {
  const { route } = run
  // Siempre el hueco de cinco filas: con un salto tomado puede haber menos.
  const rows = [...run.rows, ...Array.from({ length: Math.max(0, ROWS - run.rows.length) }, () => ({ text: "\u00a0", cells: [], discarded: false }))]
  const isRoute = (row: number, cycle: number) => !!route && until >= route.to[1] && [route.from, route.to].some(([r, c]) => r === row && c === cycle)
  return (
    <div className="space-y-1 rounded-lg border bg-background p-2">
      <div style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }} className="grid gap-px text-center text-[11px] tabular-nums text-muted-foreground" aria-hidden="true">
        {Array.from({ length: columns }, (_, i) => <span key={i} className={cn("rounded", i + 1 === until && "bg-foreground font-bold text-background")}>{i + 1}</span>)}
      </div>
      {rows.map(({ text, cells, discarded }, row) => (
        <div key={row}>
          <div className={cn("font-mono text-xs", discarded && "text-muted-foreground line-through")}>{text}</div>
          <div style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }} className="grid h-6 gap-px">
            {cells.map(({ cycle, label, wait }) => (
              <span
                key={cycle}
                style={{ gridColumnStart: cycle }}
                className={cn(
                  "row-start-1 flex items-center justify-center rounded font-mono text-[10px] font-medium transition-opacity duration-200 motion-reduce:transition-none sm:text-xs",
                  cycle > until && "opacity-0",
                  discarded ? "bg-red-500/15 text-red-800 line-through dark:text-red-200" : wait ? "border border-dashed border-red-500 text-red-700 dark:text-red-300" : colorOf(label),
                  isRoute(row, cycle) && "ring-2 ring-orange-500",
                )}
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

const PROGRAMS: { id: HazardId; text: string }[] = [{ id: "libre", text: "Sin dependencias" }, { id: "alu", text: "Una suma antes" }, { id: "carga", text: "Una carga antes" }]
const FORWARDING = [{ id: "no", text: "Sin reenvío" }, { id: "si", text: "Con reenvío" }]
const COLUMNS = 11
// Cinco instrucciones por las cinco etapas, con una que necesita el dato de la anterior.
export function PipelineHazard() {
  const [id, setId] = useState<HazardId>("alu")
  const [forwarding, setForwarding] = useState("no")
  const [index, setIndex] = useState(COLUMNS - 1)
  const run = hazard(id, forwarding === "si")
  return (
    <AnimationFrame title="Cinco instrucciones por la cadena">
      <Choices label="Programa" options={PROGRAMS} value={id} onChange={setId} />
      <Choices label="Reenvío" options={FORWARDING} value={forwarding} onChange={setForwarding} />
      <Chart run={run} until={index + 1} columns={COLUMNS} />
      <Stepper count={COLUMNS} index={index} onChange={setIndex} intervalMs={800} label="Ciclo" firstNumber={1} />
      <Readout items={[{ label: "Ciclos en total:", value: run.cycles }, { label: "Perdidos:", value: run.stalls, tone: run.stalls ? "bad" : "ok" }]} />
      <StepNotes
        index={id === "libre" ? 0 : (id === "alu" ? 1 : 3) + (forwarding === "si" ? 1 : 0)}
        steps={[
          { title: "La escalera perfecta", note: "Aquí la segunda no usa r2. Cada una tarda 5 ciclos, pero en cuanto se llena la cadena acaba una en cada ciclo." },
          { title: "Dos ciclos parados", note: "La suma no guarda r2 hasta WB. La resta repite ID (en rojo) hasta que puede leerlo, y las de detrás se paran con ella." },
          { title: "El dato va por un atajo", note: "La suma ya tiene el resultado al salir de EX. En vez de esperar a que lo guarde, se le pasa directamente a la resta. No se pierde nada." },
          { title: "Igual que con la suma", note: "Sin reenvío da igual quién escriba r2: hay que esperar a WB." },
          { title: "Aquí el atajo no llega a tiempo", note: "Una carga no tiene el dato hasta que sale de MEM. Por mucho atajo que haya, un ciclo se pierde." },
        ]}
      />
    </AnimationFrame>
  )
}

const GUESS = [{ id: "esperar", text: "Esperar a saberlo" }, { id: "suponer", text: "Suponer que no salta" }]
const TAKEN = [{ id: "no", text: "No salta" }, { id: "si", text: "Salta" }]
const BRANCH_COLUMNS = 12
// Un salto condicional que se resuelve en MEM: esperar o apostar, y lo que se tira si se falla.
export function BranchGuess() {
  const [guess, setGuess] = useState("suponer")
  const [taken, setTaken] = useState("si")
  const [index, setIndex] = useState(BRANCH_COLUMNS - 1)
  const run = branch(guess === "suponer", taken === "si")
  return (
    <AnimationFrame title="¿Cuál es la siguiente instrucción?">
      <Choices label="Qué hace la CPU" options={GUESS} value={guess} onChange={setGuess} />
      <Choices label="Qué acaba pasando" options={TAKEN} value={taken} onChange={setTaken} />
      <Chart run={run} until={index + 1} columns={BRANCH_COLUMNS} />
      <Stepper count={BRANCH_COLUMNS} index={index} onChange={setIndex} intervalMs={800} label="Ciclo" firstNumber={1} />
      <Readout items={[{ label: "Ciclos en total:", value: run.cycles }, { label: "Perdidos:", value: run.stalls, tone: run.stalls ? "bad" : "ok" }]} />
      <StepNotes
        index={(guess === "suponer" ? 2 : 0) + (taken === "si" ? 1 : 0)}
        steps={[
          { title: "Tres ciclos perdidos", note: "Hasta que el salto no sale de MEM no se sabe por dónde seguir. La cadena se queda vacía mientras tanto." },
          { title: "Tres ciclos perdidos", note: "Salte o no, si se espera siempre se paga lo mismo." },
          { title: "✓ Apuesta ganada", note: "Se siguió adelante sin saberlo, y era por ahí. No se pierde ni un ciclo." },
          { title: "✗ Apuesta perdida", note: "Las tres que ya habían entrado sobran, y se tiran antes de que escriban nada. Cuesta 3 ciclos: lo mismo que haber esperado." },
        ]}
      />
    </AnimationFrame>
  )
}

