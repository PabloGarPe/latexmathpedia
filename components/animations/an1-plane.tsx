"use client"

import { useState } from "react"
import { CUTS, directional, errorOverDistance, heading, HILL, magnified, ZOOMED, type CutId, type Vec, type ZoomId } from "@/lib/animations/analysis1"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { blue, orange, Scene } from "./an1-surface"
import { Arrow, Choices, DragPoint, format, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock, type Range } from "./plot"

const keys = <T extends string>(record: Record<T, unknown>) => Object.keys(record) as T[]
const times = (zoom: number) => `×${zoom < 10 ? format(zoom, 1).replace(",0", "") : Math.round(zoom)}`

// La misma superficie con una lupa: la lisa acaba siendo su plano, el pliegue y el pico no cambian.
export function SurfaceZoom() {
  const [id, setId] = useState<ZoomId>("lisa")
  const clock = useClock(5, 5)
  const zoom = 2 ** clock.t
  const { f, slope } = ZOOMED[id]
  const error = errorOverDistance(f, slope, 1 / zoom)
  const flat = id === "lisa" && error < 0.05
  return (
    <AnimationFrame title="Acércate al punto">
      <Choices<ZoomId> label="Superficie" options={keys(ZOOMED).map((value) => ({ value, text: ZOOMED[value].text }))} value={id} onChange={setId} />
      <Scene
        label={`${ZOOMED[id].text}, a ${format(zoom, 1)} aumentos; el error entre la distancia es ${format(error)}`}
        sheets={[{ f: magnified(f, zoom), paint: blue }, { f: (x, y) => slope[0] * x + slope[1] * y, paint: orange, opacity: 0.55 }]}
        dots={[[0, 0, 0]]}
        tall={0.6}
        y={[-0.9, 0.9]}
      />
      <TimeControl clock={clock} play="Acercarse" label={() => `Lupa: ${times(zoom)}`} />
      <Readout items={[{ label: "Error entre distancia:", value: format(error, 3), tone: id === "lisa" ? (flat ? "ok" : "moving") : "bad" }]} />
      <StepNotes
        index={id === "lisa" ? (flat ? 1 : 0) : id === "pliegue" ? 2 : 3}
        steps={[
          { title: "De lejos se separan", note: "En azul, la superficie; en naranja, su plano tangente. El número es lo que se separan en el borde, comparado con lo lejos que está el borde." },
          { title: "De cerca son lo mismo", note: "El error se ha ido a 0 mucho antes que la distancia. Eso es ser diferenciable en el punto." },
          { title: "El pliegue sigue ahí", note: "Por mucho que te acerques, la arista no se abre. Ningún plano se pega a los dos lados a la vez." },
          { title: "El pico sigue pinchando", note: "Un cono se ve igual a cualquier distancia. El error nunca baja, pongas el plano que pongas." },
        ]}
      />
    </AnimationFrame>
  )
}

