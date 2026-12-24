"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { Button } from "@/components/ui/button"
import { useElementWidth } from "@/hooks/use-element-width"
import { addition, bitsOf, changes, firstData, flip, isEdge, PERIOD, sampled, settle, SLOTS, WORD, type Bit, type Latch } from "@/lib/animations/computer"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { format, Readout } from "./plot"

const GATE = 50
const ON = "stroke-orange-500 transition-colors duration-300"
const OFF = "stroke-muted-foreground/40 transition-colors duration-300"
const Wire = ({ d, on }: { d: string; on: Bit }) => <path d={d} fill="none" strokeWidth={on ? 3 : 2} strokeLinejoin="round" className={on ? ON : OFF} />

// Una puerta con sus entradas en y ± 13 y la salida en x + 50 (x + 58 si niega).
function Gate({ kind, x, y, on }: { kind: "AND" | "XOR" | "NOR"; x: number; y: number; on: Bit }) {
  const body = kind === "AND" ? `M${x} ${y - 20}h30a20 20 0 0 1 0 40h-30Z` : `M${x} ${y - 20}q14 20 0 40q34 0 ${GATE} -20q-16 -20 -${GATE} -20Z`
  const tone = on ? "fill-orange-500/20 stroke-orange-500" : "fill-card stroke-foreground/60"
  return (
    <g className="transition-colors duration-300">
      <path d={body} strokeWidth={2} className={tone} />
      {kind === "XOR" && <path d={`M${x - 7} ${y - 20}q14 20 0 40`} fill="none" strokeWidth={2} className={tone.replace("fill-orange-500/20", "")} />}
      {kind === "NOR" && <circle cx={x + GATE + 4} cy={y} r={4} strokeWidth={2} className={tone} />}
      <text x={x + 24} y={y + 4} textAnchor="middle" fontSize={11} className="fill-foreground font-semibold">{kind}</text>
    </g>
  )
}
const Label = ({ x, y, end, children }: { x: number; y: number; end?: boolean; children: string }) => <text x={x} y={y + 5} textAnchor={end ? "end" : "start"} fontSize={14} className="fill-foreground font-semibold tabular-nums">{children}</text>

const PAIRS = [[0, 0], [0, 1], [1, 0], [1, 1]] as const
// El sumador de un bit: el resultado es una XOR y el acarreo, una AND.
export function HalfAdder() {
  const [[a, b], setInputs] = useState<readonly [Bit, Bit]>([1, 0])
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const [sum, carry] = [(a ^ b) as Bit, (a & b) as Bit]
  const gate = Math.round(width * 0.48)
  const [left, forkA, forkB] = [48, 74, 100]
  return (
    <AnimationFrame title="Dos puertas que suman">
      <div className="flex gap-2">
        <Button type="button" size="sm" variant={a ? "default" : "outline"} aria-pressed={a === 1} className="w-20 cursor-pointer" onClick={() => setInputs([flip(a), b])}>A = {a}</Button>
        <Button type="button" size="sm" variant={b ? "default" : "outline"} aria-pressed={b === 1} className="w-20 cursor-pointer" onClick={() => setInputs([a, flip(b)])}>B = {b}</Button>
      </div>
      <div className="rounded-lg border bg-background"><div ref={ref} className="min-w-0 overflow-hidden">
        <svg width={width} height={190} role="img" aria-label={`A = ${a} y B = ${b} dan resultado ${sum} y acarreo ${carry}`} className="block">
          <Wire on={b} d={`M${left} 63H${gate + 5}M${forkB} 63V143H${gate}`} />
          <Wire on={a} d={`M${left} 37H${gate + 5}M${forkA} 37V117H${gate}`} />
          <Wire on={sum} d={`M${gate + GATE} 50H${width - 56}`} />
          <Wire on={carry} d={`M${gate + GATE} 130H${width - 56}`} />
          <circle cx={forkA} cy={37} r={3.5} className={a ? "fill-orange-500" : "fill-muted-foreground/50"} />
          <circle cx={forkB} cy={63} r={3.5} className={b ? "fill-orange-500" : "fill-muted-foreground/50"} />
          <Gate kind="XOR" x={gate} y={50} on={sum} />
          <Gate kind="AND" x={gate} y={130} on={carry} />
          <Label x={12} y={37}>{`A ${a}`}</Label>
          <Label x={12} y={63}>{`B ${b}`}</Label>
          <Label x={width - 12} y={50} end>{`S = ${sum}`}</Label>
          <Label x={width - 12} y={130} end>{`C = ${carry}`}</Label>
        </svg>
      </div></div>
      <div className="grid grid-cols-4 gap-1.5 text-center text-xs tabular-nums sm:text-sm">
        {PAIRS.map(([x, y]) => <button key={`${x}${y}`} type="button" onClick={() => setInputs([x, y])} className={cn("cursor-pointer rounded border-2 py-1.5 transition-colors duration-300", x === a && y === b ? "border-orange-500 bg-orange-500/20 font-bold" : "border-border bg-background text-muted-foreground")}>{x} + {y} = {x & y}{x ^ y}</button>)}
      </div>
      <StepNotes
        index={a + b}
        steps={[
          { title: "0 + 0 = 0", note: "No pasa corriente por ningún cable, y las dos salidas están a cero." },
          { title: "Uno de los dos: la suma es 1", note: "XOR se enciende cuando las entradas son distintas. No hay nada que llevarse." },
          { title: "1 + 1 = 10, y me llevo una", note: "XOR se apaga porque son iguales. AND se enciende: ese es el acarreo." },
        ]}
      />
    </AnimationFrame>
  )
}

