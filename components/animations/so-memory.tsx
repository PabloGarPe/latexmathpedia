"use client"

import { useState, type ReactNode } from "react"
import { Stepper } from "@/components/tools/stepper"
import { Button } from "@/components/ui/button"
import { access, OFFSET_BITS, PAGES, startMemory, TLB_SIZE, type Access } from "@/lib/animations/operating-systems"
import { simulatePages } from "@/lib/tools/os/paging"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Readout, Slider, useAnimation } from "./plot"

const thousands = (value: number) => (value < 10000 ? String(value) : String(value).replace(/\B(?=(\d{3})+$)/g, " "))
const bits = (value: number, size: number) => value.toString(2).padStart(size, "0")

function Bits({ label, head, headBits, offset, tone }: { label: string; head: number | null; headBits: number; offset: number; tone: string }) {
  return (
    <div className="space-y-1 text-sm">
      <div>{label}: <strong className="tabular-nums">{head === null ? "—" : thousands(head * 2 ** OFFSET_BITS + offset)}</strong></div>
      <div className="flex w-fit overflow-hidden rounded border font-mono text-xs sm:text-sm">
        <span className={cn("px-1.5 py-1 font-bold", tone)}>{head === null ? "?".repeat(headBits) : bits(head, headBits)}</span>
        <span className="bg-muted px-1.5 py-1">{bits(offset, OFFSET_BITS)}</span>
      </div>
    </div>
  )
}

function Table({ title, rows, hot }: { title: string; rows: { key: string; left: ReactNode; right: ReactNode; on: boolean }[]; hot: boolean }) {
  return (
    <div className={cn("min-w-0 rounded-lg border-2 p-1.5 text-sm transition-colors duration-200", hot ? "border-orange-500" : "border-border")}>
      <div className="pb-1 text-center text-xs font-medium sm:text-sm">{title}</div>
      {rows.map(({ key, left, right, on }) => (
        <div key={key} className={cn("flex h-6 items-center justify-between rounded px-2 text-xs tabular-nums transition-colors duration-200 sm:text-sm", on && "bg-orange-500/25 font-semibold")}>
          <span>{left}</span>
          <span>{right}</span>
        </div>
      ))}
    </div>
  )
}

const KINDS: Record<Access["kind"], { reads: string; title: string; note: string }> = {
  tlb: { reads: "1", title: "Acierto en la TLB", note: "La traducción estaba a mano. Solo se va a la RAM una vez, a por el dato. Es lo que pasa casi siempre." },
  tabla: { reads: "2", title: "Fallo de TLB", note: "Hay que ir a la RAM a mirar la tabla de páginas y luego volver a por el dato. La traducción se apunta en la TLB para la próxima." },
  fallo: { reads: "2 y el disco", title: "Fallo de página", note: "La página no está en la RAM. El sistema operativo la trae del disco, corrige la tabla y se repite la instrucción. El programa no se entera." },
}
const KIND_IDS = Object.keys(KINDS) as Access["kind"][]
type Shown = { access: Access; page: number; offset: number; before: typeof startMemory }

// Una dirección lógica que pasa por la TLB y la tabla de páginas hasta su marco.
export function AddressTranslation() {
  const [memory, setMemory] = useState(startMemory)
  const [page, setPage] = useState(0)
  const [offset, setOffset] = useState(1234)
  const [shown, setShown] = useState<Shown | null>(null)
  const [progress, setProgress] = useState(1)
  const { run } = useAnimation()
  // Las estaciones del recorrido; se enciende la última alcanzada y, al final, todas.
  const kind = shown?.access.kind
  const stops = kind === "tlb" ? ["tlb", "ram"] : kind === "tabla" ? ["tlb", "tabla", "ram"] : kind === "fallo" ? ["tlb", "tabla", "disco", "ram"] : []
  const finished = progress === 1
  const at = stops[Math.min(Math.floor(progress * stops.length), stops.length - 1)]
  const hot = (stop: string) => (finished ? stops.includes(stop) : at === stop)
  const now = shown && !finished ? shown.before : memory
  const target = shown?.page
  const go = () => {
    const result = access(memory, page)
    setShown({ access: result.access, page, offset, before: memory })
    setMemory(result.memory)
    setProgress(0)
    run(kindTime[result.access.kind], setProgress)
  }
  return (
    <AnimationFrame title="El viaje de una dirección">
      <Choices label="Página" options={Array.from({ length: PAGES }, (_, i) => ({ value: i, text: String(i) }))} value={page} onChange={setPage} />
      <Slider label={`Desplazamiento dentro de la página ${page}: ${thousands(offset)}`} value={offset} range={[0, 2 ** OFFSET_BITS - 1]} step={1} onChange={setOffset} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Bits label="Dirección del programa" head={page} headBits={3} offset={offset} tone="bg-blue-500/25" />
        <Button type="button" size="sm" className="cursor-pointer" onClick={go}>Acceder</Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="grid content-between gap-2">
          <Table title="TLB (pág. → marco)" hot={hot("tlb")} rows={Array.from({ length: TLB_SIZE }, (_, i) => {
            const other = now.tlb[i]
            return { key: String(i), left: other ?? "—", right: other === undefined ? "" : now.frames.indexOf(other), on: hot("tlb") && other !== undefined && other === target }
          })} />
          <Table title="RAM (marco: pág.)" hot={hot("ram")} rows={now.frames.map((other, i) => ({ key: String(i), left: `Marco ${i}`, right: other ?? "libre", on: hot("ram") && i === shown?.access.frame }))} />
          <div className={cn("rounded-lg border-2 p-1.5 text-center text-xs transition-colors duration-200 sm:text-sm", hot("disco") ? "border-red-500 bg-red-500/15 font-semibold" : "border-dashed text-muted-foreground")}>Disco</div>
        </div>
        <Table title="Tabla de páginas" hot={hot("tabla")} rows={Array.from({ length: PAGES }, (_, i) => {
          const frame = now.frames.indexOf(i)
          return { key: String(i), left: `Pág. ${i}`, right: frame < 0 ? "en disco" : `marco ${frame}`, on: hot("tabla") && i === target }
        })} />
      </div>
      <Bits label="Dirección en la RAM" head={shown && finished ? shown.access.frame : null} headBits={2} offset={shown?.offset ?? offset} tone="bg-orange-500/25" />
      <Readout items={[{ label: "Viajes a la RAM:", value: kind && finished ? KINDS[kind].reads : "—", tone: "moving" }, { label: "Sale:", value: finished && shown?.access.evicted != null ? `la página ${shown.access.evicted}` : "ninguna" }]} />
      <StepNotes
        index={kind && finished ? 1 + KIND_IDS.indexOf(kind) : 0}
        steps={[{ title: "Elige una página y pulsa «Acceder»", note: "Los 12 bits del desplazamiento pasan tal cual. Lo que se traduce es el número de página." }, ...KIND_IDS.map((id) => KINDS[id])]}
      />
    </AnimationFrame>
  )
}
const kindTime: Record<Access["kind"], number> = { tlb: 900, tabla: 1500, fallo: 2400 }

