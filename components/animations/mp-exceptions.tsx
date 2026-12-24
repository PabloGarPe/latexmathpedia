"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { CALLS, climbFrames, fall, mustDeclare, NETS } from "@/lib/animations/java"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices } from "./plot"
import { Label } from "./tpp-parts"

const NOTHING = "ninguna"
const THROWN = [NOTHING, "IllegalArgumentException", "NullPointerException", "IOException"]
const CONSOLE_LINES = 3
const chip = "rounded border px-1 font-mono text-[10px] whitespace-nowrap transition-colors duration-300 motion-reduce:transition-none sm:text-xs"
// La excepción abandona métodos hacia arriba hasta que un `catch` encaja; los `finally` se ejecutan por el camino.
export function ExceptionClimb() {
  const [exception, setException] = useState("NullPointerException")
  const [step, setStep] = useState(4)
  const thrown = exception === NOTHING ? null : exception
  const frames = climbFrames(thrown)
  const index = Math.min(step, frames.length - 1)
  const frame = frames[index]
  const { stage, at, open, output } = frame
  const notes = ["llama", "lanza", "no encaja", "captura", "finally", "finally volando", "vuelve", "muere", "acaba"]
  return (
    <AnimationFrame title="Una excepción que sube">
      <Label>pedirNumero() lanza…</Label>
      <Choices label="Excepción" options={THROWN.map((id) => ({ id, text: id === NOTHING ? "Ninguna" : id }))} value={exception} onChange={(value) => { setException(value); setStep(0) }} />
      <div className="relative grid gap-1.5">
        {CALLS.map((call, i) => {
          const isOpen = i < open
          const here = i === at
          return (
            <div key={call.name} style={{ marginLeft: `${i * 2.5}%` }} className={cn("h-16 rounded-lg border-2 px-2 py-1.5 transition-[opacity,border-color,background-color] duration-300 motion-reduce:transition-none", !isOpen ? "border-dashed opacity-35" : !here ? "bg-background" : stage === "muere" ? "border-red-500 bg-red-500/10" : frame.thrown ? "border-orange-500 bg-orange-500/10" : "border-blue-500 bg-blue-500/10")}>
              <div className="font-mono text-[11px] font-semibold sm:text-sm">{call.name}()</div>
              <div className="mt-1 flex gap-1.5">
                {call.catches && <span className={cn(chip, here && stage === "captura" ? "border-emerald-500 bg-emerald-500/25" : here && stage === "no encaja" ? "border-red-500 bg-red-500/20 line-through" : "bg-muted/50")}>catch ({call.catches})</span>}
                {call.finally && <span className={cn(chip, here && stage === "finally" ? "border-emerald-500 bg-emerald-500/25" : "bg-muted/50")}>finally</span>}
                {!call.catches && !call.finally && <span className="text-[11px] text-muted-foreground">sin try</span>}
              </div>
            </div>
          )
        })}
        <div style={{ transform: `translateY(calc(${at} * (4rem + 0.375rem)))` }} className={cn("absolute top-1.5 right-2 rounded bg-orange-500 px-1.5 font-mono text-[10px] leading-5 font-semibold text-black transition-[transform,opacity] duration-500 motion-reduce:transition-none sm:text-xs sm:leading-6", (!frame.thrown || !thrown) && "opacity-0")}>{thrown ?? "nada"}</div>
      </div>
      <div className="space-y-1">
        <Label>Lo que sale por pantalla</Label>
        <div className="rounded-lg border bg-muted/40 px-2 py-1.5 font-mono text-[10px] leading-5 sm:text-xs">
          {Array.from({ length: CONSOLE_LINES }, (_, i) => <div key={i} className={cn("truncate", output[i]?.startsWith("Exception") && "text-red-700 dark:text-red-400")}>{output[i] ?? "\u00a0"}</div>)}
        </div>
      </div>
      <Stepper count={frames.length} index={index} onChange={setStep} intervalMs={1300} firstNumber={1} />
      <StepNotes
        index={notes.indexOf(stage === "finally" && frame.thrown ? "finally volando" : stage)}
        steps={[
          { title: "Cada método espera al que ha llamado", note: "Todos los de arriba están a medias, en la línea de la llamada." },
          { title: "Se lanza", note: "pedirNumero() se acaba aquí mismo. No devuelve nada, y como no tiene try, la excepción sale hacia quien lo llamó." },
          { title: "Este catch no es para ella", note: "Solo coge las de su tipo, o las que hereden de él. Esta pasa de largo." },
          { title: "✓ Aquí encaja", note: "Se ejecuta el catch y la excepción desaparece. El programa sigue desde aquí, no desde donde se lanzó." },
          { title: "finally, y todo en orden", note: "Se ejecuta también cuando no ha pasado nada, o cuando ya está resuelto." },
          { title: "finally se ejecuta aunque la excepción siga subiendo", note: "El método se va a abandonar, pero antes recoge lo suyo. Por eso los ficheros se cierran aquí." },
          { title: "De aquí para arriba, como si nada", note: "El método ha terminado con normalidad y quien lo llamó sigue por la línea siguiente." },
          { title: "✗ Nadie la ha querido", note: thrown && mustDeclare(thrown) ? "Ha salido de main y el programa se cae. Esta es comprobada: Java te habría obligado a poner throws en los cuatro métodos." : "Ha salido de main y el programa se cae, con la lista de métodos por los que ha pasado." },
          { title: "✓ El programa acaba bien", note: thrown ? "main no se ha enterado de que hubo un problema." : "Sin excepciones, los catch no hacen nada. Los finally, sí." },
        ]}
      />
    </AnimationFrame>
  )
}

