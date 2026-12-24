"use client"

import { useState } from "react"
import { domAnimation, LazyMotion } from "motion/react"
import * as m from "motion/react-m"
import { Stepper } from "@/components/tools/stepper"
import { Button } from "@/components/ui/button"
import { useElementWidth } from "@/hooks/use-element-width"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { count, doubling, firstKeys, hex, INSTRUCTIONS, ORIGIN, schedule, TIME, trace, type Move, type Part, type Task } from "@/lib/animations/computer"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Slider } from "./plot"

const PHASES = ["Traer", "Entender", "Hacer"]
// Un programa en memoria y el bucle que lo ejecuta: traer, entender y hacer.
export function FetchLoop() {
  const [n, setN] = useState(2)
  const [index, setIndex] = useState(0)
  const { words, steps, result } = doubling(n)
  const step = steps[index]
  const previous = steps[index - 1]
  const last = index === steps.length - 1
  const jump = step.text.startsWith("BRNZ")
  const done = jump ? (step.zero ? "ZF = 1: el último resultado fue 0. No salta y sigue." : `ZF = 0: aún no ha llegado a 0. El PC vuelve a ${hex(step.pc)}.`) : `r0 = ${step.regs[0]} y r1 = ${step.regs[1]}. Y vuelta a empezar con la siguiente.`
  const register = (name: string, value: string, changed: boolean) => (
    <div key={name} className={cn("flex justify-between gap-2 rounded border-2 px-2 py-0.5 text-sm transition-colors duration-300", changed ? "border-orange-500 bg-orange-500/20" : "border-border bg-background")}><span className="text-muted-foreground">{name}</span><strong className="font-mono">{value}</strong></div>
  )
  const changed = (key: "pc" | "ir") => previous !== undefined && previous[key] !== step[key]
  return (
    <AnimationFrame title="Traer, entender, hacer">
      <Slider label={`El programa parte de ${n}`} value={n} range={[1, 3]} step={1} onChange={(value) => { setN(value); setIndex(0) }} />
      <div className="grid grid-cols-3 gap-1.5 text-center text-sm">
        {PHASES.map((name, i) => <span key={name} className={cn("rounded-full border-2 py-1 transition-colors duration-300", step.phase === i ? "border-orange-500 bg-orange-500/25 font-semibold" : "border-border text-muted-foreground")}>{name}</span>)}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] gap-3">
        <div className="space-y-1 font-mono text-xs sm:text-sm">
          <div className="grid grid-cols-[2.75rem_3rem_1fr] gap-1 px-1.5 font-sans text-xs text-muted-foreground"><span>Dónde</span><span>Qué hay</span><span>Significa</span></div>
          {words.map(({ address, word, text }) => (
            <div key={address} className={cn("grid h-8 grid-cols-[2.75rem_3rem_1fr] items-center gap-1 rounded border-2 px-1.5 transition-colors duration-300", step.at === address ? "border-orange-500 bg-orange-500/15" : "border-border bg-background")}>
              <span className="text-muted-foreground">{hex(address)}</span>
              <strong>{hex(word)}</strong>
              <span className="truncate">{text.replace("bucle", hex(ORIGIN + 1))}</span>
            </div>
          ))}
        </div>
        <div className="content-center space-y-1.5">
          {register("PC", hex(step.pc), changed("pc"))}
          {register("IR", step.ir === null ? "…" : hex(step.ir), changed("ir"))}
          {register("r0", String(step.regs[0]), previous !== undefined && previous.regs[0] !== step.regs[0])}
          {register("r1", String(step.regs[1]), previous !== undefined && previous.regs[1] !== step.regs[1])}
          {register("ZF", step.zero ? "1" : "0", previous !== undefined && previous.zero !== step.zero)}
        </div>
      </div>
      <Stepper count={steps.length} index={index} onChange={setIndex} intervalMs={1100} firstNumber={1} />
      <StepNotes
        index={last ? 3 : step.phase}
        steps={[
          { title: `El PC dice ${hex(step.at)}: trae lo que hay ahí`, note: "La CPU no sabe por dónde va el programa. Solo sabe lo que pone en el PC." },
          { title: `${hex(step.ir ?? 0)} significa ${step.text}`, note: "El número pasa al IR y se descifra. Mientras llegaba, el PC ya ha avanzado uno." },
          { title: `Hecho: ${step.text}`, note: done },
          { title: `Se acaba el programa: r1 = ${result}`, note: `Ha duplicado el ${n} contando hacia atrás. Para ello ha repetido lo mismo ${steps.length / 3} veces.` },
        ]}
      />
    </AnimationFrame>
  )
}

