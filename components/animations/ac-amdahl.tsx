"use client"

import { useState } from "react"
import { improve, PARTS } from "@/lib/animations/architecture"
import { amdahlLimit, amdahlSpeedup } from "@/lib/tools/programming/parallel-speedup"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Readout, Slider } from "./plot"

const COLORS: Record<string, string> = { cpu: "bg-sky-600", memoria: "bg-violet-600", es: "bg-orange-600", otros: "bg-zinc-500" }
const OPTIONS = PARTS.slice(0, 3).map(({ id, name, time }) => ({ id, text: `${name} (${time} s)` }))
const MOST = 21
function Seconds({ parts, label }: { parts: typeof PARTS; label: string }) {
  return (
    <div className="space-y-1 text-sm">
      <span>{label}</span>
      <div className="flex h-9 overflow-hidden rounded-md border bg-background">
        {parts.map(({ id, name, time }) => (
          <span key={id} style={{ width: `${time.toFixed(2)}%` }} className={cn("flex items-center justify-center overflow-hidden text-xs font-medium text-white", COLORS[id])}>
            {time >= 18 && name}
          </span>
        ))}
      </div>
    </div>
  )
}
// El programa de 100 segundos de los apuntes y lo que baja al acelerar una sola parte.
export function AmdahlBar() {
  const [id, setId] = useState("cpu")
  const [step, setStep] = useState(3)
  const speedup = step === MOST ? Infinity : step
  const { parts, total, speedup: global } = improve(id, speedup)
  const { name, time } = PARTS.find((part) => part.id === id)!
  return (
    <AnimationFrame title="Un programa de 100 segundos">
      <Choices label="Parte que se acelera" options={OPTIONS} value={id} onChange={setId} />
      <Seconds parts={PARTS} label="Antes: 100 s" />
      <Seconds parts={parts} label={`Después: ${format(total, 1)} s`} />
      <Slider label={`${name}: ${step === MOST ? "infinitamente rápida" : `${step} ${step === 1 ? "vez" : "veces"} más rápida`}`} value={step} range={[1, MOST]} step={1} onChange={setStep} />
      <Readout items={[{ label: "Todo el programa va", value: `${format(global)} veces más rápido`, tone: "moving" }]} />
      <StepNotes
        index={step === 1 ? 0 : step === MOST ? 2 : 1}
        steps={[
          { title: "Elige qué parte mejorar", note: "Mueve el deslizador y mira cuánto se acorta la barra entera, no solo su trozo." },
          { title: "Solo se encoge su trozo", note: "Las otras partes tardan lo mismo que antes. Las primeras mejoras se notan; las siguientes, cada vez menos." },
          { title: `Se queda en ${100 - time} segundos`, note: "Ese trozo ya no tarda nada, y el programa no puede bajar de lo que suman los demás. Prueba con la parte más larga." },
        ]}
      />
    </AnimationFrame>
  )
}

const CORES = [1, 2, 4, 8, 16, 64, Infinity]
// La parte secuencial no se reparte: con más núcleos solo se encoge la otra.
export function CoresLimit() {
  const [serial, setSerial] = useState(20)
  const parallel = 1 - serial / 100
  return (
    <AnimationFrame title="Repartir el trabajo entre núcleos">
      <Slider label={`Parte que no se puede repartir: ${serial} %`} value={serial} range={[0, 50]} step={5} onChange={setSerial} />
      <div className="space-y-1 text-sm">
        {CORES.map((cores) => {
          const speedup = cores === Infinity ? amdahlLimit(parallel) : amdahlSpeedup(parallel, cores)
          return (
            <div key={cores} className="grid grid-cols-[2.5rem_1fr_4rem] items-center gap-2 tabular-nums">
              <span className="text-right font-medium">{cores === Infinity ? "∞" : cores}</span>
              <span className="flex h-6 overflow-hidden rounded border bg-background">
                <span style={{ width: `${serial}%` }} className="bg-orange-600" />
                <span style={{ width: `${((100 * parallel) / cores).toFixed(2)}%` }} className="bg-sky-600" />
              </span>
              <strong className="text-right">{speedup === Infinity ? "×∞" : `×${format(speedup, 1)}`}</strong>
            </div>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-orange-600" />no se reparte</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-sky-600" />se reparte entre los núcleos</span>
      </div>
      <StepNotes
        index={serial === 0 ? 0 : 1}
        steps={[
          { title: "El caso ideal", note: "Si se pudiera repartir todo, el doble de núcleos sería la mitad de tiempo. Sube el deslizador un poco." },
          { title: `Nunca pasará de ×${format(100 / Math.max(serial, 5), 1)}`, note: "La parte naranja mide lo mismo en todas las filas. Con muchos núcleos casi no queda azul, y lo que falta por ganar está en lo que no se reparte." },
        ]}
      />
    </AnimationFrame>
  )
}
