"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { copyFrames, unfoldFrames, withCopies } from "@/lib/animations/paradigms"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Slider } from "./plot"
import { Stats } from "./tec-diode"
import { Label } from "./tpp-parts"

const range = (count: number) => Array.from({ length: count }, (_, i) => i)
const DEEPEST = 7
// `fact` con un hueco donde debería llamarse a sí misma: se rellena con copias, una dentro de otra.
export function FillTheHole() {
  const [copies, setCopies] = useState(2)
  const nested = `${"fact(".repeat(copies)}¿?${")".repeat(copies)}`
  return (
    <AnimationFrame title="Rellenar el hueco con copias">
      <div className="rounded-lg border bg-muted/40 px-3 py-2 font-mono text-[11px] leading-6 sm:text-sm">
        fact ≡ λ<Hole />. λn. if n ≤ 1 then 1 else n * <Hole /> (n − 1)
      </div>
      <Slider label={`${copies} ${copies === 1 ? "copia" : "copias"} de fact`} value={copies} range={[1, DEEPEST]} step={1} onChange={setCopies} />
      <div className="overflow-hidden font-mono text-xs whitespace-nowrap sm:text-sm">{nested}</div>
      <div className="grid grid-cols-5 gap-1.5 text-center text-sm tabular-nums sm:grid-cols-10">
        {range(10).map((n) => {
          const value = withCopies(copies, n)
          return (
            <div key={n} className={cn("rounded border py-1 transition-colors duration-300 motion-reduce:transition-none", value === null ? "border-red-300 bg-red-500/10 dark:border-red-900" : "border-emerald-500 bg-emerald-500/15")}>
              <div className="text-xs text-muted-foreground">n = {n}</div>
              <strong>{value ?? "¿?"}</strong>
            </div>
          )
        })}
      </div>
      <StepNotes
        index={copies === 1 ? 0 : copies === DEEPEST ? 2 : 1}
        steps={[
          { title: "Con una copia, solo los casos fáciles", note: "El 0 y el 1 salen sin usar el hueco. Para el 2 ya hay que llamar a alguien, y ahí no hay nadie." },
          { title: `Con ${copies} copias se llega hasta el ${copies}`, note: "Cada copia resuelve su parte y le pasa n − 1 a la siguiente. Cuando se acaban las copias, se acabó." },
          { title: "Siempre falta una", note: "Da igual cuántas pongas: habrá un número más grande. Harían falta infinitas copias, o algo que las fabrique cuando se pidan." },
        ]}
      />
    </AnimationFrame>
  )
}
const Hole = () => <span className="rounded border border-dashed border-orange-500 bg-orange-500/20 px-1 font-semibold">f</span>

const TURNS = 4
const FRAMES = copyFrames(TURNS)
type Kind = "plain" | "withF"
// Una función que se recibe a sí misma: la pareja vuelve a salir, y con `f` delante va dejando una `f` por vuelta.
export function SelfCopy() {
  const [kind, setKind] = useState<Kind>("plain")
  const [index, setIndex] = useState(1)
  const { turns, copying } = FRAMES[index]
  const withF = kind === "withF"
  const chip = "rounded border-2 border-orange-500 bg-orange-500/20 px-1 py-1 text-orange-800 dark:text-orange-300"
  const text = withF ? "λx. f (x x)" : "λx. x x"
  const block = "grid h-24 content-center rounded-lg border-2 px-1 text-center transition-[opacity,border-color] duration-300 motion-reduce:transition-none"
  return (
    <AnimationFrame title="Una función que se recibe a sí misma">
      <Choices label="Función" options={[{ id: "plain", text: "λx. x x" }, { id: "withF", text: "λx. f (x x)" }]} value={kind} onChange={(value) => { setKind(value); setIndex(1) }} />
      <div className="grid grid-cols-2 gap-2 font-mono text-[11px] sm:text-sm">
        <div className="space-y-1">
          <span className="font-sans text-xs font-medium">La función</span>
          <div className={cn(block, "border-blue-500 bg-blue-500/10")}>
            {copying ? (
              <div className="flex flex-col items-center gap-1 sm:flex-row sm:justify-center">
                {withF && <strong className="text-emerald-700 dark:text-emerald-400">f</strong>}
                <span className={chip}>{text}</span>
                <span className={chip}>{text}</span>
              </div>
            ) : (
              <span>{withF ? <>λx. <strong className="text-emerald-700 dark:text-emerald-400">f</strong> (<Slot /> <Slot />)</> : <>λx. <Slot /> <Slot /></>}</span>
            )}
          </div>
        </div>
        <div className="space-y-1">
          <span className="font-sans text-xs font-medium">Su argumento</span>
          <div className={cn(block, copying ? "border-dashed opacity-30" : "border-orange-500 bg-orange-500/10")}>{text}</div>
        </div>
      </div>
      <div className="space-y-1">
        <Label>Lo que se lleva escrito</Label>
        <div className="flex h-9 items-center gap-1 overflow-hidden rounded-lg border bg-background px-2 font-mono text-xs sm:text-sm">
          {withF && range(turns + (copying ? 1 : 0)).map((i) => <strong key={i} className="rounded border border-emerald-500 bg-emerald-500/20 px-1.5 text-emerald-800 dark:text-emerald-300">f</strong>)}
          <span className="whitespace-nowrap">( la pareja )</span>
        </div>
      </div>
      <Stepper count={FRAMES.length} index={index} onChange={setIndex} intervalMs={1600} />
      <StepNotes
        index={copying ? 1 : turns === 0 ? 0 : withF ? 3 : 2}
        steps={[
          { title: "A la derecha está su propia copia", note: "Aplicar la función es poner el argumento donde ponga x. Y hay dos huecos." },
          { title: "La copia entra en los dos huecos", note: "Quedan dos copias iguales, una al lado de la otra. Es decir: una función y su argumento." },
          { title: "Está todo como al principio", note: "Hay que volver a hacerlo, y otra vez, y otra. Es un bucle infinito, y nadie se ha llamado por su nombre." },
          { title: "Está como al principio, con otra f delante", note: "La pareja es una fábrica: cada vuelta deja una f y se queda lista para dar otra. Cambia f por fact y ya no faltan copias." },
        ]}
      />
    </AnimationFrame>
  )
}
const Slot = () => <span className="rounded border border-dashed border-orange-500 px-1">x</span>