const OPTIONS = INSTRUCTIONS.map(({ value, text }) => ({ value, text }))
const FETCH_NOTES = [
  { title: "Trae la instrucción: pide la dirección", note: "El PC pasa por el bus al MAR y se pide la lectura. De paso, la ALU suma 1 a ese mismo valor." },
  { title: "Mientras llega, el PC avanza", note: "La memoria es más lenta que la CPU, así que se aprovecha el hueco. El código llega al MDR." },
  { title: "Ya está aquí: al IR", note: "El código va por el bus al registro de instrucción. Estos tres ciclos son iguales para todas." },
]
const RUN_NOTES: Record<string, { title: string; note: string }[]> = {
  resta: [
    { title: "Aparta r1", note: "Por el bus solo cabe un dato a la vez, y restar necesita dos. El primero espera en TMPE." },
    { title: "Pon r2 en el bus y resta", note: "La ALU tiene los dos: uno en TMPE y otro en el bus. El resultado se queda en TMPS." },
    { title: "Guarda el resultado en r1", note: "El bus ya está libre. Tres ciclos para una resta, y ninguno ha tocado la memoria." },
  ],
  leer: [
    { title: "Pide la dirección que guarda r2", note: "Los corchetes quieren decir eso: r2 no es el dato, es el sitio donde está el dato." },
    { title: "A esperar", note: "No hay nada que adelantar. La memoria busca y la CPU pierde un ciclo entero." },
    { title: "El dato va a r1", note: "Sale del MDR, cruza el bus y llega. Uno de los tres ciclos ha sido solo esperar." },
  ],
  escribir: [
    { title: "La dirección, al MAR", note: "r1 guarda el sitio donde hay que escribir. Todavía no se ha enviado el dato." },
    { title: "El dato, al MDR", note: "Son dos viajes porque el bus es el mismo para los dos. Se da la orden de escribir." },
    { title: "La memoria lo guarda", note: "La CPU espera un ciclo a que termine. Ahora el dato está en la posición 3A20." },
  ],
}
const NOTES = [...FETCH_NOTES, ...OPTIONS.flatMap(({ value }) => RUN_NOTES[value])]

