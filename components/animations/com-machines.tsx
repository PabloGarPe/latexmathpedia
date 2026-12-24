"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { Button } from "@/components/ui/button"
import { BEAVER_ROWS, encode, FIRST_TRY, LONGEST, MACHINES, ones, RECORD, runBeaver, runSum, runTape, SLOTS, sub, SUM_LINES, type Choice, type Frame, type Rule } from "@/lib/animations/computability"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Readout, Slider } from "./plot"

const WIDTH = 13
const MACHINE_OPTIONS = MACHINES.map(({ id, text }) => ({ value: id, text }))
const ruleText = ({ from, read, write, act, to }: Rule) => sub(`T(${from}, `) + `${read}) = (${write}, ${act}, ` + sub(`${to})`)
const run = (rules: Rule[], numbers: number[]) => runTape(rules, encode(numbers), { width: WIDTH, origin: 1, limit: 200 })

// La cinta y, debajo, la cabeza con el estado en el que está.
function Tape({ frame, stopped }: { frame: Frame; stopped: boolean }) {
  return (
    <div className="overflow-hidden rounded-lg border bg-background py-3">
      <div className="grid" style={{ gridTemplateColumns: `repeat(${WIDTH}, minmax(0, 1fr))` }}>
        {frame.tape.map((cell, i) => (
          <span key={i} className={cn("grid h-9 place-items-center border-y border-r font-mono text-sm transition-colors duration-200 motion-reduce:transition-none sm:text-base", cell ? "bg-blue-500/20 font-bold" : "text-muted-foreground/60", i === frame.head && (stopped ? "bg-emerald-500/30" : "bg-orange-500/30"))}>{cell}</span>
        ))}
      </div>
      <div className="relative h-9">
        <div className="absolute top-0 flex flex-col items-center transition-[left] duration-300 motion-reduce:transition-none" style={{ left: `${(frame.head * 100) / WIDTH}%`, width: `${100 / WIDTH}%` }}>
          <span aria-hidden="true" className={cn("border-x-[6px] border-b-8 border-x-transparent", stopped ? "border-b-emerald-600" : "border-b-orange-500")} />
          <span className={cn("rounded px-1 text-xs leading-5 font-semibold text-white", stopped ? "bg-emerald-600" : "bg-orange-600")}>{sub(frame.state)}</span>
        </div>
      </div>
    </div>
  )
}

const ALL_RULES = MACHINES.flatMap((machine) => machine.rules)
// Una máquina de Turing paso a paso, con la regla que toca resaltada.
export function TuringTape() {
  const [id, setId] = useState("suma")
  const [x, setX] = useState(2)
  const [y, setY] = useState(1)
  const [index, setIndex] = useState(0)
  const machine = MACHINES.find((option) => option.id === id)!
  const { frames, halted } = run(machine.rules, machine.inputs === 2 ? [x, y] : [x])
  const frame = frames[index]
  const last = index === frames.length - 1
  const change = (update: () => void) => {
    update()
    setIndex(0)
  }
  const count = ones(frame.tape)
  return (
    <AnimationFrame title="Una cinta, una cabeza y unas reglas">
      <Choices label="Máquina" options={MACHINE_OPTIONS} value={id} onChange={(value) => change(() => setId(value))} />
      <div className="grid grid-cols-2 gap-4">
        <Slider label={`x = ${x}, son ${x + 1} unos`} value={x} range={[0, 3]} step={1} onChange={(value) => change(() => setX(value))} />
        <div className={machine.inputs === 2 ? undefined : "invisible"}>
          <Slider label={`y = ${y}, son ${y + 1} unos`} value={y} range={[0, 3]} step={1} onChange={(value) => change(() => setY(value))} />
        </div>
      </div>
      <Tape frame={frame} stopped={frame.rule < 0} />
      {/* El hueco de la máquina con más reglas: al cambiar de máquina no se mueve lo de debajo. */}
      <div className={cn("grid h-44 content-start font-mono", machine.rules.length > 6 ? "grid-cols-2 gap-1 text-[0.7rem] sm:text-xs" : "gap-2 text-center text-sm")}>
        {machine.rules.map((rule, i) => (
          <span key={i} className={cn("rounded border px-1.5 leading-4 whitespace-nowrap transition-colors duration-200", machine.rules.length > 6 ? "py-1" : "py-2.5", i === frame.rule ? "border-orange-500 bg-orange-500/20 font-bold" : "text-muted-foreground")}>{ruleText(rule)}</span>
        ))}
      </div>
      <Stepper count={frames.length} index={index} onChange={setIndex} intervalMs={700} />
      <Readout items={[{ label: "Unos en la cinta:", value: count, tone: frame.rule < 0 ? "ok" : "moving" }]} />
      <StepNotes
        index={frame.rule < 0 ? ALL_RULES.length : last && !halted ? ALL_RULES.length + 1 : ALL_RULES.indexOf(machine.rules[frame.rule])}
        steps={[
          ...ALL_RULES.map((rule) => ({ title: `En ${sub(rule.from)} lee un ${rule.read}`, note: rule.why })),
          { title: `Para en ${sub(frame.state)}, que es un estado final`, note: `El resultado es el número de unos que quedan: ${count}.` },
          { title: "Y así para siempre", note: "Aquí se acaba el dibujo, pero no la cinta. No hay resultado: se escribe ⊥." },
        ]}
      />
    </AnimationFrame>
  )
}