const COLUMNS = [3, 2, 1, 0]
// Suma de cuatro bits: el acarreo pasa de una columna a la siguiente.
export function RippleAdder() {
  const [[a, b], setWords] = useState([7, 1])
  const [index, setIndex] = useState(0)
  const { stages, flags, result, signed, carryOut } = addition(a, b)
  const done = index === WORD
  const cell = "grid h-9 place-items-center rounded border-2 text-base font-semibold tabular-nums transition-colors duration-300"
  const row = (name: string, value: number, set: (value: number) => void) => [
    <span key={name} className="self-center text-sm font-semibold">{name}</span>,
    ...COLUMNS.map((i) => {
      const bit = bitsOf(value)[i]
      return <button key={`${name}${i}`} type="button" aria-label={`Bit ${i} de ${name}: ${bit}. Pulsa para cambiarlo`} onClick={() => set(value ^ (1 << i))} className={cn(cell, "cursor-pointer", i === index - 1 ? "border-orange-500" : "border-border", bit ? "bg-blue-500/20" : "bg-background")}>{bit}</button>
    }),
  ]
  const carryInto = (i: number) => (i <= index ? (i === 0 ? 0 : stages[i - 1].carryOut) : null)
  const outcome = (label: string, values: number[], ok: boolean) => (
    <div className={cn("rounded-lg border-2 p-2 transition-colors duration-300", !done ? "border-border" : ok ? "border-emerald-500 bg-emerald-500/10" : "border-red-500 bg-red-500/10")}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-semibold tabular-nums">{format(values[0], 0)} + {values[1] < 0 ? `(${format(values[1], 0)})` : values[1]} = {done ? `${format(values[2], 0)} ${ok ? "✓" : "✗"}` : "…"}</div>
    </div>
  )
  return (
    <AnimationFrame title="El acarreo, de columna en columna">
      <div className="grid grid-cols-[3.75rem_repeat(4,minmax(0,1fr))] gap-1.5 text-center">
        <span className="self-center text-xs text-muted-foreground">me llevo</span>
        {COLUMNS.map((i) => {
          const carry = carryInto(i)
          return <span key={i} className={cn("grid h-7 place-items-center rounded-full text-sm font-semibold transition-colors duration-300", carry ? "bg-orange-500/30" : "text-muted-foreground")}>{carry ?? ""}</span>
        })}
        {row("A", a, (value) => setWords([value, b]))}
        {row("B", b, (value) => setWords([a, value]))}
        <span className={cn("grid h-9 place-items-center rounded-full text-xs", done && carryOut ? "bg-orange-500/30 font-semibold" : "text-muted-foreground")}>{done ? `sobra ${carryOut}` : ""}</span>
        {COLUMNS.map((i) => <span key={i} className={cn(cell, i < index ? "border-emerald-500 bg-emerald-500/15" : "border-dashed border-border", i === index - 1 && "border-orange-500")}>{i < index ? stages[i].sum : ""}</span>)}
      </div>
      <div className="grid grid-cols-2 gap-2 text-sm">
        {outcome("Leídos como naturales", [a, b, result], !flags.c)}
        {outcome("Leídos con signo", signed, !flags.o)}
      </div>
      <Stepper count={WORD + 1} index={index} onChange={setIndex} intervalMs={1300} />
      <StepNotes
        index={index === 0 ? 0 : !done ? 1 : flags.c && flags.o ? 5 : flags.c ? 3 : flags.o ? 4 : 2}
        steps={[
          { title: "Cambia los bits que quieras", note: "Se suma por la derecha, como a mano. Cada columna necesita saber si la anterior se lleva una." },
          { title: index && !done ? `Columna ${index}: ${stages[index - 1].a} + ${stages[index - 1].b} + ${stages[index - 1].carryIn} = ${stages[index - 1].carryOut}${stages[index - 1].sum}` : "Columna", note: "El bit de la derecha se queda y el de la izquierda pasa a la columna siguiente." },
          { title: "✓ Cabe de las dos maneras", note: "El circuito no sabe si los números llevan signo. Aquí las dos lecturas son correctas." },
          { title: "✗ Se sale como natural: CF = 1", note: "Sobra un acarreo al final y no hay sitio para él. Con signo, en cambio, está bien." },
          { title: "✗ Se sale con signo: OF = 1", note: "Dos números del mismo signo han dado uno del contrario. Como naturales, en cambio, está bien." },
          { title: "✗ Se sale de las dos maneras", note: "CF = 1 y OF = 1. Con cuatro bits, ninguno de los dos resultados cabe." },
        ]}
      />
    </AnimationFrame>
  )
}