const BIGGEST = 6
// `fix fact n`: baja pidiendo una copia cada vez y vuelve multiplicando.
export function FixFactorial() {
  const [n, setN] = useState(5)
  const [order, setOrder] = useState<"lazy" | "eager">("lazy")
  const [step, setStep] = useState(2)
  const lazy = order === "lazy"
  const frames = unfoldFrames(n)
  const count = lazy ? frames.length : BIGGEST
  const index = Math.min(step, count - 1)
  const { rows, going } = frames[Math.min(index, frames.length - 1)]
  const finished = lazy && index === count - 1
  const cell = "h-8 rounded border px-2 font-mono text-[11px] transition-colors duration-300 motion-reduce:transition-none sm:text-sm"
  return (
    <AnimationFrame title="El factorial, sin que nadie se llame por su nombre">
      <Choices label="Orden" options={[{ id: "lazy", text: "Copiar al usarla" }, { id: "eager", text: "Copiar antes" }]} value={order} onChange={(value) => { setOrder(value); setStep(0) }} />
      <Slider label={`fix fact ${n}`} value={n} range={[0, BIGGEST]} step={1} onChange={(value) => { setN(value); setStep(0) }} />
      <div className="grid h-56 content-start gap-1.5">
        {lazy
          ? rows.map((row, i) => (
              <div key={row.n} style={{ marginLeft: `${i * 3}%` }} className={cn("flex items-center justify-between", cell, row.value !== null ? "border-emerald-500 bg-emerald-500/15" : i === rows.length - 1 ? "border-orange-500 bg-orange-500/20" : "bg-background")}>
                <span>{row.n <= 1 ? `fact(fix fact) ${row.n}` : `${row.n} * (fix fact) ${row.n - 1}`}</span>
                <strong className="tabular-nums">{row.value ?? "…"}</strong>
              </div>
            ))
          : range(index + 1).map((i) => (
              <div key={i} className={cn("flex items-center overflow-hidden whitespace-nowrap", cell, i === index ? "border-orange-500 bg-orange-500/20" : "bg-background")}>{i < 4 ? `${"fact(".repeat(i)}fix fact${")".repeat(i)} ${n}` : `fact(fact(… ${i} veces …)) ${n}`}</div>
            ))}
      </div>
      <Stepper count={count} index={index} onChange={setStep} intervalMs={1100} />
      <Stats items={[{ label: "Copias de fact", value: lazy ? rows.length : index }, { label: "Resultado", value: finished ? rows[0].value : "…", className: finished ? "text-emerald-700 dark:text-emerald-400" : undefined }]} />
      <StepNotes
        index={!lazy ? (index < count - 1 ? 4 : 5) : finished ? 3 : going === "sube" ? 2 : rows.at(-1)!.n <= 1 ? 1 : 0}
        steps={[
          { title: "Para seguir hace falta otra copia", note: "fact usa su hueco, y en el hueco está fix fact. Al usarlo sale una copia nueva, con un número menos." },
          { title: "Aquí el hueco no se usa", note: "Con n = 1 la respuesta es 1 y no hay que llamar a nadie. No se piden más copias." },
          { title: "De vuelta, multiplicando", note: "Cada copia estaba esperando el resultado de la siguiente. Ya lo tiene." },
          { title: "✓ Las copias justas", note: "Han salido tantas como hacían falta, y nadie ha tenido que decir cuántas eran." },
          { title: "Primero quiere tener el argumento hecho", note: "El argumento es fix fact, que al calcularse da fact(fix fact), que lleva dentro otro fix fact. Y a ese también quiere hacerlo antes." },
          { title: "✗ No acaba nunca", note: "Ni ha mirado cuánto vale n. Fabrica copias sin que nadie las haya pedido." },
        ]}
      />
    </AnimationFrame>
  )
}
