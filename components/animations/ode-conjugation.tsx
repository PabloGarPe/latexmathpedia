"use client"

import { useState } from "react"
import { CONJUGATIONS, flowPath, straighten, straightens, type Field, type Vec } from "@/lib/animations/flows"
import { planarOrbit } from "@/lib/tools/ode/integrate"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, format, pathOf, Plot, Readout, Slider, TimeControl, useClock, type Range } from "./plot"

const VIEW: { x: Range; y: Range } = { x: [-2.4, 2.4], y: [-1.75, 1.75] }
const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => (2 * i) / count - 1)
const FIELDS: { id: string; text: string; field: Field; at: Vec; seeds: Vec[] }[] = [
  { id: "apuntes", text: "(x₁² − 1, x₁)", field: (x) => [x * x - 1, x], at: [0.1, -0.2], seeds: [-2, -1.2, -0.4, 0.4, 1.2, 2].flatMap((y): Vec[] => [[0, y], [-1.5, y], [1.5, y]]).concat([[1, 0], [-1, 0]]) },
  { id: "silla", text: "(x₁, −x₂)", field: (x, y) => [x, -y], at: [1.2, 0.5], seeds: [0.35, 0.8, 1.3].flatMap((k): Vec[] => [[k, k], [-k, k], [k, -k], [-k, -k]]).concat([[0, 1], [0, -1], [1, 0], [-1, 0]]) },
]

