"use client"

import { useState } from "react"
import { LONG, queueAt, roundRobin, SHORT, starvation, type Slice } from "@/lib/animations/operating-systems"
import { schedule, type Process } from "@/lib/tools/os/scheduling"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, pathOf, Plot, Readout, Slider, TimeControl, useClock } from "./plot"

const COLORS: Record<string, string> = { P1: "bg-sky-600", P2: "bg-amber-600", P3: "bg-emerald-600", P4: "bg-violet-600", L: "bg-orange-600" }
const colorOf = (name: string) => COLORS[name] ?? "bg-sky-600/70"

// Diagrama de Gantt hasta el instante `until`. Un tramo sin nombre es un cambio de contexto.
function Gantt({ slices, end, until = end, label }: { slices: Slice[]; end: number; until?: number; label: string }) {
  return (
    <div role="img" aria-label={label} className="relative h-8 overflow-hidden rounded-md border bg-background">
      {slices.filter(({ start }) => start < until).map(({ name, start, end: stop }) => (
        <span
          key={start}
          style={{ left: `${((100 * start) / end).toFixed(3)}%`, width: `${((100 * (Math.min(stop, until) - start)) / end).toFixed(3)}%` }}
          className={`absolute inset-y-0 flex items-center justify-center overflow-hidden border-r border-background text-xs font-medium text-white ${name === null ? "bg-red-500" : colorOf(name)}`}
        >
          {name !== null && (stop - start) / end > 0.05 && name}
        </span>
      ))}
    </div>
  )
}

const make = (list: [number, number][]) => list.map(([arrival, burst], i): Process => ({ name: `P${i + 1}`, arrival, burst, priority: 0 }))
const SETS = [
  { id: "largo", text: "Primero llega uno largo", processes: make([[0, 8], [1, 4], [2, 2], [3, 1]]), title: "El largo tapona la cola", note: "Con FCFS, P4 necesita 1 ms y espera 11 a que acaben los demás. SJF lo cuela en cuanto puede, y Round Robin no deja que nadie se quede la CPU." },
  { id: "iguales", text: "Los cuatro iguales", processes: make([[0, 4], [0, 4], [0, 4], [0, 4]]), title: "Aquí turnarse sale peor", note: "Con Round Robin acaban todos tarde y casi a la vez, así que la espera media sube. A cambio, todos empiezan pronto." },
]
const POLICIES = [{ id: "fcfs" as const, name: "FCFS" }, { id: "sjf" as const, name: "SJF" }, { id: "rr" as const, name: "Round Robin (q = 2)" }]
const END = 16

// Los mismos procesos con tres políticas, sobre el mismo reloj.
export function SchedulerRace() {
  const [id, setId] = useState("largo")
  const clock = useClock(END, 8, 5)
  const index = SETS.findIndex((set) => set.id === id)
  const { processes } = SETS[index]
  return (
    <AnimationFrame title="Los mismos procesos, tres formas de repartir">
      <Choices label="Procesos" options={SETS} value={id} onChange={setId} />
      <div className="space-y-3">
        {POLICIES.map(({ id: policy, name }) => {
          const run = schedule(processes, policy, 2)
          const { queue } = queueAt(processes, run, clock.t)
          return (
            <div key={policy} className="space-y-1 text-sm">
              <div className="flex flex-wrap justify-between gap-x-3">
                <span className="font-medium">{name}</span>
                <span className="tabular-nums text-muted-foreground">Espera media: <strong className="text-foreground">{format(run.averages.waiting, 1)} ms</strong></span>
              </div>
              <Gantt slices={run.segments} end={END} until={clock.t} label={`${name}: ${run.segments.map((segment) => segment.name).join(", ")}`} />
              <div className="flex h-6 items-center gap-1 text-xs text-muted-foreground">
                Esperan:
                {queue.map((other) => <span key={other} className={`rounded px-1.5 py-0.5 font-medium text-white ${colorOf(other)}`}>{other}</span>)}
                {queue.length === 0 && " nadie"}
              </div>
            </div>
          )
        })}
      </div>
      <TimeControl clock={clock} label={(t) => `t = ${t} ms`} />
      <StepNotes index={index} steps={SETS} />
    </AnimationFrame>
  )
}

