"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { dayName, manyGames, matchesYours, matchingPairs, openDoor, otherDoor, pairsOf, ROOM, roomBirthdays, sharedBirthday, type HostKind } from "@/lib/animations/chance"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, pathOf, Plot, Slider, TimeControl, useClock } from "./plot"
import { Stats } from "./tec-diode"

type Score = { played: number; won: number }
const share = ({ played, won }: Score) => (played ? `${won} de ${played}` : "—")
// Monty Hall para jugar: elegir, ver abrirse una puerta y decidir si se cambia.
export function MontyPlay() {
  const [prize, setPrize] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [opened, setOpened] = useState<number | null>(null)
  const [final, setFinal] = useState<number | null>(null)
  const [score, setScore] = useState({ stay: { played: 0, won: 0 }, change: { played: 0, won: 0 } })
  const over = final !== null
  const press = (door: number) => {
    if (over || door === opened) return
    if (pick === null || opened === null) {
      const hidden = Math.floor(Math.random() * 3)
      setPrize(hidden)
      setPick(door)
      return setOpened(openDoor(hidden, door, Math.random()))
    }
    const key = door === pick ? "stay" : "change"
    setFinal(door)
    setScore((all) => ({ ...all, [key]: { played: all[key].played + 1, won: all[key].won + Number(door === prize) } }))
  }
  const again = () => {
    setPick(null)
    setOpened(null)
    setFinal(null)
  }
  return (
    <AnimationFrame title="Tres puertas y un premio">
      <div className="mx-auto grid max-w-md grid-cols-3 gap-3">
        {[0, 1, 2].map((door) => {
          const open = door === opened || over
          return (
            <button
              key={door}
              type="button"
              aria-label={`Puerta ${door + 1}${open ? (door === prize ? ", con el premio" : ", vacía") : ""}`}
              disabled={over || door === opened}
              onClick={() => press(door)}
              className={cn(
                "grid h-36 place-items-center rounded-t-xl border-2 text-4xl transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                open ? "bg-muted" : "cursor-pointer bg-blue-500/20 hover:bg-blue-500/30",
                door === (final ?? pick) ? "border-orange-500" : "border-foreground/30",
              )}
            >
              {open ? <span aria-hidden="true">{door === prize ? "🎁" : "🐐"}</span> : <span className="font-semibold">{door + 1}</span>}
            </button>
          )
        })}
      </div>
      <Button type="button" size="sm" className="cursor-pointer" disabled={!over} onClick={again}>Otra partida</Button>
      <Stats items={[{ label: "Ganas sin cambiar", value: share(score.stay) }, { label: "Ganas cambiando", value: share(score.change) }]} />
      <StepNotes
        index={pick === null ? 0 : !over ? 1 : final === prize ? 2 : 3}
        steps={[
          { title: "Elige una puerta", note: "Detrás de una hay un premio y detrás de las otras dos, una cabra." },
          { title: "Se abre otra, con una cabra. ¿Cambias?", note: "Pulsa la tuya para quedarte con ella o la otra que sigue cerrada para cambiar." },
          { title: "✓ Premio", note: final === pick ? "Te has quedado con la tuya, y era." : "Has cambiado, y has acertado." },
          { title: "✗ Una cabra", note: "Una partida no demuestra nada. Juega unas cuantas de cada manera y compara." },
        ]}
      />
    </AnimationFrame>
  )
}

