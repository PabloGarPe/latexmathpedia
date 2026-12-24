"use client"

import { useState } from "react"
import { guestIn, roomOf, type Plan } from "@/lib/animations/pictures"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, ease, Plot, TimeControl, useClock } from "./plot"

const LAST = 12
const COMING: Record<"uno" | "autobus", number> = { uno: 1, autobus: 6 }
const ORDERS = { uno: "Que cada uno pase a la habitación siguiente", autobus: "Que cada uno pase a la habitación de número doble" }
// Hacer sitio en un hotel lleno moviendo a todos a la vez.
export function FullHotel() {
  const [plan, setPlan] = useState<"uno" | "autobus">("uno")
  const clock = useClock(1, 5)
  const [move, enter] = [ease(Math.min(clock.t / 0.55, 1)), ease(Math.min(Math.max((clock.t - 0.6) / 0.4, 0), 1))]
  const over = clock.t >= 1
  const place = (from: number, to: number, t: number) => ({ x: from + (to - from) * t, y: 1 + 1.3 * Math.sin(Math.PI * t) * Math.min(to - from, 1) })
  return (
    <AnimationFrame title="El hotel está lleno">
      <Choices label="Quién llega" options={[{ id: "uno", text: "Llega una persona" }, { id: "autobus", text: "Llega un autobús sin fin" }]} value={plan} onChange={(next) => { setPlan(next); clock.set(0) }} />
      <Plot x={[0.3, LAST + 0.9]} y={[-2.6, 3]} ratio={0.42} min={170} axes={false} label="Pasillo de habitaciones numeradas y huéspedes que se cambian">
        {(scale) => {
          const size = Math.min(scale.px(0.84) - scale.px(0), 44)
          const person = (key: string, { x, y }: { x: number; y: number }, name: string, late: boolean) => (
            <g key={key}>
              {late ? <rect x={scale.px(x) - 9} y={scale.py(y) - 9} width={18} height={18} rx={3} className="fill-orange-500" /> : <circle cx={scale.px(x)} cy={scale.py(y)} r={9.5} className="fill-blue-600 dark:fill-blue-400" />}
              {scale.px(x) < scale.width - 9 && <text x={scale.px(x)} y={scale.py(y) + 4} textAnchor="middle" fontSize={11} className="fill-white font-semibold dark:fill-black">{name}</text>}
            </g>
          )
          return (
            <>
              {Array.from({ length: LAST + 1 }, (_, i) => (
                <g key={i}>
                  <rect x={scale.px(i + 1) - size / 2} y={scale.py(1) - size / 2} width={size} height={size} rx={4} strokeWidth={1.5} className="fill-muted/40 stroke-foreground/40" />
                  {i < LAST && <text x={scale.px(i + 1)} y={scale.py(1) + size / 2 + 15} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{i + 1}</text>}
                </g>
              ))}
              {Array.from({ length: LAST + 1 }, (_, i) => person(`v${i}`, place(i + 1, roomOf(plan, { bus: 0, seat: i + 1 }), move), String(i + 1), false))}
              {Array.from({ length: plan === "uno" ? 1 : COMING.autobus + 1 }, (_, i) => {
                const room = roomOf(plan, { bus: 1, seat: i + 1 })
                const from = { x: 1 + i * 1.1, y: -1.7 }
                return person(`n${i}`, { x: from.x + (room - from.x) * enter, y: from.y + (1 - from.y) * enter }, plan === "uno" ? "?" : String(i + 1), true)
              })}
            </>
          )
        }}
      </Plot>
      <TimeControl clock={clock} play="Avisar por megafonía" label={() => <>{clock.t < 0.58 ? "Se mudan" : over ? "Todos dentro" : "Entran los nuevos"}</>} />
      <StepNotes
        index={over ? (plan === "uno" ? 1 : 2) : 0}
        steps={[
          { title: `«${ORDERS[plan]}»`, note: "Los azules ya estaban y los naranjas acaban de llegar. El pasillo sigue sin fin hacia la derecha, así que nadie se queda sin puerta." },
          { title: "✓ Ha quedado libre la primera", note: "Con cien personas se haría igual: que cada uno avance cien puertas. En un hotel normal, el de la última habitación se quedaría en la calle. Aquí no hay última." },
          { title: "✓ Han quedado libres todas las impares", note: "Que son infinitas. Entra un autobús sin fin, y el hotel sigue estando exactamente igual de lleno." },
        ]}
      />
    </AnimationFrame>
  )
}

const ROOMS = 32
const BUSES = 6
const TINTS = ["bg-blue-500/40", "bg-orange-500/50", "bg-emerald-500/50", "bg-fuchsia-500/40", "bg-amber-400/60", "bg-cyan-500/50"]
// Infinitos autobuses: cada habitación tiene un dueño y se sabe cuál.
export function EveryBus() {
  const [bus, setBus] = useState(1)
  const [room, setRoom] = useState(12)
  const guest = guestIn("todos", room)
  const halves = guest.bus
  const name = (value: number) => (value === 0 ? "Los que estaban" : `Autobús ${value}`)
  return (
    <AnimationFrame title="Infinitos autobuses, todos sin fin">
      <Choices label="Autobús" options={Array.from({ length: BUSES }, (_, i) => ({ value: i, text: name(i) }))} value={bus} onChange={setBus} />
      <div className="grid grid-cols-8 gap-1.5">
        {Array.from({ length: ROOMS }, (_, i) => {
          const owner = guestIn("todos", i + 1)
          return <button key={i} type="button" onClick={() => { setRoom(i + 1); setBus(Math.min(owner.bus, BUSES - 1)) }} aria-label={`Habitación ${i + 1}: ${name(owner.bus)}, persona ${owner.seat}`} className={cn("grid h-11 cursor-pointer place-items-center rounded-md border text-sm font-semibold tabular-nums transition-opacity outline-none focus-visible:ring-2 focus-visible:ring-ring", TINTS[owner.bus % TINTS.length], owner.bus === bus ? "opacity-100" : "opacity-35", room === i + 1 ? "border-foreground" : "border-transparent")}>{i + 1}</button>
        })}
      </div>
      <div className="h-12 rounded-md border bg-muted/40 px-3 py-1.5 text-sm">Habitación <strong>{room}</strong>: {halves ? `se puede partir por la mitad ${halves} ${halves === 1 ? "vez" : "veces"}` : "es impar"} → <strong>{name(guest.bus)}</strong>, persona {guest.seat}</div>
      <StepNotes
        index={bus === 0 ? 0 : 1}
        steps={[
          { title: "Los que ya estaban, a las impares", note: "Quedan libres las pares, que son infinitas. Ahí tienen que caber infinitos autobuses." },
          { title: "Cada autobús coge una de cada dos de las que quedan", note: "El primero, 2, 6, 10…; el segundo, 4, 12, 20… Siempre queda la mitad para los siguientes, y ninguna puerta se queda sin dueño. Pulsa una para saber de quién es." },
        ]}
      />
    </AnimationFrame>
  )
}
