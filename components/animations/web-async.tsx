"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { LOAD, loopFrames, pageAt, PROGRAMS, type LoadMode, type LoopMoment } from "@/lib/animations/web"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, TimeControl, useClock } from "./plot"
import { Stats } from "./tec-diode"
import { Code, Columns, Label } from "./tpp-parts"

const COMMENTS = ["¡Muy claro!", "No entiendo el paso 3", "Gracias", "El paso 3 usa el tema 2", "Ahora sí"]
// El mismo botón, «Ver más», en una página que se recarga entera y en otra que pide solo los comentarios.
export function PageReload() {
  const [mode, setMode] = useState<LoadMode>("recarga")
  const clock = useClock(LOAD.end, 7, 2.2)
  const page = pageAt(mode, clock.t)
  const reload = mode === "recarga"
  const done = clock.t >= (reload ? LOAD.painted : LOAD.answer)
  const lost = !page.draft
  return (
    <AnimationFrame title="Ver más comentarios">
      <Choices label="Cómo se pide" options={[{ id: "recarga", text: "Recargar la página" }, { id: "fetch", text: "Pedir solo los datos" }]} value={mode} onChange={setMode} />
      <div className="mx-auto max-w-md overflow-hidden rounded-lg border-2">
        <div className="flex h-7 items-center gap-2 border-b bg-muted/60 px-2 text-[11px] text-muted-foreground">
          <span className={cn("size-3 rounded-full border-2 border-muted-foreground/60", (page.blank || page.painting || (reload && page.loading)) && "animate-spin border-t-transparent motion-reduce:animate-none")} />
          ejemplo.es/tema-4
        </div>
        <div className="relative h-72 bg-background p-3 text-xs">
          <div className={cn("space-y-2 transition-opacity duration-200 motion-reduce:transition-none", page.blank && "opacity-0", page.painting && "opacity-60")}>
            <div className="h-9 rounded bg-sky-600 px-2 py-2 font-semibold text-white">Tema 4</div>
            <div className="flex h-8 items-center rounded border px-2">{lost ? <span className="text-muted-foreground">Escribe un comentario…</span> : <span>Pues yo creo que el paso 3…</span>}</div>
            <div className="space-y-1">
              {COMMENTS.map((comment, i) => <div key={comment} className={cn("h-6 rounded px-2 leading-6 transition-opacity duration-300 motion-reduce:transition-none", i < 3 ? "bg-muted/60" : "bg-emerald-500/20", i >= page.comments && "opacity-0")}>{comment}</div>)}
            </div>
            <div className={cn("w-fit rounded border px-3 py-1 font-medium", page.asked && clock.t < LOAD.click + 0.4 && "border-orange-500 bg-orange-500/20", done && "invisible")}>{!reload && page.loading ? "Cargando…" : "Ver más"}</div>
          </div>
        </div>
      </div>
      <TimeControl clock={clock} label={(t) => <>Tiempo: <strong>{t} s</strong></>} />
      <Stats
        items={[
          { label: "Viaja por la red", value: reload ? "La página entera" : "Los comentarios" },
          { label: "Lo que estabas escribiendo", value: lost ? "Perdido" : "Sigue ahí", className: lost ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400" },
        ]}
      />
      <StepNotes
        index={!page.asked ? 0 : !reload ? (page.loading ? 1 : 2) : page.loading ? 3 : page.blank ? 4 : page.painting ? 5 : 6}
        steps={[
          { title: "Hay más comentarios en el servidor", note: "Y tú tienes una respuesta a medio escribir. Pulsa reproducir." },
          { title: "La petición va por detrás", note: "La página sigue entera. Puedes escribir, bajar o pulsar otra cosa." },
          { title: "✓ Solo cambia la lista", note: "Han llegado los datos y JavaScript ha añadido dos líneas. El resto no se ha enterado." },
          { title: "Se pide la página otra vez", note: "Para el navegador es como si fueras a otra dirección." },
          { title: "✗ Se tira todo y se espera", note: "Con la página vieja se va también lo que habías escrito." },
          { title: "Se vuelve a montar desde cero", note: "La cabecera, el formulario, los tres comentarios que ya tenías… Todo otra vez." },
          { title: "Dos comentarios más", note: "Es lo único que ha cambiado, y ha costado una página completa." },
        ]}
      />
    </AnimationFrame>
  )
}

const MOMENTS: LoopMoment[] = ["log", "encarga", "ocupada", "vacía", "llega", "recoge", "acaba"]
const MOST_LINES = 5
function Tray({ name, items, className, empty = "nada" }: { name: string; items: string[]; className: string; empty?: string }) {
  return (
    <div className="space-y-1">
      <Label>{name}</Label>
      <div className="flex h-10 items-center gap-1.5 overflow-hidden rounded-lg border bg-background px-1.5">
        {items.map((item, i) => <span key={i} className={cn("rounded border-2 px-1.5 font-mono text-[11px] leading-5 whitespace-nowrap", className)}>{item}</span>)}
        {items.length === 0 && <span className="px-1 text-xs text-muted-foreground">{empty}</span>}
      </div>
    </div>
  )
}
// JavaScript hace una cosa cada vez: lo que tarda se encarga fuera, y lo que vuelve espera a que no haya nada en marcha.
export function CallQueue() {
  const [id, setId] = useState(PROGRAMS[0].id)
  const [step, setStep] = useState(1)
  const program = PROGRAMS.find((item) => item.id === id)!
  const frames = loopFrames(program)
  const index = Math.min(step, frames.length - 1)
  const { moment, line, stack, outside, queue, output } = frames[index]
  return (
    <AnimationFrame title="Una cosa cada vez">
      <Choices label="Programa" options={PROGRAMS.map((item) => ({ id: item.id, text: item.label }))} value={id} onChange={(value) => { setId(value); setStep(0) }} />
      <Columns>
        <Code lines={Array.from({ length: MOST_LINES }, (_, i) => program.lines[i] ?? null)} active={line === null ? [] : [line]} />
        <div className="space-y-2">
          <Tray name="En marcha" items={stack.slice(-1)} className={moment === "ocupada" ? "border-red-500 bg-red-500/15" : "border-orange-500 bg-orange-500/20"} />
          <Tray name="Encargado al navegador" items={outside} className="border-violet-500 bg-violet-500/15" />
          <Tray name="Listo, esperando turno" items={queue} className="border-blue-500 bg-blue-500/15" empty="nadie" />
        </div>
      </Columns>
      <div className="space-y-1">
        <Label>Consola</Label>
        <div className="h-[4.5rem] rounded-lg border bg-muted/40 px-3 py-1.5 font-mono text-xs leading-5">{output.map((item, i) => <div key={i}>{item}</div>)}</div>
      </div>
      <Stepper count={frames.length} index={index} onChange={setStep} intervalMs={1700} firstNumber={1} />
      <StepNotes
        index={MOMENTS.indexOf(moment)}
        steps={[
          { title: "Una línea normal", note: "Se ejecuta y se acaba. Lo que esté esperando turno sigue esperando." },
          { title: "Esta línea no espera: deja un encargo", note: "Dice qué hay que hacer cuando llegue el momento, y el programa sigue por la siguiente." },
          { title: "✗ Está ocupado", note: "El segundo ya ha pasado y el temporizador está listo. Pero nadie interrumpe a lo que está en marcha, y la página está congelada." },
          { title: "El programa ha terminado", note: "Solo ahora, con las manos libres, se mira quién está esperando." },
          { title: "Ha llegado la respuesta", note: "Mientras tardaba, la página ha seguido respondiendo. Ahora se pone en la fila." },
          { title: "Le toca al primero de la fila", note: id === "both" ? "Las promesas pasan delante de los temporizadores, aunque se hayan pedido después." : "Se ejecuta la función que dejaste encargada, entera y sin que nadie la corte." },
          { title: "Nada en marcha y nadie esperando", note: id === "zero" ? "Un temporizador a 0 no quiere decir «ya». Quiere decir «en cuanto puedas»." : "Mira la consola: el orden no es el de las líneas del código." },
        ]}
      />
    </AnimationFrame>
  )
}