const FALLING = ["NumberFormatException", "NullPointerException", "IOException", "OutOfMemoryError"]
// Los `catch` son redes puestas una debajo de otra: para la primera que encaje.
export function CatchNets() {
  const [thrown, setThrown] = useState("NullPointerException")
  const [order, setOrder] = useState<"good" | "bad">("good")
  const catches = order === "good" ? NETS : [...NETS].reverse()
  const { handledBy, unreachable, chain } = fall(thrown, catches)
  const good = order === "good"
  return (
    <AnimationFrame title="Varios catch seguidos">
      <Choices label="Excepción" options={FALLING.map((id) => ({ id, text: id }))} value={thrown} onChange={setThrown} />
      <Choices label="Orden de los catch" options={[{ id: "good", text: "De concreto a general" }, { id: "bad", text: "Al revés" }]} value={order} onChange={setOrder} />
      <div className="space-y-1">
        <Label>Qué es, de abajo arriba</Label>
        <div className="flex h-[3.25rem] flex-wrap content-start gap-1">
          {chain.map((name) => <span key={name} className={cn(chip, "h-fit py-0.5", handledBy !== null && name === catches[handledBy] ? "border-emerald-500 bg-emerald-500/20" : "bg-muted/50")}>{name}</span>)}
        </div>
      </div>
      <div className="space-y-1.5">
        {catches.map((name, i) => {
          const useless = unreachable.some((item) => item.index === i)
          const caught = handledBy === i
          return (
            <div key={i} className={cn("flex h-9 items-center justify-between gap-1 rounded-lg border-2 px-1.5 sm:px-2 transition-[opacity,background-color,border-color] duration-300 motion-reduce:transition-none", caught ? "border-emerald-500 bg-emerald-500/20" : useless ? "border-dashed border-red-500" : handledBy !== null && i > handledBy && "opacity-40")}>
              <span className="font-mono text-[10px] whitespace-nowrap sm:text-sm">catch ({name} e)</span>
              <span className={cn("text-[11px] font-medium whitespace-nowrap sm:text-xs", caught ? "text-emerald-700 dark:text-emerald-400" : useless ? "text-red-700 dark:text-red-400" : "text-muted-foreground")}>{caught ? "✓ para aquí" : useless ? "sobra" : handledBy !== null && i > handledBy ? "ni se mira" : "pasa"}</span>
            </div>
          )
        })}
      </div>
      <StepNotes
        index={handledBy === null ? 3 : !good ? 2 : handledBy === 0 ? 0 : 1}
        steps={[
          { title: "La primera ya encaja", note: "Las demás también valdrían, porque una NumberFormatException es todas esas cosas. Pero solo se ejecuta una." },
          { title: "Cae hasta la primera que encaje", note: `Una ${thrown} no es lo que piden las de arriba. Sí es una ${handledBy === null ? "Exception" : catches[handledBy]}.` },
          { title: "✗ Java no deja escribirlo así", note: "La primera se lo queda todo y las otras no podrían ejecutarse nunca. El compilador lo ve y da error." },
          { title: "No es una Exception", note: "Los errores graves van por otra rama, y ninguna de estas los para. Tampoco se espera que los pares tú." },
        ]}
      />
    </AnimationFrame>
  )
}
