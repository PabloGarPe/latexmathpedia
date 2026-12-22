"use client"

import { useState } from "react"
import { domMax, LazyMotion, MotionConfig } from "motion/react"
import * as m from "motion/react-m"
import { Plug, Server, Unplug } from "lucide-react"
import { Button } from "@/components/ui/button"
import { available, book, EMPTY_HOTEL, holders, POLICIES, SERVERS, toggleNetwork, travelling, valueAt, WRITES, type Hotel, type Policy } from "@/lib/animations/repositories"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Plot, Readout, Slider, TimeControl, useClock } from "./plot"

const KEYS = ["ana", "luis", "eva", "pablo", "sara", "iván", "marta", "hugo", "nora", "leo", "julia", "raúl"]
const COPIES = [{ value: 1, text: "Sin copias" }, { value: 2, text: "2 copias" }, { value: 3, text: "3 copias" }]

// Documentos que caen en el servidor que les toca, con copias en los siguientes, y servidores que se apagan.
export function ShardedDocuments() {
  const [count, setCount] = useState(8)
  const [copies, setCopies] = useState(1)
  const [down, setDown] = useState<number[]>([])
  const keys = KEYS.slice(0, count)
  const lost = keys.filter((key) => !available(key, copies, down))
  return (
    <AnimationFrame title="Reparte documentos y apaga servidores">
      <Choices label="Copias de cada documento" options={COPIES} value={copies} onChange={setCopies} />
      <LazyMotion features={domMax} strict>
        <MotionConfig reducedMotion="user" transition={{ duration: 0.5 }}>
          <div className="flex min-h-9 flex-wrap items-center gap-1.5 text-xs">
            <span className="text-muted-foreground">Por guardar:</span>
            {KEYS.slice(count).map((key) => (
              <m.span key={key} layoutId={`doc-${key}-0`} className="rounded border bg-background px-1.5 py-1 font-mono">{key}</m.span>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Array.from({ length: SERVERS }, (_, server) => {
              const off = down.includes(server)
              return (
                <button
                  key={server}
                  type="button"
                  aria-pressed={off}
                  aria-label={`Servidor ${server + 1}, ${off ? "apagado" : "encendido"}`}
                  onClick={() => setDown(off ? down.filter((other) => other !== server) : [...down, server])}
                  className={cn("flex h-44 cursor-pointer flex-col gap-1.5 rounded-lg border-2 p-2 text-left text-xs transition-colors duration-300", off ? "border-red-500 bg-red-500/10" : "border-border bg-background hover:border-foreground/50")}
                >
                  <span className="flex items-center gap-1 font-semibold"><Server className="size-3.5" aria-hidden="true" />Servidor {server + 1}{off && " ✗"}</span>
                  <span className={cn("flex flex-wrap content-start gap-1", off && "opacity-30")}>
                    {keys.flatMap((key) => holders(key, copies).flatMap((holder, copy) => (holder === server ? [<m.span key={`${key}-${copy}`} layoutId={`doc-${key}-${copy}`} className={cn("rounded border px-1.5 py-0.5 font-mono", copy === 0 ? "border-blue-500/60 bg-blue-500/15" : "border-orange-500/60 bg-orange-500/15")}>{key}</m.span>] : [])))}
                  </span>
                </button>
              )
            })}
          </div>
        </MotionConfig>
      </LazyMotion>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button type="button" size="sm" className="cursor-pointer" onClick={() => setCount(count === KEYS.length ? 0 : count + 1)}>
          {count === KEYS.length ? "Vaciar" : "Guardar otro"}
        </Button>
        <Readout items={[{ label: "Se pueden leer", value: `${keys.length - lost.length} de ${keys.length}`, tone: lost.length ? "bad" : "ok" }, { label: "Sitio ocupado:", value: `${keys.length * copies} documentos` }]} />
      </div>
      <StepNotes
        index={down.length === 0 ? 0 : lost.length ? 1 : 2}
        steps={[
          { title: "Cada clave tiene su sitio", note: "Una cuenta con la clave (un hash) dice en qué servidor va, sin preguntar a nadie. En azul, el original; en naranja, las copias. Pulsa un servidor para apagarlo." },
          { title: "Hay documentos que nadie puede leer", note: "Todos los servidores que los tenían están apagados. Repartir no protege: solo reparte el problema." },
          { title: "Se ha caído y no se nota", note: "Queda alguna copia de cada documento. Con k copias se aguantan k − 1 caídas, las que sean, a cambio de ocupar k veces más." },
        ]}
      />
    </AnimationFrame>
  )
}

const NODES = ["Maestro", "Esclavo 1", "Esclavo 2"]
const LAG_END = 10
// El maestro escribe y las copias viajan: durante un rato, cada nodo dice una cosa.
export function ReplicaLag() {
  const [delay, setDelay] = useState(1.2)
  const clock = useClock(LAG_END, 9, 2.4)
  const values = NODES.map((_, node) => valueAt(node, clock.t, delay))
  const stale = values.filter((value) => value !== values[0]).length
  const x = [0.5, 0.18, 0.82]
  return (
    <AnimationFrame title="Las copias llegan tarde">
      <Plot x={[0, 1]} y={[0, 1]} ratio={0.42} min={210} max={270} label={NODES.map((name, i) => `${name}: ${values[i]}`).join(", ")}>
        {({ width, height }) => {
          const at = (node: number) => ({ cx: x[node] * width, cy: node === 0 ? 44 : height - 44 })
          return (
            <>
              <rect width={width} height={height} className="fill-background" />
              {[1, 2].map((node) => <line key={node} x1={at(0).cx} y1={at(0).cy} x2={at(node).cx} y2={at(node).cy} strokeWidth={2} strokeDasharray="4 5" className="stroke-muted-foreground/50" />)}
              {NODES.map((name, node) => {
                const { cx, cy } = at(node)
                const old = values[node] !== values[0]
                return (
                  <g key={name}>
                    <rect x={cx - 52} y={cy - 32} width={104} height={64} rx={10} strokeWidth={2} className={node === 0 ? "fill-card stroke-blue-500" : old ? "fill-card stroke-red-500" : "fill-card stroke-emerald-500"} />
                    <text x={cx} y={cy - 11} textAnchor="middle" fontSize={13} className="fill-muted-foreground">{name}</text>
                    <text x={cx} y={cy + 17} textAnchor="middle" fontSize={22} fontWeight={700} className="fill-foreground">{values[node]}</text>
                  </g>
                )
              })}
              {travelling(clock.t, delay).map(({ node, value, progress }) => {
                const [a, b] = [at(0), at(node)]
                // Solo se ve entre las dos cajas: sale del borde de una y llega al de la otra.
                const s = 0.22 + 0.5 * progress
                return (
                  <g key={`${node}-${value}`}>
                    <circle cx={a.cx + (b.cx - a.cx) * s} cy={a.cy + (b.cy - a.cy) * s} r={15} className="fill-orange-500" />
                    <text x={a.cx + (b.cx - a.cx) * s} y={a.cy + (b.cy - a.cy) * s + 4.5} textAnchor="middle" fontSize={13} fontWeight={600} className="fill-white">{value}</text>
                  </g>
                )
              })}
            </>
          )
        }}
      </Plot>
      <TimeControl clock={clock} label={(t) => `t = ${t} · el maestro escribe en ${WRITES.slice(1).map(({ at }) => `t = ${format(at, at % 1 ? 1 : 0)}`).join(" y ")}`} />
      <Slider label={`Lo que tarda la red: ${format(delay, 1)} (el doble hasta el segundo esclavo)`} value={delay} range={[0, 2]} step={0.1} onChange={setDelay} />
      <Readout items={[{ label: "Esclavos con el valor viejo:", value: stale, tone: stale ? "bad" : "ok" }, { label: "Ventana de inconsistencia:", value: `${format(2 * delay, 1)} por escritura`, tone: "moving" }]} />
    </AnimationFrame>
  )
}

const POLICY_TEXT: Record<Policy, string> = { consistencia: "No equivocarse", maestro: "Manda N1", disponibilidad: "Responder siempre" }
const TONE = { ok: "border-emerald-500 bg-emerald-500/10", bad: "border-red-500 bg-red-500/10", neutral: "bg-muted/50" }
// Teorema CAP con el ejemplo de los apuntes: la última habitación de un hotel en dos nodos.
export function NetworkCut() {
  const [policy, setPolicy] = useState<Policy>("disponibilidad")
  const [hotel, setHotel] = useState<Hotel>(EMPTY_HOTEL)
  const { cut, rooms, message, tone } = hotel
  const conflict = rooms[0] !== null && rooms[1] !== null && rooms[0] !== rooms[1]
  const node = (index: 0 | 1, guest: string) => (
    <div className="min-w-0 space-y-2 text-center text-sm">
      <div className={cn("rounded-lg border-2 bg-background p-2 transition-colors duration-300", conflict ? "border-red-500" : rooms[index] ? "border-emerald-500" : "border-border")}>
        <div className="font-semibold">Nodo N{index + 1}</div>
        <div className="text-xs text-muted-foreground">Última habitación</div>
        <div className="font-medium">{rooms[index] ? `de ${rooms[index]}` : "libre"}</div>
      </div>
      <Button type="button" size="sm" variant="outline" className="h-auto min-h-8 w-full cursor-pointer whitespace-normal" onClick={() => setHotel(book(hotel, index, guest, policy))}>
        {guest} reserva aquí
      </Button>
    </div>
  )
  return (
    <AnimationFrame title="Corta la red e intenta reservar">
      <Choices label="Qué se prefiere" options={POLICIES.map((value) => ({ value, text: POLICY_TEXT[value] }))} value={policy} onChange={(value) => { setPolicy(value); setHotel(cut ? toggleNetwork(EMPTY_HOTEL) : EMPTY_HOTEL) }} />
      <div className="grid grid-cols-[1fr_minmax(6rem,0.8fr)_1fr] items-start gap-2">
        {node(0, "Ana")}
        <div className="flex flex-col items-center gap-3 pt-7">
          <span aria-hidden="true" className={cn("h-0 w-full border-t-4 transition-colors duration-300", cut ? "border-dashed border-red-500" : "border-emerald-500")} />
          <Button type="button" size="sm" variant={cut ? "default" : "destructive"} className="h-auto min-h-8 cursor-pointer whitespace-normal" onClick={() => setHotel(toggleNetwork(hotel))}>
            {cut ? <Plug aria-hidden="true" /> : <Unplug aria-hidden="true" />}
            {cut ? "Arreglar la red" : "Cortar la red"}
          </Button>
        </div>
        {node(1, "Luis")}
      </div>
      <div aria-live="polite" className={cn("flex min-h-24 items-center rounded-lg border p-3 text-sm transition-colors duration-300 sm:min-h-16", TONE[tone])}>{message}</div>
      <Button type="button" size="sm" variant="ghost" className="cursor-pointer" onClick={() => setHotel(EMPTY_HOTEL)}>
        Vaciar la habitación
      </Button>
    </AnimationFrame>
  )
}
