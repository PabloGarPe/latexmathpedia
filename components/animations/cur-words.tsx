"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { cheapestPath, morph, suggest } from "@/lib/animations/words"
import { editDistance } from "@/lib/tools/algorithms/dynamic"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, TimeControl, useClock } from "./plot"
import { Stats } from "./tec-diode"

const tidy = (text: string, size: number) => text.toLowerCase().replace(/[^\p{L}]/gu, "").slice(0, size)
export function WordField({ label, value, size, onChange }: { label: string; value: string; size: number; onChange: (value: string) => void }) {
  return (
    <label className="grid gap-1 text-sm">
      <span>{label}</span>
      <input value={value} maxLength={size} autoCapitalize="none" autoComplete="off" spellCheck={false} onChange={(event) => onChange(tidy(event.target.value, size))} className="w-full min-w-0 rounded-md border bg-background px-3 py-2 font-mono text-base outline-none focus-visible:ring-2 focus-visible:ring-ring" />
    </label>
  )
}

const LONGEST = 10
// De una palabra a otra con el mínimo de cambios.
export function WordMorph() {
  const [from, setFrom] = useState("vurro")
  const [to, setTo] = useState("zorros")
  const [step, setStep] = useState(0)
  const list = morph(from, to)
  const index = Math.min(step, list.length - 1)
  const { word, at, text } = list[index]
  const over = index === list.length - 1
  return (
    <AnimationFrame title="¿A cuántos cambios está?">
      <div className="grid grid-cols-2 gap-3">
        <WordField label="Has escrito" value={from} size={LONGEST} onChange={(next) => { setFrom(next); setStep(0) }} />
        <WordField label="Querías escribir" value={to} size={LONGEST} onChange={(next) => { setTo(next); setStep(0) }} />
      </div>
      <div className="mx-auto grid max-w-md grid-cols-10 gap-1" aria-label={word}>
        {Array.from({ length: LONGEST }, (_, i) => <span key={i} className={cn("grid h-11 place-items-center rounded-md border font-mono text-xl font-semibold transition-colors", i >= word.length ? "border-dashed border-border/60" : i === at ? "border-orange-500 bg-orange-500/25" : "border-border bg-background")}>{word[i] ?? ""}</span>)}
      </div>
      <Stepper count={list.length} index={index} onChange={setStep} label="Cambio" />
      <div className="h-6 truncate text-center text-sm font-medium">{text}</div>
      <Stats items={[{ label: "Distancia entre las dos", value: list.length - 1, className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={over ? 1 : 0}
        steps={[
          { title: "Solo se puede cambiar, meter o quitar una letra", note: "Cada una de esas tres cosas cuenta uno. Prueba con tus palabras." },
          { title: "✓ Y con menos no se puede", note: "Ese número mínimo es la distancia entre las dos palabras. Si son iguales, es cero." },
        ]}
      />
    </AnimationFrame>
  )
}

const PAIRS = [["aver", "haber"], ["silla", "sitio"], ["tonto", "monte"]] as const
// La tabla que calcula la distancia, casilla a casilla.
export function EditTable() {
  const [pair, setPair] = useState(0)
  const [from, to] = PAIRS[pair]
  const { table } = editDistance(to, from)
  const cells = (to.length + 1) * (from.length + 1)
  const clock = useClock(cells, 9)
  const seen = Math.floor(clock.t)
  const over = seen >= cells
  const path = cheapestPath(to, from).map(([i, j]) => `${i}-${j}`)
  const width = from.length + 1
  const last = seen - 1
  const [row, column] = [Math.floor(last / width), last % width]
  const looksAt = (i: number, j: number) => !over && last >= 0 && row > 0 && column > 0 && ((i === row - 1 && (j === column || j === column - 1)) || (i === row && j === column - 1))
  return (
    <AnimationFrame title="La tabla que lo calcula">
      <Choices label="Palabras" options={PAIRS.map(([a, b], i) => ({ value: i, text: `${a} → ${b}` }))} value={pair} onChange={(next) => { setPair(next); clock.set(0) }} />
      <div className="mx-auto grid w-fit gap-1 font-mono tabular-nums" style={{ gridTemplateColumns: `repeat(${width + 1}, 2.4rem)` }}>
        {["", "·", ...from].map((letter, i) => <span key={`h${i}`} className="grid h-9 place-items-center font-semibold">{letter}</span>)}
        {table.map((line, i) => [
          <span key={`v${i}`} className="grid h-9 place-items-center font-semibold">{i ? to[i - 1] : "·"}</span>,
          ...line.map((value, j) => {
            const order = i * width + j
            return <span key={`${i}-${j}`} className={cn("grid h-9 place-items-center rounded border transition-colors", over && path.includes(`${i}-${j}`) ? "border-orange-500 bg-orange-500/30 font-bold" : order === last && !over ? "border-orange-500 bg-orange-500/20" : looksAt(i, j) ? "border-blue-500 bg-blue-500/20" : "border-border")}>{order < seen ? value : ""}</span>
          }),
        ])}
      </div>
      <TimeControl clock={clock} play="Rellenar" label={() => <>Casillas: <strong>{seen}</strong> de {cells}</>} />
      <StepNotes
        index={over ? 1 : 0}
        steps={[
          { title: "Cada casilla compara dos trozos de palabra", note: "Dice cuántos cambios hay entre el principio de una y el principio de la otra. Solo mira a tres vecinas, en azul: la de arriba, la de la izquierda y la de la esquina." },
          { title: `✓ Abajo a la derecha está la respuesta: ${table[to.length][from.length]}`, note: "El camino naranja cuenta qué cambios han sido. En diagonal sin sumar es una letra que coincide." },
        ]}
      />
    </AnimationFrame>
  )
}

const SHOWN = 5
// Las palabras del diccionario más cercanas a lo que se escribe.
export function Suggest() {
  const [word, setWord] = useState("probavilidad")
  const list = suggest(word, SHOWN)
  const best = list[0]
  return (
    <AnimationFrame title="Un corrector muy pequeño">
      <WordField label="Escribe mal una palabra corriente" value={word} size={14} onChange={setWord} />
      <div className="grid gap-1.5">
        {list.map(({ word: one, distance }) => (
          <div key={one} className={cn("grid grid-cols-[minmax(0,1fr)_6.5rem] items-center gap-2 rounded-md border px-3 py-1.5 text-sm", distance === best.distance ? "border-orange-500 bg-orange-500/10 font-medium" : "border-border")}>
            <span className="truncate font-mono">{one}</span>
            <span className="flex items-center gap-1 tabular-nums">{Array.from({ length: Math.min(distance, 7) }, (_, i) => <span key={i} className="h-3 w-2 rounded-sm bg-blue-500/60" />)}<span className="ml-1 text-muted-foreground">{distance}</span></span>
          </div>
        ))}
      </div>
      <StepNotes
        index={best.distance === 0 ? 0 : list[1].distance === best.distance ? 1 : 2}
        steps={[
          { title: "✓ Está bien escrita", note: "Está en el diccionario, así que no hay nada que corregir. O sí: «haber» y «a ver» están bien las dos, y eso no lo sabe." },
          { title: "Hay varias igual de cerca", note: "Contar cambios no basta para decidir. Un corrector de verdad mira también las palabras de al lado y qué teclas están juntas." },
          { title: "La más cercana es la que querías", note: "Este se sabe algo más de doscientas palabras. Si la tuya no está, propondrá un disparate con toda seguridad." },
        ]}
      />
    </AnimationFrame>
  )
}
