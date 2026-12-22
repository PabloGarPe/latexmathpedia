"use client"

import { useState } from "react"
import { Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { counter, COUNTER_STEPS, emptyRoom, enter, leave, locks, wants, type LockKind, type Resource, type Room, type Who } from "@/lib/animations/operating-systems"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Arrow, Choices, Plot, Readout } from "./plot"

const TONE: Record<Who, string> = { A: "border-blue-500 bg-blue-500/10", B: "border-orange-500 bg-orange-500/10" }

function Moves({ name, blocked, onMove, onReset }: { name: string; blocked: Record<Who, boolean>; onMove: (who: Who) => void; onReset: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {(["A", "B"] as const).map((who) => (
        <Button key={who} type="button" size="sm" className="cursor-pointer" disabled={blocked[who]} onClick={() => onMove(who)}>Avanza {name} {who}</Button>
      ))}
      <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={onReset}>Empezar otra vez</Button>
    </div>
  )
}

function Steps({ who, title, steps, done, foot, waiting }: { who: Who; title: string; steps: string[]; done: number; foot: string; waiting: boolean }) {
  return (
    <div className={cn("min-w-0 space-y-1 rounded-lg border-2 p-2 text-sm", TONE[who])}>
      <div className="text-center font-medium">{title}</div>
      {steps.map((step, i) => (
        <div key={i} className={cn("rounded px-2 py-1 text-xs transition-colors sm:text-sm", i < done ? "text-muted-foreground line-through" : i === done ? cn("font-semibold", waiting ? "bg-red-500/20" : "bg-background") : "text-muted-foreground")}>{step}</div>
      ))}
      <div className="text-center text-xs text-muted-foreground">{foot}</div>
    </div>
  )
}

const LOCKS = [{ id: "sin", text: "Sin cerrojo" }, { id: "con", text: "Con cerrojo" }]
// Dos hilos que hacen x = x + 1; quien mira decide el orden de los pasos.
export function LostUpdate() {
  const [mode, setMode] = useState("sin")
  const [order, setOrder] = useState<Who[]>([])
  const { shared, own, done, finished } = counter(order)
  const inside = (who: Who) => done[who] > 0 && done[who] < 3
  const waiting = { A: mode === "con" && inside("B"), B: mode === "con" && inside("A") }
  const column = (who: Who) => (
    <Steps who={who} title={`Hilo ${who}`} steps={COUNTER_STEPS} done={done[who]} waiting={waiting[who]} foot={waiting[who] ? "espera al cerrojo" : own[who] === null ? "aún no ha leído" : `en su registro: ${own[who]}`} />
  )
  return (
    <AnimationFrame title="Dos hilos suman 1. Haz que falle">
      <Choices label="Protección" options={LOCKS} value={mode} onChange={(value) => { setMode(value); setOrder([]) }} />
      <div className="grid grid-cols-[1fr_4.5rem_1fr] items-stretch gap-2 sm:grid-cols-[1fr_7rem_1fr]">
        {column("A")}
        <div className={cn("flex flex-col items-center justify-center rounded-lg border-2 bg-background", finished ? (shared === 2 ? "border-emerald-500" : "border-red-500") : "border-foreground/50")}>
          <span className="text-sm text-muted-foreground">x</span>
          <span className="text-3xl font-bold tabular-nums">{shared}</span>
          <Lock aria-hidden="true" className={cn("mt-1 size-4", waiting.A || waiting.B ? "" : "invisible")} />
        </div>
        {column("B")}
      </div>
      <Moves name="el hilo" blocked={{ A: done.A === 3 || waiting.A, B: done.B === 3 || waiting.B }} onMove={(who) => setOrder([...order, who])} onReset={() => setOrder([])} />
      <Readout items={[{ label: "Orden:", value: order.length ? order.join(" ") : "—" }, { label: "x debería acabar en", value: 2 }]} />
      <StepNotes
        index={!finished ? (mode === "sin" ? 0 : 1) : shared === 1 ? 2 : mode === "sin" ? 3 : 4}
        steps={[
          { title: "Tú decides quién avanza", note: "x = x + 1 parece una sola cosa, pero son tres. El sistema operativo puede cambiar de hilo entre dos cualesquiera." },
          { title: "Tú decides quién avanza", note: "Ahora el primero que empieza cierra la puerta. El otro no puede ni leer hasta que acabe de escribir." },
          { title: "✗ Se ha perdido una suma", note: "Uno leyó antes de que el otro escribiera. Los dos sumaron 1 al mismo valor, y la segunda escritura ha pisado a la primera." },
          { title: "✓ Esta vez ha salido bien", note: "Has dejado que uno acabe antes de que empiece el otro. De los 20 órdenes posibles, solo 2 dan el resultado correcto. Prueba otro." },
          { title: "✓ Siempre sale bien", note: "Con el cerrojo solo quedan esos dos órdenes: primero uno entero y luego el otro. Da igual quién empiece." },
        ]}
      />
    </AnimationFrame>
  )
}