const BURSTS = [{ name: "P1", burst: 12 }, { name: "P2", burst: 5 }, { name: "P3", burst: 9 }, { name: "P4", burst: 3 }]
const WORST = { lost: 0.5, response: roundRobin(BURSTS, 12, 1).response }
function Bar({ label, value, share, className }: { label: string; value: string; share: number; className: string }) {
  return (
    <div className="space-y-1 text-sm">
      <div className="flex justify-between gap-3"><span>{label}</span><strong className="tabular-nums">{value}</strong></div>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted"><div style={{ width: `${Math.min(100 * share, 100).toFixed(1)}%` }} className={`h-full rounded-full ${className}`} /></div>
    </div>
  )
}
// Round Robin con 1 ms por cambio de contexto: el quantum reparte entre responder pronto y no perder el tiempo.
export function QuantumSlider() {
  const [quantum, setQuantum] = useState(3)
  const { slices, total, lost, response } = roundRobin(BURSTS, quantum, 1)
  return (
    <AnimationFrame title="El tamaño del turno">
      <Gantt slices={slices} end={60} label={`Con quantum ${quantum} se tarda ${total} ms`} />
      <Slider label={`Quantum: q = ${quantum} ms`} value={quantum} range={[1, 12]} step={1} onChange={setQuantum} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Bar label="Perdido en cambios" value={`${format(100 * lost, 0)} %`} share={lost / WORST.lost} className="bg-red-500" />
        <Bar label="Media hasta empezar" value={`${format(response, 1)} ms`} share={response / WORST.response} className="bg-sky-600" />
      </div>
      <StepNotes
        index={quantum <= 2 ? 0 : quantum < 9 ? 1 : 2}
        steps={[
          { title: "Turnos muy cortos", note: "Todos responden enseguida, pero la CPU se pasa el rato cambiando de proceso. Lo rojo es tiempo en el que no trabaja nadie." },
          { title: "Turnos medianos", note: "Se pierde poco en cambios y nadie espera demasiado a empezar. Se busca un turno mucho más largo que un cambio de contexto." },
          { title: "Turnos muy largos", note: "Casi todos acaban antes de que se les termine el turno. Con q = 12 esto ya es FCFS: el que llega primero no suelta la CPU." },
        ]}
      />
    </AnimationFrame>
  )
}

const HORIZON = 40
// Un proceso largo al que se le cuelan siempre los cortos, y lo que cambia cuando esperar da puntos.
export function Starvation() {
  const [rate, setRate] = useState(0)
  const { slices, longStart } = starvation(rate, HORIZON)
  const stop = longStart ?? HORIZON
  return (
    <AnimationFrame title="El que nunca entra">
      <Plot x={[0, HORIZON]} y={[-0.6, 7]} ratio={0.35} min={150} max={230} xName="t" label={longStart === null ? "El proceso largo no ha entrado" : `El proceso largo entra en ${longStart} ms`}>
        {(scale) => (
          <>
            <path d={pathOf([{ x: 0, y: SHORT }, { x: HORIZON, y: SHORT }], scale)} strokeWidth={2} strokeDasharray="6 4" className="stroke-sky-600 dark:stroke-sky-400" />
            <path d={pathOf([{ x: 0, y: LONG }, { x: stop, y: LONG - rate * stop }], scale)} strokeWidth={3} className="stroke-orange-500" />
            <circle cx={scale.px(stop)} cy={scale.py(LONG - rate * stop)} r={longStart === null ? 0 : 6} className="fill-orange-500" />
            <text x={10} y={scale.py(LONG) - 8} fontSize={12} className="fill-orange-700 dark:fill-orange-400">el largo</text>
            <text x={scale.width - 8} y={scale.py(SHORT) - 7} textAnchor="end" fontSize={12} className="fill-sky-700 dark:fill-sky-400">uno corto recién llegado</text>
          </>
        )}
      </Plot>
      <Gantt slices={slices} end={HORIZON} label={`Orden: ${slices.map(({ name }) => name).join(", ")}`} />
      <Slider label={`Cuánto descuenta cada ms de espera: ${format(rate)}`} value={rate} range={[0, 1]} step={0.05} onChange={setRate} />
      <Readout items={[{ label: "El largo entra:", value: longStart !== null ? `a los ${longStart} ms` : rate === 0 ? "nunca" : "más tarde", tone: longStart === null ? "bad" : "ok" }]} />
      <StepNotes
        index={rate === 0 ? 0 : 1}
        steps={[
          { title: "Inanición", note: "Entra el de la línea más baja. Cada 2 ms llega uno corto de 2 ms, y el largo, de 6, siempre pierde. No está bloqueado: podría entrar, pero nunca le toca." },
          { title: "Envejecimiento", note: "Esperar baja la línea del largo hasta que cruza la de los cortos. Entonces entra, y los que llegan mientras tanto esperan un poco más." },
        ]}
      />
    </AnimationFrame>
  )
}
