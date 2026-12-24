"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { Button } from "@/components/ui/button"
import { contrary, copyInto, INPUTS, PROPERTIES, sub, TABLE, toggleCell, turns, WAITING } from "@/lib/animations/computability"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Readout, Slider } from "./plot"

const PROGRAMS = WAITING.map(({ id, text }) => ({ value: id, text }))
// Un programa con treinta entradas distintas, y la paciencia que se tenga para esperar.
export function WaitingRoom() {
  const [id, setId] = useState("dos")
  const [patience, setPatience] = useState(6)
  const program = WAITING.find((option) => option.id === id)!
  const results = INPUTS.map((input) => turns(program, input))
  const stopped = results.filter((count) => count !== null && count <= patience).length
  const all = stopped === INPUTS.length
  const never = results.filter((count) => count === null).length
  return (
    <AnimationFrame title="¿Cuánto esperas antes de rendirte?">
      <Choices label="Programa" options={PROGRAMS} value={id} onChange={setId} />
      <div className="h-[4.75rem] rounded-lg border bg-muted/40 px-3 py-2 font-mono text-xs leading-5">
        {program.lines.map((line) => <div key={line} className="whitespace-pre-wrap">{sub(line)}</div>)}
      </div>
      <Slider label={`Espero ${patience} ${patience === 1 ? "vuelta" : "vueltas"}`} value={patience} range={[0, 120]} step={1} onChange={setPatience} />
      <div className="grid grid-cols-10 gap-1" role="img" aria-label={`Han parado ${stopped} de ${INPUTS.length} entradas`}>
        {INPUTS.map((input, i) => {
          const done = results[i] !== null && results[i]! <= patience
          return <span key={input} className={cn("grid h-9 place-items-center rounded border text-sm tabular-nums transition-colors duration-200", done ? "border-emerald-500 bg-emerald-500/20 font-semibold" : "border-dashed bg-background text-muted-foreground")}>{input}</span>
        })}
      </div>
      <Readout items={[{ label: "Han parado:", value: stopped, tone: "ok" }, { label: "No se sabe:", value: INPUTS.length - stopped, tone: all ? "neutral" : "moving" }]} />
      <StepNotes
        index={all ? 0 : stopped + never === INPUTS.length ? 2 : 1}
        steps={[
          { title: "Han parado todas", note: "Cada número es una entrada. Cuando una para, lo sabes seguro: lo has visto." },
          { title: "¿Las grises van a parar?", note: "Solo sabes que todavía no lo han hecho. Quizá falte una vuelta, o quizá no acaben nunca. Desde fuera se ven igual." },
          { title: "Estas ya no van a parar", note: "Pero no lo dice la espera: lo dices tú, mirando el código. Los pares saltan del 2 al 0 y se quedan ahí." },
        ]}
      />
    </AnimationFrame>
  )
}

// La tabla de todos los programas y el que lleva la contraria en la diagonal.
export function DiagonalTable() {
  const [table, setTable] = useState(TABLE)
  const [copied, setCopied] = useState<number | null>(null)
  const d = contrary(table)
  const cell = (halts: boolean) => (halts ? "✓" : "∞")
  return (
    <AnimationFrame title="El programa que lleva la contraria">
      <div className="grid grid-cols-[4.25rem_repeat(6,minmax(0,1fr))] gap-1 text-center text-sm">
        <span className="self-end text-xs text-muted-foreground">entrada</span>
        {table.map((_, j) => <span key={j} className="text-xs text-muted-foreground">{j}</span>)}
        {table.map((row, i) => [
          <Button key={`b${i}`} type="button" size="sm" variant="outline" aria-label={`Copiar D en la fila ${i}`} className={cn("h-9 cursor-pointer px-0 text-xs", copied === i && "border-orange-500")} onClick={() => { setTable(copyInto(table, i)); setCopied(i) }}>{sub(`P${i}`)} ← D</Button>,
          ...row.map((halts, j) => (
            <button
              key={`${i}-${j}`}
              type="button"
              aria-label={`P${i} con entrada ${j}: ${halts ? "para" : "no para"}. Pulsa para cambiarlo`}
              onClick={() => { setTable(toggleCell(table, i, j)); setCopied(null) }}
              className={cn("h-9 cursor-pointer rounded border-2 transition-colors duration-300 motion-reduce:transition-none", i === j ? "border-orange-500 bg-orange-500/20 font-bold" : copied === i ? "border-emerald-300 dark:border-emerald-800 bg-emerald-500/15" : "border-border bg-background")}
            >
              {cell(halts)}
            </button>
          )),
        ])}
        <span className="flex items-center justify-center text-base font-bold">D</span>
        {d.map((halts, j) => <span key={j} className={cn("grid h-9 place-items-center rounded border-2 font-bold transition-colors duration-300", copied === null ? "border-blue-500 bg-blue-500/15" : j === copied ? "border-red-500 bg-red-500/20" : "border-emerald-300 dark:border-emerald-800 bg-emerald-500/15")}>{cell(halts)}</span>)}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>✓ para · ∞ no para</span>
        <Button type="button" size="sm" variant="ghost" className="cursor-pointer" onClick={() => { setTable(TABLE); setCopied(null) }}>Reiniciar</Button>
      </div>
      <StepNotes
        index={copied === null ? 0 : 1}
        steps={[
          { title: "D hace lo contrario de la diagonal", note: "Con la entrada 0 lleva la contraria a P₀; con la 1, a P₁; y así con todos. Cambia casillas, o intenta meter a D en una fila." },
          { title: copied === null ? "Casi" : `Has escrito D en ${sub(`P${copied}`)}, y ya no es D`, note: `Coinciden en todo menos en la entrada ${copied ?? 0}. Al cambiar la fila ha cambiado la diagonal, y D ha vuelto a llevar la contraria.` },
        ]}
      />
    </AnimationFrame>
  )
}