const PEOPLE = ["Ana", "Bruno", "Carla", "Dani"]
const DOORS: { id: string; text: string; size: number; kind: LockKind }[] = [
  { id: "uno", text: "Semáforo a 1", size: 1, kind: "semaforo" },
  { id: "dos", text: "Semáforo a 2", size: 2, kind: "semaforo" },
  { id: "mutex", text: "Mutex", size: 1, kind: "mutex" },
]
const EVENTS: Record<Room["event"], (who: string) => { title: string; note: string }> = {
  inicio: () => ({ title: "El baño está libre", note: "Toca un nombre para que entre. Tócalo otra vez para que salga." }),
  entra: (who) => ({ title: `${who} entra`, note: "Había sitio: el wait baja el contador y deja pasar." }),
  espera: (who) => ({ title: `${who} se pone a la cola`, note: "No hay sitio. Se duerme: no gasta CPU mirando la puerta una y otra vez." }),
  sale: (who) => ({ title: `${who} sale`, note: "El signal sube el contador. No esperaba nadie, así que queda sitio libre." }),
  despierta: (who) => ({ title: `Sale uno y pasa ${who}`, note: "El signal despierta a quien lleva más tiempo en la cola y le cede el sitio." }),
  colado: (who) => ({ title: `✗ ${who} entra sin que haya salido nadie`, note: "Ha avisado alguien que no estaba dentro, y el semáforo se lo cree: solo sabe contar." }),
  error: () => ({ title: "✓ El mutex no hace caso", note: "Sabe quién ha cerrado la puerta, y solo esa persona puede abrirla. El resto recibe un error." }),
  nada: () => ({ title: "✗ El contador miente", note: "Alguien ha avisado sin haber entrado. Ahora el semáforo cree que hay un sitio más de los que hay." }),
}
const EVENT_IDS = Object.keys(EVENTS) as Room["event"][]
// El baño de la oficina de los apuntes, con semáforo o con mutex.
export function OfficeBathroom() {
  const [id, setId] = useState("uno")
  const [room, setRoom] = useState(emptyRoom(1))
  const door = DOORS.find((option) => option.id === id)!
  const crowded = room.inside.length > door.size
  const reset = (value: string) => {
    setId(value)
    setRoom(emptyRoom(DOORS.find((option) => option.id === value)!.size))
  }
  const person = (name: string) => <span key={name} className="rounded-full bg-orange-600 px-2.5 py-0.5 text-sm font-medium text-white">{name}</span>
  return (
    <AnimationFrame title="El baño de la oficina">
      <Choices label="Puerta" options={DOORS.map(({ id: value, text }) => ({ id: value, text }))} value={id} onChange={reset} />
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className={cn("h-28 space-y-2 rounded-lg border-2 p-2", crowded ? "border-red-500 bg-red-500/10" : room.inside.length ? "border-orange-500 bg-orange-500/10" : "border-emerald-500 bg-emerald-500/10")}>
          <div className="font-medium">Dentro ({door.size === 1 ? "cabe 1" : "caben 2"})</div>
          <div className="flex flex-wrap gap-1.5">{room.inside.map(person)}</div>
        </div>
        <div className="h-28 space-y-2 rounded-lg border-2 border-dashed p-2">
          <div className="font-medium">En la cola</div>
          <div className="flex flex-wrap gap-1.5">{room.queue.map(person)}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {PEOPLE.map((name) => (
          <Button key={name} type="button" size="sm" variant={room.inside.includes(name) ? "default" : "outline"} className="cursor-pointer" disabled={room.queue.includes(name)} aria-pressed={room.inside.includes(name)} onClick={() => setRoom(room.inside.includes(name) ? leave(room, name, door.kind) : enter(room, name))}>
            {name}
          </Button>
        ))}
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setRoom(leave(room, "", door.kind))}>Avisa alguien de fuera</Button>
      </div>
      <Readout items={[door.kind === "mutex" ? { label: "Mutex:", value: room.inside[0] ? `lo tiene ${room.inside[0]}` : "libre" } : { label: "Contador:", value: String(room.value).replace("-", "−"), tone: "moving" }, { label: "Esperando:", value: room.queue.length }]} />
      <StepNotes index={EVENT_IDS.indexOf(room.event)} steps={EVENT_IDS.map((event) => EVENTS[event](room.who || "Bruno"))} />
    </AnimationFrame>
  )
}