const TAME: Range = [-1, 1]
// Se corta la superficie en una dirección y se compara su pendiente con la que daría el plano de las parciales.
export function DirectionCut() {
  const [id, setId] = useState<CutId>("enganosa")
  const clock = useClock(180, 6)
  const degrees = [0, 90, 180].find((stop) => Math.abs(stop - clock.t) < 2) ?? clock.t
  const [u, v] = heading(degrees)
  const { f, plane } = CUTS[id]
  const guess = plane[0] * u + plane[1] * v
  const slope = directional(id, degrees)
  const lift = f(0, 0)
  const onAxis = degrees % 90 === 0
  const cross = id === "cruz"
  const fits = slope !== null && Math.abs(slope - guess) < 0.005
  const ticks = Array.from({ length: 41 }, (_, i) => -1 + i / 20)
  return (
    <AnimationFrame title="Corta en todas las direcciones">
      <Choices<CutId> label="Función" options={keys(CUTS).map((value) => ({ value, text: CUTS[value].text }))} value={id} onChange={setId} />
      <div className="grid items-center gap-3 sm:grid-cols-2">
        <Scene
          label={`${CUTS[id].text}, cortada a ${Math.round(degrees)} grados`}
          sheets={[{ f: cross ? () => 0 : f, paint: blue }]}
          tall={cross ? 0.8 : 0.6}
          y={cross ? [-0.6, 1.1] : [-0.85, 0.85]}
          dots={[[0, 0, lift]]}
          curves={[
            ...(cross ? [0, 90].map((side) => ({ points: ticks.map((t): [number, number, number] => [t * heading(side)[0], t * heading(side)[1], 1]), className: "stroke-blue-600 dark:stroke-blue-300", width: 3 })) : []),
            ...(cross && !onAxis ? [{ points: ticks.map((t): [number, number, number] => [t * u, t * v, 0]), className: "stroke-orange-500", width: 4 }] : [{ points: ticks.map((t): [number, number, number] => [t * u, t * v, f(t * u, t * v)]), className: "stroke-orange-500", width: 4 }]),
          ]}
        />
        <Plot x={TAME} y={cross ? [-0.4, 1.6] : [-1, 1]} ratio={0.76} min={200} label={`El corte: pendiente ${slope === null ? "no hay" : format(slope)}, el plano dice ${format(guess)}`}>
          {(scale) => (
            <>
              <path d={pathOf(sample((t) => lift + guess * t, TAME, 2), scale)} fill="none" strokeWidth={2} strokeDasharray="6 4" className="stroke-blue-600 dark:stroke-blue-400" />
              <path d={pathOf(cross && !onAxis ? sample(() => 0, TAME, 2) : sample((t) => f(t * u, t * v), TAME, 120), scale)} fill="none" strokeWidth={3} className="stroke-orange-500" />
              {cross && !onAxis && <circle cx={scale.px(0)} cy={scale.py(0)} r={5} strokeWidth={2} className="fill-background stroke-orange-500" />}
              <circle cx={scale.px(0)} cy={scale.py(lift)} r={5} strokeWidth={2} className="fill-foreground stroke-background" />
            </>
          )}
        </Plot>
      </div>
      <TimeControl clock={clock} play="Girar" label={() => `Dirección: ${Math.round(degrees)}°`} />
      <Readout items={[{ label: "Pendiente del corte:", value: slope === null ? "no hay" : format(slope), tone: fits ? "ok" : "bad" }, { label: "La del plano:", value: format(guess), tone: "exact" }]} />
      <StepNotes
        index={id === "lisa" ? 0 : id === "enganosa" ? (onAxis ? 1 : 2) : onAxis ? 3 : 4}
        steps={[
          { title: "Un plano da la pendiente de todos los cortes", note: "Al girar, la curva naranja siempre roza la recta azul. Con dos pendientes, las parciales, ya sabes todas." },
          { title: "Por los ejes todo parece llano", note: "Las dos parciales valen 0. Si hubiera plano tangente, sería el horizontal. Gira el corte." },
          { title: "Fuera de los ejes hay cuesta", note: "Cada corte es una recta perfecta, pero su pendiente no es la del plano. Hay derivada en todas las direcciones y no hay plano." },
          { title: "Por los ejes vale 1, sin moverse", note: "Las parciales existen y valen 0. Pero solo has mirado dos rectas de todo el plano." },
          { title: "En cualquier otra dirección se cae", note: "La función vale 0 en toda la recta, salvo en el centro, donde vale 1. Ni siquiera es continua." },
        ]}
      />
    </AnimationFrame>
  )
}