// Cerca de un punto regular, un cambio de coordenadas convierte las órbitas en rectas recorridas a velocidad constante.
export function StraightenFlow() {
  const [id, setId] = useState("apuntes")
  const [p, setP] = useState<Vec>(FIELDS[0].at)
  const [half, setHalf] = useState(0.6)
  const clock = useClock(1, 2.5)
  const { field, seeds } = FIELDS.find((option) => option.id === id)!
  const speed = Math.hypot(...field(...p))
  const regular = speed > 0.02
  const good = straightens(field, p, half)
  const reach = regular ? (1.1 * half) / speed : 0
  const point = (s: number, c: number) => {
    const [x, y] = straighten(field, p, s * reach, c * half, clock.t)
    return { x, y }
  }
  const orbits = regular ? steps(8).map((c) => steps(32).map((s) => point(s, c))) : []
  const cuts = regular ? steps(8).map((s) => steps(24).map((c) => point(s, c))) : []
  return (
    <AnimationFrame title="Endereza las órbitas alrededor de un punto">
      <Choices
        label="Campo"
        options={FIELDS}
        value={id}
        onChange={(value) => {
          setId(value)
          setP(FIELDS.find((option) => option.id === value)!.at)
        }}
      />
      <Plot x={VIEW.x} y={VIEW.y} ratio={0.73} max={440} xName="x₁" yName="x₂" label={`Entorno del punto (${format(p[0])}; ${format(p[1])})`}>
        {(scale) => (
          <>
            <g opacity={1 - 0.7 * clock.t}>
              {seeds.map(([x, y]) => (
                <path key={`${x} ${y}`} d={pathOf(planarOrbit(field, { x, y }, VIEW).points, scale)} fill="none" strokeWidth={1.3} className="stroke-muted-foreground/45" />
              ))}
            </g>
            <path d={cuts.map((cut) => pathOf(cut, scale)).join("")} fill="none" strokeWidth={1.3} className={good ? "stroke-blue-500/60" : "stroke-red-500/60"} />
            <path d={orbits.map((orbit) => pathOf(orbit, scale)).join("")} fill="none" strokeWidth={2.4} className={good ? "stroke-orange-500" : "stroke-red-500"} />
            <DragPoint scale={scale} at={p} within={{ x: [-1.9, 1.9], y: [-1.3, 1.3] }} label="Punto alrededor del que se endereza" className="fill-foreground" onMove={setP} />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} label={() => "Cuánto se ha enderezado"} play="Enderezar" />
      <Slider label="Tamaño del entorno" value={half} range={[0.1, 1.4]} step={0.05} onChange={setHalf} />
      <Readout
        items={[
          { label: "Velocidad en el punto:", value: format(speed) },
          { label: "¿Se endereza?", value: good ? "sí" : regular ? "no: demasiado grande" : "no: punto singular", tone: good ? "ok" : "bad" },
        ]}
      />
    </AnimationFrame>
  )
}

const NOTES = [
  { title: "El mismo retrato visto en otras coordenadas", note: "Los dos puntos van siempre a la par: uno es la imagen del otro en todos los instantes. Aquí h es lineal, y los valores propios de los dos campos son los mismos." },
  { title: "Un nodo y un foco también, pero con un precio", note: "Se puede pasar de uno a otro girando más cuanto más cerca del origen. El cambio h es continuo, pero no derivable en el origen. Los valores propios son distintos." },
]
const SQUARE: Range = [-2, 2]
const SEEDS: Vec[] = Array.from({ length: 12 }, (_, i) => [1.2 * Math.cos((i * Math.PI) / 6 + 0.2), 1.2 * Math.sin((i * Math.PI) / 6 + 0.2)])

// Conjugación: dos retratos y un punto en cada uno que se mueven al mismo ritmo.
export function ConjugatePortraits() {
  const [id, setId] = useState(CONJUGATIONS[0].id)
  const [p, setP] = useState<Vec>([0.4, 1.4])
  const clock = useClock(1, 4, 0.45)
  const index = CONJUGATIONS.findIndex((option) => option.id === id)
  const { from, to, h } = CONJUGATIONS[index]
  const end = index === 0 ? 1.6 : 3
  const t = clock.t * end
  const image = h(p)
  const sides = [
    { move: from, start: p, at: from(p, t), seeds: SEEDS, color: "stroke-blue-500", dot: "fill-blue-500", name: "A" },
    { move: to, start: image, at: to(image, t), seeds: SEEDS.map(h), color: "stroke-orange-500", dot: "fill-orange-500", name: "B" },
  ]
  return (
    <AnimationFrame title="Dos campos, un mismo movimiento">
      <Choices label="Ejemplo" options={CONJUGATIONS} value={id} onChange={setId} />
      <div className="grid grid-cols-2 gap-3">
        {sides.map(({ move, start, at, seeds, color, dot, name }) => (
          <Plot key={name} x={SQUARE} y={SQUARE} ratio={1} min={140} max={360} label={`Campo ${name}: el punto está en (${format(at[0])}; ${format(at[1])})`}>
            {(scale) => (
              <>
                {seeds.map((seed, i) => (
                  <path key={i} d={pathOf(flowPath((s) => move(seed, s), -2.5, 3, 140), scale)} fill="none" strokeWidth={1.2} className="stroke-muted-foreground/40" />
                ))}
                <path d={pathOf(flowPath((s) => move(start, s), 0, t), scale)} fill="none" strokeWidth={3} className={color} />
                <text x={8} y={20} fontSize={15} fontWeight={600} className="fill-muted-foreground">
                  {name}
                </text>
                <circle cx={scale.px(at[0])} cy={scale.py(at[1])} r={7} strokeWidth={2} className={`${dot} stroke-background`} />
                {name === "A" ? (
                  <DragPoint scale={scale} at={start} within={{ x: [-1.7, 1.7], y: [-1.7, 1.7] }} label="Punto de salida en A" className="fill-foreground" onMove={setP} />
                ) : (
                  <circle cx={scale.px(start[0])} cy={scale.py(start[1])} r={5} className="fill-foreground" />
                )}
              </>
            )}
          </Plot>
        ))}
      </div>
      <TimeControl clock={clock} label={() => `El mismo t en los dos: ${format(t)}`} />
      <StepNotes index={index} steps={NOTES} />
    </AnimationFrame>
  )
}