const GAMES = 1000
// Mil partidas: la proporción de cada estrategia, según si quien abre la puerta sabe dónde está el premio.
export function MontyMany() {
  const [host, setHost] = useState<HostKind>("sabe")
  const tally = useMemo(() => manyGames(host, GAMES), [host])
  const clock = useClock(GAMES, 5)
  const games = Math.floor(clock.t)
  const now = tally[games]
  const line = (key: "stay" | "change") => tally.slice(1, games + 1).map((row) => ({ x: row.games, y: row[key] / row.games }))
  const limits = host === "sabe" ? [2 / 3, 1 / 3] : [1 / 2]
  const text = (won: number) => (games ? `${Math.round((100 * won) / games)} %` : "—")
  return (
    <AnimationFrame title="Mil partidas de cada manera">
      <Choices label="Quien abre la puerta" options={[{ id: "sabe", text: "Sabe dónde está" }, { id: "azar", text: "Abre al azar" }]} value={host} onChange={(next) => { setHost(next); clock.set(0) }} />
      <Plot x={[0, GAMES]} y={[-0.03, 1.03]} ratio={0.5} label="Proporción de partidas ganadas con cada estrategia" xName="partidas">
        {(scale) => (
          <>
            {limits.map((limit) => <line key={limit} x1={0} x2={scale.width} y1={scale.py(limit)} y2={scale.py(limit)} strokeDasharray="5 5" className="stroke-foreground/40" />)}
            <path d={pathOf(line("stay"), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
            <path d={pathOf(line("change"), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Jugar mil" label={() => <>Partidas: <strong>{games}</strong></>} />
      <Stats items={[{ label: "Sin cambiar", value: text(now.stay), className: "text-blue-700 dark:text-blue-400" }, { label: "Cambiando", value: text(now.change), className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={host === "sabe" ? 0 : 1}
        steps={[
          { title: "Dos de cada tres", note: "Al principio hay de todo. Con muchas partidas, cambiar se va al 67 % y quedarse al 33 %." },
          { title: "Si abre al azar, da igual cambiar", note: "Aquí la puerta se abre sin saber nada, y las partidas en las que sale el premio no cuentan. Lo que se ve es lo mismo, una cabra, pero ya no te está diciendo nada." },
        ]}
      />
    </AnimationFrame>
  )
}

const ALL_DOORS = 100
const [CHOSEN, HIDDEN] = [32, 76]
// Con muchas puertas se ve sin cuentas: abren todas menos la tuya y otra.
export function HundredDoors() {
  const [doors, setDoors] = useState(ALL_DOORS)
  const [open, setOpen] = useState(false)
  const mine = Math.min(CHOSEN, doors - 2)
  const other = Math.min(HIDDEN, doors - 1)
  return (
    <AnimationFrame title="¿Y si hubiera cien puertas?">
      <div className="mx-auto grid max-w-md grid-cols-10 gap-1">
        {Array.from({ length: ALL_DOORS }, (_, i) => {
          const shut = !open || i === mine || i === other
          return <span key={i} aria-hidden="true" className={cn("grid h-7 place-items-center rounded-t-md border text-xs transition-colors", i >= doors ? "invisible" : i === mine ? "border-orange-500 bg-orange-500/40" : !shut ? "border-dashed border-border text-muted-foreground" : open ? "border-blue-600 bg-blue-500/60" : "border-blue-600/50 bg-blue-500/20")}>{shut ? "" : "·"}</span>
        })}
      </div>
      <Slider label={<>Puertas: <strong>{doors}</strong>, y la tuya es la naranja</>} value={doors} range={[3, ALL_DOORS]} step={1} onChange={setDoors} />
      <Button type="button" size="sm" className="cursor-pointer" aria-pressed={open} onClick={() => setOpen(!open)}>
        <span className="grid">
          {[`Abrir ${ALL_DOORS} vacías`, "Volver a cerrar"].map((text, i) => <span key={text} aria-hidden={(i === 1) !== open} className={cn("col-start-1 row-start-1", (i === 1) !== open && "invisible")}>{i === 0 ? (doors === 3 ? "Abrir una vacía" : `Abrir ${doors - 2} vacías`) : text}</span>)}
        </span>
      </Button>
      <Stats items={[{ label: "Está en la tuya", value: `1 de ${doors}`, className: "text-orange-700 dark:text-orange-400" }, { label: open ? "Está en la azul" : "Está en otra", value: `${doors - 1} de ${doors}`, className: "text-blue-700 dark:text-blue-400" }]} />
      <StepNotes
        index={open ? 1 : 0}
        steps={[
          { title: "Seguramente no has acertado", note: "Has elegido una a ciegas. Lo normal es que el premio esté en alguna de las otras." },
          { title: "Todo lo de las otras ha ido a parar a una", note: "Quien sabe dónde está ha abierto todas las vacías y ha esquivado esa. ¿De verdad te quedarías con la tuya?" },
        ]}
      />
    </AnimationFrame>
  )
}

const FIRST_ROOM = 4
// Gente en corro con una raya por pareja: en rojo, las que cumplen el mismo día.
export function RoomPairs() {
  const [people, setPeople] = useState(10)
  const [room, setRoom] = useState(FIRST_ROOM)
  const days = useMemo(() => roomBirthdays(room).slice(0, people), [room, people])
  const matches = matchingPairs(days)
  const at = (i: number): [number, number] => [Math.round(100 * Math.sin((2 * Math.PI * i) / people)) / 100, Math.round(100 * Math.cos((2 * Math.PI * i) / people)) / 100]
  const lucky = new Set(matches.flat())
  return (
    <AnimationFrame title="Las parejas de una sala">
      <div className="mx-auto w-full max-w-sm">
        <Plot x={[-1.15, 1.15]} y={[-1.15, 1.15]} ratio={1} min={0} max={400} axes={false} label={`${people} personas en corro y ${pairsOf(people)} parejas`}>
          {({ px, py }) => {
            const segment = ([i, j]: [number, number]) => { const [p, q] = [at(i), at(j)]; return `M${px(p[0]).toFixed(1)} ${py(p[1]).toFixed(1)}L${px(q[0]).toFixed(1)} ${py(q[1]).toFixed(1)}` }
            const all = days.flatMap((_, i) => days.slice(i + 1).map((_, k): [number, number] => [i, i + 1 + k]))
            return (
              <>
                <path d={all.map(segment).join("")} strokeWidth={0.7} strokeOpacity={people > 30 ? 0.25 : 0.5} className="stroke-blue-500" />
                <path d={matches.map(segment).join("")} strokeWidth={3} className="stroke-orange-500" />
                {days.map((_, i) => <circle key={i} cx={px(at(i)[0])} cy={py(at(i)[1])} r={people > 40 ? 5 : 7} strokeWidth={2} className={cn("stroke-background", lucky.has(i) ? "fill-orange-500" : "fill-blue-600 dark:fill-blue-400")} />)}
              </>
            )
          }}
        </Plot>
      </div>
      <Slider label={<>Personas en la sala: <strong>{people}</strong></>} value={people} range={[2, ROOM]} step={1} onChange={setPeople} />
      <Button type="button" size="sm" className="cursor-pointer" onClick={() => setRoom(room + 1)}>Otra sala</Button>
      <Stats items={[{ label: "Parejas", value: pairsOf(people), className: "text-blue-700 dark:text-blue-400" }, { label: "El mismo día", value: matches.length ? `${dayName(days[matches[0][0]])}${matches.length > 1 ? ` y ${matches.length - 1} más` : ""}` : "nadie", className: matches.length ? "text-orange-700 dark:text-orange-400" : undefined }]} />
      <StepNotes
        index={matches.length ? 1 : 0}
        steps={[
          { title: "Cada raya es una oportunidad", note: "Con una persona más no se añade una raya, sino una por cada persona que ya estaba." },
          { title: "✓ Hay coincidencia", note: "Prueba con 23 personas y ve cambiando de sala: pasa más o menos la mitad de las veces." },
        ]}
      />
    </AnimationFrame>
  )
}

const MAX_PEOPLE = 80
// La probabilidad de que coincidan dos cualesquiera y la de que alguien coincida contigo.
export function BirthdayCurve() {
  const [people, setPeople] = useState(23)
  const curve = (f: (n: number) => number) => Array.from({ length: MAX_PEOPLE }, (_, i) => ({ x: i + 1, y: f(i + 1) }))
  const [any, yours] = [sharedBirthday(people), matchesYours(people)]
  return (
    <AnimationFrame title="Dos cualesquiera, o alguien contigo">
      <Plot x={[0, MAX_PEOPLE]} y={[-0.06, 1.05]} ratio={0.5} label="Probabilidad de coincidencia según las personas" xName="personas">
        {(scale) => (
          <>
            <line x1={0} x2={scale.width} y1={scale.py(0.5)} y2={scale.py(0.5)} strokeDasharray="5 5" className="stroke-foreground/40" />
            <line x1={scale.px(people)} x2={scale.px(people)} y1={0} y2={scale.py(0)} className="stroke-border" />
            <path d={pathOf(curve(sharedBirthday), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
            <path d={pathOf(curve(matchesYours), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
            <circle cx={scale.px(people)} cy={scale.py(any)} r={6} strokeWidth={2} className="fill-orange-500 stroke-background" />
            <circle cx={scale.px(people)} cy={scale.py(yours)} r={6} strokeWidth={2} className="fill-blue-600 stroke-background dark:fill-blue-400" />
          </>
        )}
      </Plot>
      <Slider label={<>Personas: <strong>{people}</strong></>} value={people} range={[2, MAX_PEOPLE]} step={1} onChange={setPeople} />
      <Stats items={[{ label: "Coinciden dos cualesquiera", value: `${format(100 * any, 1)} %`, className: "text-orange-700 dark:text-orange-400" }, { label: "Alguien coincide contigo", value: `${format(100 * yours, 1)} %`, className: "text-blue-700 dark:text-blue-400" }]} />
      <StepNotes
        index={people < 23 ? 0 : 1}
        steps={[
          { title: "Menos de la mitad", note: "La naranja sube despacio al principio y enseguida se dispara, porque las parejas crecen mucho más deprisa que las personas." },
          { title: "Desde 23, lo normal es que coincidan", note: "La azul es la que uno se imagina: que alguien cumpla el día que tú. Esa no llega a la mitad hasta las 253 personas." },
        ]}
      />
    </AnimationFrame>
  )
}