const [WIDE, DEEP]: Range[] = [[-3.4, 3.4], [-2.1, 2.1]]
const HEIGHTS = [2.6, 2, 1.3, 0.5, -0.4, -1.4]
const ring = (height: number) => Array.from({ length: 73 }, (_, i) => ({ x: 2 * Math.sqrt(3 - height) * Math.cos((i * Math.PI) / 36), y: Math.sqrt(3 - height) * Math.sin((i * Math.PI) / 36) }))
// El gradiente sobre las curvas de nivel y la pendiente en la dirección que se elija.
export function GradientCompass() {
  const [raw, setRaw] = useState<Vec>([2, 0.7])
  const clock = useClock(360, 7, 20)
  const top = Math.hypot(...raw) < 0.12
  const at: Vec = top ? [0, 0] : raw
  const [gx, gy] = HILL.gradient(...at)
  const size = Math.hypot(gx, gy)
  const best = ((Math.atan2(gy, gx) * 180) / Math.PI + 360) % 360
  const stops = top ? [] : [0, 90, 180, 270].map((turn) => (best + turn) % 360)
  const degrees = stops.find((stop) => Math.abs(stop - clock.t) < 3) ?? clock.t
  const [u, v] = heading(degrees)
  const slope = gx * u + gy * v
  const level = Math.abs(slope) < 0.005
  const way = stops.indexOf(degrees)
  const tone = level ? "stroke-foreground" : slope > 0 ? "stroke-emerald-600 dark:stroke-emerald-400" : "stroke-red-600 dark:stroke-red-400"
  return (
    <AnimationFrame title="Una brújula en la ladera">
      <Plot x={WIDE} y={DEEP} axes={false} ratio={4.2 / 6.8} min={100} max={460} label={`Punto (${format(at[0])}; ${format(at[1])}); en la dirección ${Math.round(degrees)} grados la pendiente es ${format(slope)}`}>
        {(scale) => (
          <>
            {HEIGHTS.map((height) => <path key={height} d={pathOf(ring(height), scale)} fill="none" className="stroke-blue-500/45" />)}
            <path d={pathOf(ring(HILL.f(...at)), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
            <text x={scale.px(0)} y={scale.py(0) + 4.5} textAnchor="middle" fontSize={12} className="fill-muted-foreground">cima</text>
            <circle cx={scale.px(at[0])} cy={scale.py(at[1])} r={scale.px(1) - scale.px(0)} fill="none" strokeDasharray="3 4" className="stroke-foreground/35" />
            <Arrow scale={scale} from={at} to={[at[0] + 0.45 * gx, at[1] + 0.45 * gy]} width={5} className="stroke-orange-500" />
            <Arrow scale={scale} from={at} to={[at[0] + u, at[1] + v]} className={tone} />
            <DragPoint scale={scale} at={at} within={{ x: [-2.9, 2.9], y: [-1.5, 1.5] }} label="Dónde estás" className="fill-foreground" onMove={setRaw} />
          </>
        )}
      </Plot>
      <Plot x={[0, 360]} y={[-3.4, 3.4]} ratio={0.24} min={130} max={170} label={`Pendiente según la dirección: entre ${format(-size)} y ${format(size)}`}>
        {(scale) => (
          <>
            <path d={pathOf(sample((angle) => gx * heading(angle)[0] + gy * heading(angle)[1], [0, 360], 90), scale)} fill="none" strokeWidth={2.5} className="stroke-foreground/50" />
            {!top && <line x1={scale.px(best)} x2={scale.px(best)} y1={0} y2={scale.height} strokeDasharray="5 4" strokeWidth={2} className="stroke-orange-500" />}
            <line x1={scale.px(degrees)} x2={scale.px(degrees)} y1={scale.py(0)} y2={scale.py(slope)} strokeWidth={4} className={tone} />
            <circle cx={scale.px(degrees)} cy={scale.py(slope)} r={5} className="fill-foreground" />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Girar" label={() => `Hacia dónde caminas: ${Math.round(degrees)}°`} />
      <Readout items={[{ label: "Pendiente:", value: format(slope), tone: level ? "neutral" : slope > 0 ? "ok" : "bad" }, { label: "La mayor posible, ‖∇f‖:", value: format(size), tone: "moving" }]} />
      <StepNotes
        index={top ? 4 : way === 0 ? 1 : level ? 2 : way === 2 ? 3 : 0}
        steps={[
          { title: "Cada dirección tiene su pendiente", note: "La flecha naranja es el gradiente. La otra es hacia dónde caminas: verde si subes, roja si bajas. Abajo, la pendiente de todas las direcciones." },
          { title: "Con el gradiente: la subida más dura", note: "Ninguna otra dirección sube más. Fíjate en que no apunta a la cima: solo sabe lo que pasa a tu alrededor." },
          { title: "En ángulo recto con el gradiente: llano", note: "Vas por la curva de nivel, así que ni subes ni bajas." },
          { title: "Contra el gradiente: la bajada más dura", note: "La misma cuesta que antes, al revés." },
          { title: "En la cima no hay cuesta", note: "El gradiente es 0 y todas las direcciones salen llanas. Es un punto crítico." },
        ]}
      />
    </AnimationFrame>
  )
}