const NAMES: Record<Resource, string> = { R1: "escáner", R2: "impresora" }
const AT = { A: [0.8, 1.5], B: [4.2, 1.5], R1: [2.5, 2.5], R2: [2.5, 0.5] } satisfies Record<Who | Resource, [number, number]>
const ORDERS = [{ id: "cruzado", text: "Cada uno en su orden" }, { id: "mismo", text: "Los dos en el mismo orden" }]
const shorten = ([x1, y1]: number[], [x2, y2]: number[]): [[number, number], [number, number]] => {
  const [from, to] = [0.28, 0.7]
  return [[x1 + (x2 - x1) * from, y1 + (y2 - y1) * from], [x1 + (x2 - x1) * to, y1 + (y2 - y1) * to]]
}
// Dos procesos y dos recursos: las flechas dicen quién tiene qué y quién espera a qué.
export function DeadlockCycle() {
  const [mode, setMode] = useState("cruzado")
  const [order, setOrder] = useState<Who[]>([])
  const same = mode === "mismo"
  const { holder, waits, done, deadlock, finished } = locks(order, same)
  const column = (who: Who) => (
    <Steps who={who} title={`Proceso ${who}`} steps={[...wants(who, same).map((resource) => `Pide ${NAMES[resource]}`), "Copia y suelta"]} done={done[who]} waiting={!!waits[who]} foot={done[who] === 3 ? "ha acabado" : waits[who] ? `espera ${NAMES[waits[who]]}` : "puede seguir"} />
  )
  return (
    <AnimationFrame title="Hacer una fotocopia entre dos">
      <Choices label="Orden en que piden" options={ORDERS} value={mode} onChange={(value) => { setMode(value); setOrder([]) }} />
      <div className="grid grid-cols-2 gap-2">{column("A")}{column("B")}</div>
      <div className="mx-auto max-w-md">
        <Plot x={[0, 5]} y={[0, 3]} ratio={0.55} min={160} max={240} label={deadlock ? "Las cuatro flechas cierran un ciclo" : "Todavía no hay ningún ciclo"}>
          {(scale) => (
            <>
              {(["R1", "R2"] as const).map((resource) => {
                const owner = holder[resource]
                if (!owner) return null
                const [from, to] = shorten(AT[resource], AT[owner])
                return <Arrow key={resource} scale={scale} from={from} to={to} width={3} className={deadlock ? "stroke-red-500" : "stroke-emerald-500"} />
              })}
              {(["A", "B"] as const).map((who) => {
                const wanted = waits[who]
                if (!wanted) return null
                const [from, to] = shorten(AT[who], AT[wanted])
                return <Arrow key={who} scale={scale} from={from} to={to} width={3} className={deadlock ? "stroke-red-500" : "stroke-orange-500"} />
              })}
              {(["A", "B"] as const).map((who) => (
                <g key={who}>
                  <circle cx={scale.px(AT[who][0])} cy={scale.py(AT[who][1])} r={19} strokeWidth={2} className={cn("fill-background", who === "A" ? "stroke-blue-500" : "stroke-orange-500")} />
                  <text x={scale.px(AT[who][0])} y={scale.py(AT[who][1]) + 5} textAnchor="middle" fontSize={15} fontWeight={600} className="fill-foreground">{who}</text>
                </g>
              ))}
              {(["R1", "R2"] as const).map((resource) => (
                <g key={resource}>
                  <rect x={scale.px(AT[resource][0]) - 39} y={scale.py(AT[resource][1]) - 14} width={78} height={28} rx={5} strokeWidth={2} className="fill-background stroke-foreground/60" />
                  <text x={scale.px(AT[resource][0])} y={scale.py(AT[resource][1]) + 4.5} textAnchor="middle" fontSize={13} className="fill-foreground">{NAMES[resource]}</text>
                </g>
              ))}
            </>
          )}
        </Plot>
      </div>
      <Moves name="el proceso" blocked={{ A: done.A === 3 || !!waits.A, B: done.B === 3 || !!waits.B }} onMove={(who) => setOrder([...order, who])} onReset={() => setOrder([])} />
      <StepNotes
        index={deadlock ? 1 : finished ? 2 : same ? 3 : 0}
        steps={[
          { title: "Haz que se queden parados los dos", note: "Una flecha que sale de un aparato dice quién lo tiene. Una que sale de un proceso, a qué está esperando." },
          { title: "✗ Interbloqueo", note: "Sigue las flechas: das la vuelta y vuelves al principio. Cada uno espera algo que solo puede soltar el otro, y ninguno va a soltarlo." },
          { title: "✓ Han acabado los dos", note: "Esta vez no se han cruzado. Con el mismo programa y otro reparto de turnos, podrían haberse quedado parados." },
          { title: "Aquí no se puede", note: "Los dos piden primero el escáner. Quien no lo consigue se queda esperando sin tener nada, y sin nada en la mano no puede cerrar el ciclo." },
        ]}
      />
    </AnimationFrame>
  )
}