const [BOX, HEIGHT] = [28, 250]
const ROWS: Record<Part, number> = { R1: 28, R2: 64, PC: 112, MAR: 170, MDR: 206, TMPS: 28, TMPE: 134, IR: 206 }
const LEFT_SIDE: Part[] = ["TMPS", "TMPE", "IR"]
const ALU = [74, 116]
const [MEMORY_CODE, MEMORY_DATA] = [134, 188]
// El camino de datos del Computador Teórico, ciclo a ciclo: todo pasa por un solo bus.
export function CpuBus() {
  const [id, setId] = useState("resta")
  const [index, setIndex] = useState(0)
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const reduced = useReducedMotion()
  const { cycles, word, address } = trace(id)
  const cycle = cycles[index]
  const before = cycles[index - 1]
  const column = Math.min(120, Math.floor((width - 38) / 3))
  const gap = (width - 3 * column - 8) / 3
  const [bus, right, memory] = [column + gap + 4, column + 2 * gap + 8, width - column]
  const middle = (y: number) => y + BOX / 2
  const memoryRow = cycle.parts.MAR === ORIGIN ? MEMORY_CODE : MEMORY_DATA
  const port = (part: Part) => ({ x: LEFT_SIDE.includes(part) ? column : right, y: middle(ROWS[part]) })
  const route = ({ from, to }: Move) => {
    if (from === "ALU") return `M${column / 2} ${ALU[0]}V${ROWS.TMPS + BOX + 3}`
    if (from === "TMPE" && to === "ALU") return `M${column / 2} ${ROWS.TMPE}V${ALU[1] + 3}`
    if (from === "MEM") return `M${memory} ${middle(memoryRow)}H${memory - gap / 2}V${middle(ROWS.MDR)}H${right + column + 3}`
    if (to === "MEM") return `M${right + column} ${middle(ROWS.MDR)}H${memory - gap / 2}V${middle(memoryRow)}H${memory - 3}`
    const start = port(from as Part)
    const end = to === "ALU" ? { x: column - 6, y: (ALU[0] + ALU[1]) / 2 + 8 } : port(to as Part)
    return `M${start.x} ${start.y}H${bus}V${end.y}H${end.x + (end.x > bus ? -3 : 3)}`
  }
  const asked = cycle.signals.includes("READ") || cycle.signals.includes("WRITE")
  const box = (part: Part) => {
    const x = LEFT_SIDE.includes(part) ? 0 : right
    const value = cycle.parts[part]
    const touched = cycle.moves.some((move) => move.to === part)
    const used = cycle.moves.some((move) => move.from === part)
    return (
      <g key={part}>
        <rect x={x + 1} y={ROWS[part]} width={column - 2} height={BOX} rx={5} strokeWidth={touched || used ? 2 : 1} className={cn("transition-colors duration-300", touched ? "fill-orange-500/25 stroke-orange-500" : used ? "fill-blue-500/20 stroke-blue-500" : "fill-card stroke-border")} />
        <text x={x + 7} y={ROWS[part] + 18} fontSize={11} className="fill-muted-foreground">{part}</text>
        <text x={x + column - 7} y={ROWS[part] + 18} textAnchor="end" fontSize={12} className="fill-foreground font-mono font-semibold">{value === null ? "—" : hex(value)}</text>
      </g>
    )
  }
  const cell = (y: number, at: number, value: number, tone: boolean) => (
    <g key={y}>
      <rect x={memory + 1} y={y} width={column - 2} height={BOX} rx={5} className={cn("transition-colors duration-300", tone ? "fill-orange-500/25 stroke-orange-500" : "fill-card stroke-border")} />
      <text x={memory + 7} y={y + 18} fontSize={11} className="fill-muted-foreground font-mono">{hex(at)}</text>
      <text x={memory + column - 7} y={y + 18} textAnchor="end" fontSize={12} className="fill-foreground font-mono font-semibold">{hex(value)}</text>
    </g>
  )
  return (
    <AnimationFrame title="Todo pasa por un solo bus">
      <Choices label="Instrucción" options={OPTIONS} value={id} onChange={(value) => { setId(value); setIndex(0) }} />
      <div className="rounded-lg border bg-background p-2"><div ref={ref} className="min-w-0 overflow-hidden">
        <svg width={width} height={HEIGHT} role="img" aria-label={`Ciclo ${index + 1}: ${NOTES[index].title}`} className="block">
          {(Object.keys(ROWS) as Part[]).map((part) => <line key={part} x1={port(part).x} x2={bus} y1={port(part).y} y2={port(part).y} className="stroke-border" strokeWidth={2} />)}
          <rect x={bus - 4} y={22} width={8} height={HEIGHT - 34} rx={4} className={cycle.bus === null ? "fill-muted-foreground/30" : "fill-orange-500/40"} />
          <text x={bus} y={15} textAnchor="middle" fontSize={11} className="fill-foreground font-mono font-semibold">{cycle.bus === null ? "libre" : hex(cycle.bus)}</text>
          <text x={memory + column / 2} y={MEMORY_CODE - 8} textAnchor="middle" fontSize={11} className="fill-muted-foreground">Memoria</text>
          <path d={`M4 ${ALU[1]}L${column * 0.2} ${ALU[0]}H${column * 0.8}L${column - 4} ${ALU[1]}Z`} className={cn("transition-colors duration-300", cycle.moves.some(({ to }) => to === "ALU") ? "fill-orange-500/25 stroke-orange-500" : "fill-card stroke-border")} />
          <text x={column / 2} y={(ALU[0] + ALU[1]) / 2 + 5} textAnchor="middle" fontSize={12} className="fill-foreground font-semibold">ALU</text>
          {(Object.keys(ROWS) as Part[]).map(box)}
          {cell(MEMORY_CODE, ORIGIN, word, asked && memoryRow === MEMORY_CODE)}
          {cell(MEMORY_DATA, address, cycle.data, (asked && memoryRow === MEMORY_DATA) || (before !== undefined && before.data !== cycle.data))}
          {asked && <path d={`M${right + column} ${middle(ROWS.MAR)}H${memory - gap / 2}V${middle(memoryRow)}H${memory}`} fill="none" strokeWidth={2} strokeDasharray="4 3" className="stroke-blue-500" />}
          <LazyMotion features={domAnimation} strict>
            {cycle.moves.map((move, i) => (
              <m.path key={`${id}-${index}-${i}`} d={route(move)} fill="none" strokeWidth={3} strokeLinejoin="round" className="stroke-orange-500" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: move.from === "ALU" ? 0.3 : 0.7, delay: move.from === "ALU" ? 0.7 : 0, ease: "easeInOut" }} />
            ))}
          </LazyMotion>
        </svg>
      </div></div>
      <div className="flex h-[4.75rem] flex-wrap sm:h-[3.25rem] content-start gap-1 font-mono text-[0.7rem]">
        {cycle.signals.length ? cycle.signals.map((signal) => <span key={signal} className="h-6 rounded border bg-muted/40 px-1.5 leading-[1.4rem]">{signal}</span>) : <span className="font-sans text-xs leading-6 text-muted-foreground">Ninguna señal: ciclo de espera</span>}
      </div>
      <Stepper count={cycles.length} index={index} onChange={setIndex} intervalMs={2400} firstNumber={1} label="Ciclo" />
      <StepNotes steps={NOTES} index={index < 3 ? index : index + 3 * OPTIONS.findIndex(({ value }) => value === id)} />
    </AnimationFrame>
  )
}

