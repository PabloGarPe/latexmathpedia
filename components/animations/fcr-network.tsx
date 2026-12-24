"use client"

import { useState, type ReactNode } from "react"
import { Stepper } from "@/components/tools/stepper"
import { deliveries, ENVELOPES, FIRST_BYTE, FIRST_TTL, hops, LAYERS, MAX_ROUNDS, SEGMENT_BYTES, SEGMENTS, SOURCE_IP, TARGET_IP } from "@/lib/animations/protocols"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Readout, Slider } from "./plot"

const HEAD_TONE: Record<string, string> = { TCP: "border-blue-500 bg-blue-500/10", IP: "border-emerald-500 bg-emerald-500/10", MAC: "border-orange-500 bg-orange-500/10" }

// El mensaje dentro de sus sobres, de fuera adentro.
function Nested({ heads, tail }: { heads: string[]; tail: string | null }): ReactNode {
  const [head, ...rest] = heads
  if (!head) return <span className="flex h-9 min-w-0 flex-1 items-center justify-center rounded border bg-background px-2 text-sm font-medium">petición</span>
  return (
    <span className={cn("flex min-w-0 flex-1 animate-in items-center gap-1.5 rounded-lg border-2 p-1.5 duration-300 fade-in motion-reduce:animate-none", HEAD_TONE[head])}>
      <strong className="w-9 shrink-0 text-center text-xs">{head}</strong>
      <Nested heads={rest} tail={null} />
      {tail && <strong className="w-8 shrink-0 text-center text-xs">{tail}</strong>}
    </span>
  )
}

// La petición baja por las capas ganando cabeceras y sube perdiéndolas.
export function NestedEnvelopes() {
  const [index, setIndex] = useState(0)
  const step = ENVELOPES[index]
  const stack = (side: "emisor" | "receptor", title: string) => (
    <div className="space-y-1 text-center text-sm">
      <div className="text-xs text-muted-foreground">{title}</div>
      {LAYERS.map((layer, i) => (
        <div key={layer.name} className={cn("rounded border py-1 transition-colors duration-300", step.side === side && step.layer === i ? "border-orange-500 bg-orange-500/25 font-semibold" : "bg-background text-muted-foreground")}>{layer.name}</div>
      ))}
    </div>
  )
  return (
    <AnimationFrame title="Sobres dentro de sobres">
      <div className="grid grid-cols-2 gap-6">
        {stack("emisor", "Tu ordenador ↓")}
        {stack("receptor", "El servidor ↑")}
      </div>
      <div className="flex h-[6.5rem] items-center rounded-lg border bg-muted/40 p-2">
        <Nested heads={step.heads} tail={step.tail} />
      </div>
      <Readout items={[{ label: "Se llama:", value: LAYERS[step.layer].pdu }, { label: "Ocupa:", value: `${step.bytes} bytes`, tone: "moving" }]} />
      <Stepper count={ENVELOPES.length} index={index} onChange={setIndex} intervalMs={1800} firstNumber={1} />
      <StepNotes index={index} steps={ENVELOPES.map(({ side, layer }) => ({ title: `${LAYERS[layer].name}, ${side === "emisor" ? "al enviar" : "al recibir"}`, note: side === "emisor" ? LAYERS[layer].down : LAYERS[layer].up }))} />
    </AnimationFrame>
  )
}