// Dos NOR que se alimentan una a otra: con S y R a cero, el valor se queda dando vueltas.
export function NorLatch() {
  const [state, setState] = useState<Latch>({ s: 0, r: 0, q: 0, nq: 1 })
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const { s, r, q, nq } = state
  const gate = Math.round(width * 0.42)
  const [out, fork, back] = [gate + GATE + 8, gate + GATE + 30, gate - 26]
  const press = (change: Partial<Latch>) => setState(settle({ ...state, ...change }))
  return (
    <AnimationFrame title="Una salida que vuelve a entrar">
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant={s ? "default" : "outline"} aria-pressed={s === 1} className="cursor-pointer" onClick={() => press({ s: flip(s) })}>{s ? "Suelta S" : "Pulsa S"}</Button>
        <Button type="button" size="sm" variant={r ? "default" : "outline"} aria-pressed={r === 1} className="cursor-pointer" onClick={() => press({ r: flip(r) })}>{r ? "Suelta R" : "Pulsa R"}</Button>
      </div>
      <div className="rounded-lg border bg-background"><div ref={ref} className="min-w-0 overflow-hidden">
        <svg width={width} height={210} role="img" aria-label={`S = ${s}, R = ${r}, Q = ${q}`} className="block">
          <Wire on={r} d={`M44 37H${gate + 5}`} />
          <Wire on={s} d={`M44 173H${gate + 5}`} />
          <Wire on={q} d={`M${out} 50H${width - 56}M${fork} 50V84L${back} 126V147H${gate + 5}`} />
          <Wire on={nq} d={`M${out} 160H${width - 56}M${fork} 160V126L${back} 84V63H${gate + 5}`} />
          <circle cx={fork} cy={50} r={3.5} className={q ? "fill-orange-500" : "fill-muted-foreground/50"} />
          <circle cx={fork} cy={160} r={3.5} className={nq ? "fill-orange-500" : "fill-muted-foreground/50"} />
          <Gate kind="NOR" x={gate} y={50} on={q} />
          <Gate kind="NOR" x={gate} y={160} on={nq} />
          <Label x={12} y={37}>{`R ${r}`}</Label>
          <Label x={12} y={173}>{`S ${s}`}</Label>
          <Label x={width - 12} y={50} end>{`Q = ${q}`}</Label>
          <Label x={width - 12} y={160} end>{`Q̅ = ${nq}`}</Label>
        </svg>
      </div></div>
      <StepNotes
        index={s && r ? 3 : s ? 1 : r ? 2 : q ? 4 : 0}
        steps={[
          { title: "Nadie pulsa nada, y Q sigue a 0", note: "Pulsa S y después suéltalo. Fíjate en qué pasa al soltar." },
          { title: "S pone Q a 1", note: "Ahora suéltalo. Una luz normal se apagaría." },
          { title: "R pone Q a 0", note: "Es el botón de borrar. Suéltalo y seguirá a cero." },
          { title: "✗ Las dos a la vez no vale", note: "Las dos salidas dan 0, y deberían ser contrarias. Suelta una." },
          { title: "Nadie pulsa nada, y Q sigue a 1", note: "Las entradas son las mismas que al principio y la salida no. Recuerda lo último que se pulsó." },
        ]}
      />
    </AnimationFrame>
  )
}