const CASES = [{ value: "si" as const, text: "P para con a" }, { value: "no" as const, text: "P no para con a" }]
const PROPERTY_OPTIONS = PROPERTIES.map(({ value, text }) => ({ value, text }))
// Si alguien supiera reconocer una propiedad del comportamiento, sabría decir si un programa para.
export function PerfectDetector() {
  const [id, setId] = useState<(typeof PROPERTIES)[number]["value"]>("virus")
  const [halts, setHalts] = useState<"si" | "no">("si")
  const [index, setIndex] = useState(1)
  const property = PROPERTIES.find((option) => option.value === id)!
  const reaches = halts === "si"
  const answer = !property.semantic || reaches
  const box = (at: number, title: string, body: string, tone: string) => (
    <div className={cn("grid min-h-[4.75rem] content-center rounded-lg border-2 p-2 text-center text-sm transition-opacity duration-300 motion-reduce:transition-none", index >= at ? tone : "border-dashed opacity-30")}>
      <span className="text-xs text-muted-foreground">{title}</span>
      <span className="font-medium">{index >= at ? body : "…"}</span>
    </div>
  )
  return (
    <AnimationFrame title="Usar el detector perfecto para otra cosa">
      <Choices label="Lo que detecta" options={PROPERTY_OPTIONS} value={id} onChange={setId} />
      <Choices label="El programa P" options={CASES} value={halts} onChange={setHalts} />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-stretch gap-3">
        <div className="rounded-lg border bg-muted/40 p-1.5 font-mono text-xs leading-6">
          <div className="px-1.5 font-sans text-muted-foreground">Programa Q</div>
          {["begin", "  P(a)", property.last, "end"].map((line, i) => (
            <div key={i} className={cn("rounded px-1.5 whitespace-pre transition-colors duration-300", index >= 1 && i === 1 && (reaches ? "bg-emerald-500/15" : "bg-orange-500/25 font-bold"), index >= 1 && i > 1 && (reaches ? "bg-emerald-500/15" : "text-muted-foreground line-through"))}>{sub(line)}</div>
          ))}
        </div>
        <div className={cn("grid w-28 content-center rounded-lg border p-2 text-center text-sm transition-opacity duration-300 sm:w-44", index < 1 && "opacity-30")}>{index < 1 ? "…" : reaches ? "P(a) acaba y se llega a la última línea" : "P(a) no acaba: de ahí no se pasa"}</div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {box(2, `¿${property.text}? El detector dice`, answer ? "Sí" : "No", answer ? "border-emerald-500 bg-emerald-500/10" : "border-red-500 bg-red-500/10")}
        {box(3, "Y entonces sabemos que", !property.semantic ? "nada nuevo sobre P" : reaches ? "P para con a" : "P no para con a", property.semantic ? "border-orange-500 bg-orange-500/15" : "border-border")}
      </div>
      <Stepper count={4} index={index} onChange={setIndex} intervalMs={2600} firstNumber={1} />
      <StepNotes
        index={index === 3 && !property.semantic ? 4 : index}
        steps={[
          { title: "Fabrica un programa Q", note: "Primero ejecuta P con la entrada a, que es lo que nos intriga. Después, una línea más. Escribirlo es fácil, aunque no sepamos si P para." },
          { title: "Lo que hace Q depende de P", note: reaches ? property.yes : property.no },
          { title: "Pregunta al detector por Q", note: "Si es perfecto, siempre contesta, y siempre acierta." },
          { title: "✗ Acabas de resolver la parada", note: "La respuesta sobre Q dice si P para. Eso no lo puede saber ningún programa, así que el detector no existe." },
          { title: "✓ Este detector sí existe", note: "Contesta lo mismo pare P o no pare: basta con leer el texto. No habla de lo que hace el programa." },
        ]}
      />
    </AnimationFrame>
  )
}