const VARIABLES = ["X₁", "X₂", "X₃"]
// La suma en los dos modelos de los apuntes, a la vez.
export function MachineAndProgram() {
  const [x, setX] = useState(2)
  const [y, setY] = useState(3)
  const [index, setIndex] = useState(0)
  const { frames } = run(MACHINES[0].rules, [x, y])
  const states = runSum(x, y)
  const total = Math.max(frames.length, states.length)
  const frame = frames[Math.min(index, frames.length - 1)]
  const state = states[Math.min(index, states.length - 1)]
  const [tapeDone, programDone] = [index >= frames.length - 1, index >= states.length - 1]
  const change = (update: () => void) => {
    update()
    setIndex(0)
  }
  const done = (finished: boolean, steps: number) => (finished ? `✓ ha parado, ${steps} pasos` : `paso ${index}`)
  return (
    <AnimationFrame title="La misma suma, en dos mundos">
      <div className="grid grid-cols-2 gap-4">
        <Slider label={`x = ${x}`} value={x} range={[0, 3]} step={1} onChange={(value) => change(() => setX(value))} />
        <Slider label={`y = ${y}`} value={y} range={[0, 3]} step={1} onChange={(value) => change(() => setY(value))} />
      </div>
      <div className="flex justify-between gap-2 text-xs"><span className="font-medium">Máquina de Turing</span><span className={cn("tabular-nums", tapeDone && "text-emerald-700 dark:text-emerald-400")}>{done(tapeDone, frames.length - 1)}</span></div>
      <Tape frame={frame} stopped={tapeDone} />
      <div className="flex justify-between gap-2 text-xs"><span className="font-medium">Programa While</span><span className={cn("tabular-nums", programDone && "text-emerald-700 dark:text-emerald-400")}>{done(programDone, states.length - 1)}</span></div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
        <div className="rounded-lg border bg-muted/40 p-1.5 font-mono text-xs leading-6">
          {SUM_LINES.map((line, i) => <div key={i} className={cn("rounded px-1.5 whitespace-pre transition-colors duration-200", i === state.line && !programDone && "bg-orange-500/20 font-bold")}>{sub(line)}</div>)}
        </div>
        <div className="grid content-center gap-1.5 text-sm">
          {VARIABLES.map((name, i) => (
            <div key={name} className={cn("flex items-center gap-2 rounded border px-2 py-1 tabular-nums transition-colors duration-200", i === 0 && programDone ? "border-emerald-500 bg-emerald-500/20" : "bg-background")}><span className="text-muted-foreground">{name}</span><strong className="w-4 text-right">{state.values[i]}</strong></div>
          ))}
        </div>
      </div>
      <Stepper count={total} index={index} onChange={setIndex} intervalMs={700} />
      <StepNotes
        index={tapeDone && programDone ? 2 : tapeDone || programDone ? 1 : 0}
        steps={[
          { title: "Los dos están en marcha", note: "Arriba se borran unos que sobran. Abajo se suma 1 a X₁ tantas veces como diga X₂." },
          { title: "Uno ha acabado antes", note: "La máquina tarda más si x es grande; el programa, si lo es y. Cada modelo tiene sus costes." },
          { title: `Los dos dicen ${x + y}`, note: `${x + y} unos en la cinta y un ${x + y} en X₁. No se parecen en nada y calculan la misma función.` },
        ]}
      />
    </AnimationFrame>
  )
}