const SEQUENCES = [
  { id: "apuntes", text: "La de los apuntes", list: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5] },
  { id: "favorita", text: "Con una página favorita", list: [1, 2, 1, 3, 1, 4, 1, 5, 1, 2, 1, 3] },
]
const POLICIES = [{ id: "fifo" as const, name: "FIFO", rule: "la más antigua" }, { id: "lru" as const, name: "LRU", rule: "la menos reciente" }, { id: "opt" as const, name: "Óptimo", rule: "la que más tardará" }]
// La misma secuencia de páginas con tres políticas de reemplazo.
export function PageReplacement() {
  const [id, setId] = useState("apuntes")
  const [frames, setFrames] = useState(3)
  const [index, setIndex] = useState(6)
  const { list } = SEQUENCES.find((sequence) => sequence.id === id)!
  const last = index === list.length - 1
  return (
    <AnimationFrame title="Memoria llena: ¿quién sale?">
      <Choices label="Secuencia" options={SEQUENCES} value={id} onChange={setId} />
      <Choices label="Marcos" options={[{ value: 3, text: "3 marcos" }, { value: 4, text: "4 marcos" }]} value={frames} onChange={setFrames} />
      <div className="grid grid-cols-12 gap-0.5 text-center text-sm tabular-nums" role="img" aria-label={`Se pide la página ${list[index]}`}>
        {list.map((page, i) => <span key={i} className={cn("rounded py-1", i === index ? "bg-foreground font-bold text-background" : i < index ? "bg-muted" : "text-muted-foreground")}>{page}</span>)}
      </div>
      {POLICIES.map(({ id: policy, name, rule }) => {
        const { steps, faults } = simulatePages(list, frames, policy)
        const step = steps[index]
        return (
          <div key={policy} className="space-y-1.5 rounded-lg border p-2 text-sm">
            <div className="flex flex-wrap justify-between gap-x-3">
              <span><strong>{name}</strong> <span className="text-muted-foreground">echa a {rule}</span></span>
              <span className="tabular-nums">Fallos: <strong>{steps.slice(0, index + 1).filter(({ fault }) => fault).length}</strong><span className="text-muted-foreground"> de {faults}</span></span>
            </div>
            <div className="flex items-center gap-1.5">
              {step.frames.map((page, i) => (
                <span key={i} className={cn("flex size-9 items-center justify-center rounded-md border-2 font-semibold tabular-nums", page !== step.page ? "border-border" : step.fault ? "border-red-500 bg-red-500/15" : "border-emerald-500 bg-emerald-500/15")}>{page ?? ""}</span>
              ))}
              <span className="pl-1 text-muted-foreground">{step.fault ? (step.evicted === null ? "Hay hueco" : `Sale la ${step.evicted}`) : "Ya estaba"}</span>
            </div>
            <div className="grid grid-cols-12 gap-0.5" aria-hidden="true">
              {steps.map(({ fault }, i) => <span key={i} className={cn("h-1.5 rounded-full", i > index ? "bg-muted" : fault ? "bg-red-500" : "bg-emerald-500")} />)}
            </div>
          </div>
        )
      })}
      <Stepper count={list.length} index={index} onChange={setIndex} intervalMs={1100} firstNumber={1} />
      <StepNotes
        index={!last ? 0 : id === "favorita" ? 3 : frames === 3 ? 1 : 2}
        steps={[
          { title: "Sigue la secuencia hasta el final", note: "Rojo: la página no estaba y hay que ir al disco. Verde: ya estaba." },
          { title: "FIFO, 9; LRU, 10; el óptimo, 7", note: "Las páginas van en ciclo, que es el peor caso para LRU. Ahora prueba con 4 marcos y fíjate en FIFO." },
          { title: "FIFO falla más con más memoria", note: "Pasa de 9 a 10 fallos con un marco más: es la anomalía de Belady. LRU y el óptimo bajan, porque a ellos no les puede pasar." },
          { title: "FIFO echa a la que más se usa", note: "La página 1 se pide cada dos pasos. FIFO la echa porque lleva mucho tiempo dentro; LRU ve que se acaba de usar y la deja en paz." },
        ]}
      />
    </AnimationFrame>
  )
}