const TASKS: Record<Task, string> = { trabajo: "bg-emerald-500", pregunta: "bg-muted-foreground/30", lee: "bg-blue-500", salva: "bg-orange-400", rutina: "bg-blue-500", vuelve: "bg-orange-400" }
const LEGEND = [["bg-emerald-500", "trabaja"], ["bg-muted-foreground/30", "pregunta"], ["bg-blue-500", "lee la tecla"], ["bg-orange-400", "guarda y vuelve"]]
// La misma CPU con las mismas pulsaciones: preguntando sin parar o esperando a que la avisen.
export function PollOrInterrupt() {
  const [keys, setKeys] = useState(firstKeys)
  const [index, setIndex] = useState(9)
  const [asking, told] = [schedule(keys, true), schedule(keys, false)]
  const past = (tasks: Task[]) => tasks.slice(0, index + 1)
  const now = told[index]
  const row = (label: string, tone: (time: number) => string, detail: string) => (
    <div className="space-y-1">
      <div className="flex justify-between gap-2 text-xs"><span className="font-medium">{label}</span><span className="text-muted-foreground tabular-nums">{detail}</span></div>
      <div className="grid gap-px" style={{ gridTemplateColumns: `repeat(${TIME}, minmax(0, 1fr))` }}>
        {Array.from({ length: TIME }, (_, time) => <span key={time} className={cn("h-7 rounded-sm transition-colors duration-200", time > index ? "border border-dashed border-border" : tone(time), time === index && "ring-2 ring-foreground/60")} />)}
      </div>
    </div>
  )
  return (
    <AnimationFrame title="Preguntar o que te avisen">
      {row("Teclado", (time) => (keys.includes(time) ? "bg-orange-600" : "bg-muted"), `pulsaciones: ${keys.filter((time) => time <= index).length}`)}
      {row("CPU que pregunta", (time) => TASKS[asking[time]], `trabajo: ${count(past(asking), "trabajo")} de ${index + 1}`)}
      {row("CPU con interrupciones", (time) => TASKS[told[time]], `trabajo: ${count(past(told), "trabajo")} de ${index + 1}`)}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {LEGEND.map(([tone, text]) => <span key={text} className="flex items-center gap-1.5"><span className={cn("size-3 rounded-sm", tone)} />{text}</span>)}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={keys.includes(index)} onClick={() => setKeys([...keys, index])}>Pulsa una tecla ahora</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => { setKeys([]); setIndex(0) }}>Empezar sin teclas</Button>
      </div>
      <Stepper count={TIME} index={index} onChange={setIndex} intervalMs={500} firstNumber={1} label="Instante" />
      <StepNotes
        index={now === "trabajo" ? 0 : now === "salva" ? 1 : now === "rutina" ? 2 : 3}
        steps={[
          { title: "Una trabaja y la otra pregunta", note: "«¿Hay tecla?» «No.» «¿Hay tecla?» Preguntar ocupa todo el tiempo de la CPU de arriba." },
          { title: "Avisan: guarda por dónde iba", note: "Termina la instrucción en curso y deja en la pila el PC y los bits de estado." },
          { title: "Ejecuta la rutina que lee la tecla", note: "Es un trozo de programa que solo se usa cuando el teclado lo pide." },
          { title: "Recupera lo guardado y sigue", note: "El programa interrumpido continúa donde estaba, sin enterarse de nada." },
        ]}
      />
    </AnimationFrame>
  )
}