// El mismo paquete en cada tramo: la trama es nueva y las direcciones IP no cambian.
export function HopByHop() {
  const [routers, setRouters] = useState(2)
  const [index, setIndex] = useState(0)
  const steps = hops(routers)
  const step = steps[index]
  const nodes = routers + 2
  const arrived = index === steps.length - 1
  const at = (step.link === null ? step.node + 0.5 : step.link + 1) / nodes
  const field = (label: string, value: string) => <span className="flex min-w-0 justify-between gap-2 sm:justify-start"><span className="text-muted-foreground">{label}</span><strong className="tabular-nums">{value}</strong></span>
  return (
    <AnimationFrame title="Un paquete de enrutador en enrutador">
      <Slider label={`Enrutadores por el camino: ${routers}`} value={routers} range={[1, 4]} step={1} onChange={(value) => { setRouters(value); setIndex(0) }} />
      <div className="relative rounded-lg border bg-background pt-9 pb-3">
        <span aria-hidden="true" className="absolute top-[3.4rem] h-0.5 bg-border" style={{ left: `${50 / nodes}%`, right: `${50 / nodes}%` }} />
        <span className={cn("absolute top-1.5 -translate-x-1/2 rounded border-2 px-1.5 text-xs leading-5 font-semibold transition-[left] duration-700 motion-reduce:transition-none", step.opened ? "border-dashed border-orange-500 bg-card" : "border-orange-500 bg-orange-500/25")} style={{ left: `${at * 100}%` }}>{step.opened ? "IP" : `${step.from}→${step.to}`}</span>
        <div className="relative grid" style={{ gridTemplateColumns: `repeat(${nodes}, minmax(0, 1fr))` }}>
          {Array.from({ length: nodes }, (_, i) => (
            <span key={i} className="grid justify-items-center gap-1 text-xs">
              <span className={cn("grid h-9 min-w-9 place-items-center rounded-lg border-2 px-1 font-semibold transition-colors duration-300", step.link === null && step.node === i ? "border-orange-500 bg-card" : "border-border bg-card")}>{i === 0 ? "Tú" : i === nodes - 1 ? "Web" : `R${i}`}</span>
              <span className="text-muted-foreground">{i === 0 ? "A" : i === nodes - 1 ? steps[steps.length - 1].to : `${steps[2 * i - 1].to} · ${steps[2 * i].from}`}</span>
            </span>
          ))}
        </div>
      </div>
      <div className={cn("space-y-2 rounded-lg border-2 border-orange-500 p-2 text-sm transition-colors duration-300", step.opened ? "border-dashed" : "bg-orange-500/10")}>
        <div className={cn("grid grid-cols-2 gap-x-4 gap-y-1", step.opened && "opacity-50")}>{field("MAC de", step.from)}{field("MAC para", step.to)}</div>
        <div className="grid gap-x-4 gap-y-1 rounded-lg border-2 border-emerald-500 bg-emerald-500/10 p-2 sm:grid-cols-2">
          {field("IP de", SOURCE_IP)}
          {field("IP para", TARGET_IP)}
          {field("Tiempo de vida", String(step.ttl))}
        </div>
      </div>
      <Stepper count={steps.length} index={index} onChange={setIndex} intervalMs={1800} firstNumber={1} />
      <StepNotes
        index={arrived ? 2 : step.opened ? 1 : 0}
        steps={[
          { title: `Una trama de ${step.from} a ${step.to}`, note: "Las MAC solo valen para este tramo. El sobre de dentro va cerrado y dice adónde va de verdad." },
          { title: `R${step.node} tira la trama y mira la IP`, note: `Elige por dónde seguir, resta 1 al tiempo de vida (queda en ${step.ttl - 1}) y hace una trama nueva.` },
          { title: "Ha llegado: esa IP es la suya", note: `Ha hecho falta una trama por tramo, ${routers + 1} en total. Las dos IP son las mismas que al salir, y el tiempo de vida ha bajado ${FIRST_TTL - step.ttl}.` },
        ]}
      />
    </AnimationFrame>
  )
}

const LOST = [{ value: 0, text: "Ninguno" }, ...Array.from({ length: SEGMENTS }, (_, i) => ({ value: i + 1, text: String(FIRST_BYTE + i * SEGMENT_BYTES) }))]
// Envío por tandas con ventana deslizante, y uno que se pierde.
export function LostSegment() {
  const [size, setSize] = useState(3)
  const [lost, setLost] = useState(2)
  const [index, setIndex] = useState(0)
  const rounds = deliveries(size, lost)
  const round = rounds[index]
  const change = (update: () => void) => {
    update()
    setIndex(0)
  }
  const ack = FIRST_BYTE + round.ack
  return (
    <AnimationFrame title="Uno se pierde por el camino">
      <Choices label="El que se pierde" options={LOST} value={lost} onChange={(value) => change(() => setLost(value))} />
      <Slider label={`Ventana: hasta ${size * SEGMENT_BYTES} bytes sin confirmar`} value={size} range={[1, 4]} step={1} onChange={(value) => change(() => setSize(value))} />
      <div className="space-y-1 text-center text-xs tabular-nums">
        {Array.from({ length: MAX_ROUNDS }, (_, i) => {
          const shown = i <= index ? rounds[i] : undefined
          return (
            <div key={i} className="grid h-[1.6rem] grid-cols-[repeat(6,minmax(0,1fr))_4.75rem] gap-1">
              {Array.from({ length: SEGMENTS }, (_, k) => {
                const sent = shown?.sent.find((segment) => segment.index === k + 1)
                const tone = sent && { recibido: "border-emerald-500 bg-emerald-500/20", perdido: "border-red-500 bg-red-500/20 font-bold", descartado: "border-border bg-muted text-muted-foreground line-through" }[sent.status]
                return <span key={k} className={cn("grid place-items-center rounded border-2 transition-colors duration-300", tone ?? "border-dashed border-border/50")}>{sent && (sent.status === "perdido" ? "✗" : FIRST_BYTE + sent.from)}</span>
              })}
              <span className={cn("grid place-items-center font-semibold", !shown && "invisible", i === index && "text-blue-700 dark:text-blue-400")}>← {shown ? FIRST_BYTE + shown.ack : ""}</span>
            </div>
          )
        })}
      </div>
      <Stepper count={rounds.length} index={index} onChange={setIndex} intervalMs={2200} firstNumber={1} label="Tanda" />
      <StepNotes
        index={round.timeout ? 1 : index === rounds.length - 1 ? 2 : 0}
        steps={[
          { title: `Confirmado: «espero el ${ack}»`, note: "Cada casilla es un segmento de 10 bytes. Con una sola respuesta se confirma todo lo anterior." },
          { title: `✗ Falta uno: «sigo esperando el ${ack}»`, note: "Lo que llega detrás del hueco no sirve. Al emisor se le acaba el tiempo y repite desde ahí." },
          { title: "✓ Ha llegado todo, y en orden", note: `Han hecho falta ${rounds.length} ${rounds.length === 1 ? "tanda" : "tandas"}. El programa que recibe no se entera de lo que ha pasado por debajo.` },
        ]}
      />
    </AnimationFrame>
  )
}