const [ROW, HIGH, LOW] = [58, 16, 44]
// El biestable D: la entrada cambia cuando quiere y la salida solo la mira en los flancos ascendentes.
export function ClockEdge() {
  const [data, setData] = useState(firstData)
  const [index, setIndex] = useState(10)
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const left = 34
  const unit = (width - left - 10) / SLOTS
  const x = (slot: number) => left + slot * unit
  const now = index + 1
  const seen = data.slice(0, now)
  const q = sampled(data).slice(0, now)
  const level = (row: number, value: Bit) => row * ROW + (value ? HIGH : LOW)
  const dataPath = seen.map((value, i) => `${i ? "V" : `M${x(0)} `}${level(0, value)}H${x(i + 1)}`).join("")
  // El reloj y Q cambian en mitad del hueco.
  const clock = Array.from({ length: SLOTS / PERIOD }, (_, i) => i * PERIOD + 1.5).filter((edge) => edge < now)
  const clockPath = `M${x(0)} ${level(1, 0)}` + clock.map((edge) => `H${x(edge)}V${level(1, 1)}H${x(Math.min(edge + 2, now))}${edge + 2 < now ? `V${level(1, 0)}` : ""}`).join("") + `H${x(now)}`
  const outputPath = `M${x(0)} ${level(2, 0)}` + q.map((value, i) => (isEdge(i) ? `H${x(i + 0.5)}V${level(2, value)}` : "")).join("") + `H${x(now)}`
  const same = data[index] === q[index]
  const isNow = isEdge(index)
  return (
    <AnimationFrame title="Solo mira cuando el reloj sube">
      <div className="rounded-lg border bg-background"><div ref={ref} className="min-w-0 overflow-hidden">
        <svg width={width} height={3 * ROW + 6} role="img" aria-label={`D ha cambiado ${changes(seen)} veces y Q, ${changes(q)}`} className="block">
          {clock.map((edge) => <line key={edge} x1={x(edge)} x2={x(edge)} y1={6} y2={3 * ROW} strokeDasharray="4 4" className="stroke-orange-500/70" />)}
          <path d={dataPath} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
          <path d={clockPath} fill="none" strokeWidth={2} className="stroke-muted-foreground" />
          <path d={outputPath} fill="none" strokeWidth={2.5} className="stroke-emerald-500" />
          {clock.map((edge) => <circle key={edge} cx={x(edge)} cy={level(0, data[edge - 0.5])} r={4.5} className="fill-orange-500" />)}
          {["D", "CLK", "Q"].map((name, row) => <text key={name} x={6} y={row * ROW + 35} fontSize={name.length > 1 ? 11 : 14} className="fill-foreground font-semibold">{name}</text>)}
        </svg>
      </div></div>
      <div className="grid justify-items-start gap-3 sm:flex sm:items-center sm:justify-between">
        <Button type="button" size="sm" className="cursor-pointer" onClick={() => setData(data.map((value, i) => (i >= index ? flip(value) : value)))}>Cambia D ahora</Button>
        <Readout items={[{ label: "D cambia:", value: changes(seen), tone: "exact" }, { label: "Q cambia:", value: changes(q), tone: "ok" }]} />
      </div>
      <Stepper count={SLOTS} index={index} onChange={setIndex} intervalMs={450} firstNumber={1} label="Instante" />
      <StepNotes
        index={isNow ? 0 : same ? 1 : 2}
        steps={[
          { title: `Flanco: Q copia lo que ve, un ${q[index]}`, note: "Es el único instante en que mira. Lo que hiciera D antes ya da igual." },
          { title: `Entre flancos, Q guarda su ${q[index]}`, note: "Pulsa «Cambia D ahora» y sigue adelante: Q no se moverá hasta el próximo flanco." },
          { title: `D vale ${data[index]}, y Q sigue en ${q[index]}`, note: "Si D vuelve atrás antes del próximo flanco, este cambio no habrá existido para Q." },
        ]}
      />
    </AnimationFrame>
  )
}