const CYCLE = { write: [0, 1], act: ["I", "D", "H"], to: ["q0", "q1"] } as const
const SIZE = 2 * BEAVER_ROWS + 1
// Escribe tú las cuatro reglas: cada fila del dibujo es la cinta un paso después.
export function BeaverLab() {
  const [choices, setChoices] = useState<Choice[]>(FIRST_TRY)
  const { frames, halted } = runBeaver(choices)
  const count = ones(frames[frames.length - 1].tape)
  const turn = (i: number, key: keyof Choice) => {
    const options: readonly (string | number)[] = CYCLE[key]
    setChoices(choices.map((choice, k) => (k === i ? { ...choice, [key]: options[(options.indexOf(choice[key]) + 1) % options.length] } : choice)))
  }
  return (
    <AnimationFrame title="Escribe tú las reglas">
      <div className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
        {choices.map((choice, i) => {
          const [state, read] = SLOTS[i]
          const used = frames.some((frame) => frame.rule === i)
          return (
            <div key={i} className="flex items-center justify-between gap-2 text-sm">
              <span className={cn("font-mono text-xs whitespace-nowrap", !used && "text-muted-foreground")}>T({sub(state)}, {read}) =</span>
              <span className="flex gap-1">
                {([["write", String(choice.write), "Lo que escribe"], ["act", choice.act, "La acción"], ["to", sub(choice.to), "El estado siguiente"]] as const).map(([key, text, label]) => (
                  <Button key={key} type="button" size="sm" variant="outline" aria-label={`${label} en ${state} al leer ${read}: ${text}. Pulsa para cambiarlo`} className={cn("w-10 cursor-pointer px-0 font-mono", key === "to" && choice.act === "H" && "opacity-40")} onClick={() => turn(i, key)}>{text}</Button>
                ))}
              </span>
            </div>
          )
        })}
      </div>
      <div className="overflow-hidden rounded-lg border bg-background p-2">
        <svg viewBox={`0 0 ${SIZE} ${BEAVER_ROWS}`} className="block h-auto w-full" role="img" aria-label={halted ? `Para en ${frames.length - 1} pasos y deja ${count} unos` : "La máquina no para"}>
          {frames.map((frame, row) =>
            frame.tape.map((cell, i) => {
              const here = i === frame.head
              if (!cell && !here) return null
              return <rect key={`${row}-${i}`} x={i + 0.06} y={row + 0.06} width={0.88} height={0.88} rx={0.12} strokeWidth={0.14} className={cn(cell ? "fill-blue-500/70" : "fill-transparent", here ? "stroke-orange-500" : "stroke-none")} />
            }),
          )}
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Readout items={[{ label: "Pasos:", value: halted ? frames.length - 1 : "∞", tone: halted ? "ok" : "bad" }, { label: "Unos:", value: halted ? count : "⊥", tone: halted ? "ok" : "bad" }]} />
        <span className="flex gap-2">
          <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setChoices(FIRST_TRY)}>Reiniciar</Button>
          <Button type="button" size="sm" className="cursor-pointer" onClick={() => setChoices(RECORD)}>Ver el récord</Button>
        </span>
      </div>
      <StepNotes
        index={!halted ? 0 : count >= 4 ? 2 : 1}
        steps={[
          { title: "✗ Esta no para nunca", note: `Con solo dos estados se puede asegurar: la que no ha parado en ${LONGEST} pasos ya no para. No cuenta.` },
          { title: "✓ Para, pero se puede hacer mejor", note: "La cinta empieza vacía, y cada fila es un paso más. En naranja, la cabeza. Busca una que deje más unos." },
          { title: "✓ Cuatro unos: es el récord", note: "Ninguna máquina de dos estados deja más y para. Se sabe porque se han probado todas." },
        ]}
      />
    </AnimationFrame>
  )
}
