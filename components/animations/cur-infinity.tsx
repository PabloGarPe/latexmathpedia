"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { another, DIGITS, FIRST_LIST, missing, partner, snake, withNew, type Pairing } from "@/lib/animations/infinity"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Slider, TimeControl, useClock } from "./plot"
import { Stats } from "./tec-diode"

const signed = (value: number) => (value ? String(value).replace("-", "−") : "0")
// Dos infinitos se comparan emparejando: a cada número, el suyo.
export function PairOff() {
  const [kind, setKind] = useState<Pairing>("pares")
  const [from, setFrom] = useState(0)
  return (
    <AnimationFrame title="A cada número, su pareja">
      <Choices label="Con qué se empareja" options={[{ id: "pares", text: "Solo los pares" }, { id: "enteros", text: "Y los negativos" }]} value={kind} onChange={setKind} />
      <div className="grid grid-cols-6 gap-1.5 text-center text-sm font-semibold tabular-nums">
        {Array.from({ length: 6 }, (_, i) => from + i).map((n, i) => (
          <div key={i} className="grid min-w-0 gap-1">
            <span className="rounded-md border border-blue-600/60 bg-blue-500/20 py-2">{n}</span>
            <span aria-hidden="true" className="text-muted-foreground">↕</span>
            <span className="rounded-md border border-orange-400 bg-orange-500/20 py-2">{signed(partner(kind, n))}</span>
          </div>
        ))}
      </div>
      <Slider label={<>Desde el <strong>{from}</strong></>} value={from} range={[0, 1000]} step={1} onChange={setFrom} />
      <StepNotes
        index={kind === "pares" ? 0 : 1}
        steps={[
          { title: "Hay tantos pares como números", note: "Parece que son la mitad. Pero a cada número le toca su doble, y no sobra nadie en ninguna de las dos filas, vayas hasta donde vayas." },
          { title: "Con los negativos, también", note: "Se van cogiendo de un lado y de otro: 0, −1, 1, −2, 2… Todos salen alguna vez." },
        ]}
      />
    </AnimationFrame>
  )
}

const SIZE = 7
const SNAKE = snake(SIZE)
const NUMBERED = SNAKE.filter(({ order }) => order !== null).length
// Las fracciones puestas en fila: se recorre la tabla en diagonal.
export function FractionSnake() {
  const clock = useClock(SNAKE.length, 9)
  const seen = Math.floor(clock.t)
  const last = SNAKE.slice(0, seen).filter(({ order }) => order !== null).at(-1)
  return (
    <AnimationFrame title="Todas las fracciones, en fila">
      <div className="mx-auto grid max-w-sm grid-cols-7 gap-1 text-center text-xs tabular-nums sm:text-sm">
        {Array.from({ length: SIZE * SIZE }, (_, i) => {
          const [down, up] = [Math.floor(i / SIZE) + 1, (i % SIZE) + 1]
          const place = SNAKE.findIndex((one) => one.up === up && one.down === down)
          const order = place >= 0 && place < seen ? SNAKE[place].order : undefined
          return (
            <span key={i} className={cn("relative grid aspect-square place-items-center rounded-md border transition-colors duration-300 motion-reduce:transition-none", order === undefined ? "border-border" : order === null ? "border-dashed text-muted-foreground line-through" : "border-orange-500 bg-orange-500/25", place >= 0 && place === seen - 1 && "ring-2 ring-orange-500")}>
              {up}/{down}
              {order != null && <span className="absolute top-0 left-1 text-[10px] leading-tight text-orange-700 dark:text-orange-400">{order}</span>}
            </span>
          )
        })}
      </div>
      <TimeControl clock={clock} play="Recorrer" label={() => <>Fracciones numeradas: <strong>{last?.order ?? 0}</strong></>} />
      <Stats items={[{ label: "La última", value: last ? `${last.up}/${last.down}` : "—", className: "text-orange-700 dark:text-orange-400" }, { label: "Su número", value: last?.order ?? "—" }]} />
      <StepNotes
        index={last?.order === NUMBERED ? 1 : 0}
        steps={[
          { title: "Si vas por filas, no pasas de la primera", note: "No se acaba nunca. En diagonal, en cambio, a cualquier fracción se llega tarde o temprano. Las repetidas, como 2/2, se saltan." },
          { title: "✓ Cada fracción tiene su número", note: "La tabla sigue sin fin a la derecha y hacia abajo, y el camino también. Hay tantas fracciones como números de contar." },
        ]}
      />
    </AnimationFrame>
  )
}

// Una lista de decimales y el número que nunca está: se cambia la diagonal.
export function DiagonalTrick() {
  const [list, setList] = useState(FIRST_LIST)
  const [row, setRow] = useState(0)
  const [rounds, setRounds] = useState(0)
  const fresh = missing(list)
  const cell = "grid h-8 min-w-0 place-items-center rounded font-mono text-sm tabular-nums"
  const grid = "grid grid-cols-[1.6rem_1.4rem_repeat(8,minmax(0,1fr))] items-center gap-1"
  return (
    <AnimationFrame title="El número que falta en tu lista">
      <div className="mx-auto grid max-w-md gap-1">
        {list.map((digits, i) => (
          <div key={i} className={cn(grid, "rounded-md", i === row && "bg-muted")}>
            <button type="button" aria-label={`Comparar con el número ${i + 1}`} aria-pressed={i === row} onClick={() => setRow(i)} className="grid h-8 cursor-pointer place-items-center rounded text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{i + 1}.º</button>
            <span className="text-right font-mono text-sm">0,</span>
            {digits.map((digit, k) => (
              <button key={k} type="button" aria-label={`Número ${i + 1}, cifra ${k + 1}: ${digit}. Cambiar`} onClick={() => { setRow(i); setList(list.map((one, a) => (a === i ? one.map((value, b) => (b === k ? (value + 1) % 10 : value)) : one))) }} className={cn(cell, "cursor-pointer border outline-none focus-visible:ring-2 focus-visible:ring-ring", i === k ? "border-blue-600 bg-blue-500/25 font-bold" : "border-border bg-background")}>{digit}</button>
            ))}
          </div>
        ))}
        <div className={cn(grid, "mt-2 border-t pt-3")}>
          <span className="text-center text-xs text-muted-foreground">✗</span>
          <span className="text-right font-mono text-sm">0,</span>
          {fresh.map((digit, k) => <span key={k} className={cn(cell, "border font-bold", k === row ? "border-orange-500 bg-orange-500/50" : "border-orange-400 bg-orange-500/15")}>{digit}</span>)}
        </div>
      </div>
      <Button type="button" size="sm" className="cursor-pointer" onClick={() => { setList(withNew(list)); setRow(0); setRounds(rounds + 1) }}>Vale, lo añado a la lista</Button>
      <StepNotes
        index={rounds ? 1 : 0}
        steps={[
          { title: `No es el ${row + 1}.º: falla en la cifra ${row + 1}`, note: <>El de abajo cambia cada cifra azul: donde hay un 5 pone un 6, y donde hay otra cosa, un 5. Aquí hay un {list[row][row]} y pone un {another(list[row][row])}. Pulsa cualquier cifra para cambiar la lista.</> },
          { title: "Y vuelve a faltar uno", note: `Ya está el primero, y todos han bajado un puesto. Pero la diagonal es otra y sale otro número que no está. Da igual cuántas veces lo hagas, o cuáles sean las ${DIGITS} cifras.` },
        ]}
      />
    </AnimationFrame>
  )
}
