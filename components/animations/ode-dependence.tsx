"use client"

import { useState } from "react"
import { area, flow, flowPath, separationBound, type Field, type Vec } from "@/lib/animations/flows"
import { planarOrbit } from "@/lib/tools/ode/integrate"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, format, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock, type Range } from "./plot"

const END = 2
type Funnel = { id: string; text: string; y: Range; solution: (start: number, delta: number) => (t: number) => number; title: string; note: string }
const FUNNELS: Funnel[] = [
  { id: "crece", text: "x′ = x", y: [-1, 8], solution: (start) => (t) => start * Math.exp(t), title: "La cota se alcanza", note: "Las soluciones se separan justo lo que dice la cota, ni un poco menos. Por eso no se puede mejorar sin saber algo más de f." },
  { id: "frena", text: "x′ = −x", y: [-3.5, 5], solution: (start) => (t) => start * Math.exp(-t), title: "La cota sobra, y mucho", note: "La constante de Lipschitz también es 1, así que la cota es la misma. Pero aquí las soluciones se acercan: la cota no distingue entre crecer y frenar." },
  { id: "perturbado", text: "x′ = x + δ", y: [-1, 8], solution: (start, delta) => (t) => (start + delta) * Math.exp(t) - delta, title: "Mismo punto de salida, otra ecuación", note: "Ahora lo que cambia es la ecuación: se comete un error δ en cada instante, y los primeros errores son los que más tiempo tienen para crecer." },
]

// La desigualdad fundamental como un embudo alrededor de φ₁, del que φ₂ no puede salir.
export function FundamentalFunnel() {
  const [id, setId] = useState("crece")
  const [first, setFirst] = useState(0.4)
  const [second, setSecond] = useState(0.7)
  const [delta, setDelta] = useState(0.4)
  const clock = useClock(END, 3, 1.4)
  const index = FUNNELS.findIndex((option) => option.id === id)
  const current = FUNNELS[index]
  const perturbed = id === "perturbado"
  const choose = (value: string) => {
    setId(value)
    if (value !== "frena") {
      setFirst(Math.max(first, 0))
      setSecond(Math.max(second, 0))
    }
  }
  const [one, two] = [current.solution(first, 0), perturbed ? current.solution(first, delta) : current.solution(second, 0)]
  const bound = (t: number) => separationBound(perturbed ? 0 : first - second, perturbed ? delta : 0, t)
  const within = { x: [0, 0] as Range, y: [id === "frena" ? -1 : 0, 1] as Range }
  const t = Math.max(clock.t, 0.01)
  return (
    <AnimationFrame title="La segunda solución no puede salir del embudo">
      <Choices label="Ecuación" options={FUNNELS} value={id} onChange={choose} />
      <Plot x={[-0.08, 2.05]} y={current.y} xName="t" yName="x" label={`Separación ${format(Math.abs(one(t) - two(t)))}, cota ${format(bound(t))}`}>
        {(scale) => (
          <>
            <path d={`${pathOf([...sample((s) => one(s) + bound(s), [0, t]), ...sample((s) => one(s) - bound(s), [0, t]).reverse()], scale)}Z`} className="fill-blue-500/12" />
            <path d={pathOf(sample(one, [0, END]), scale)} fill="none" strokeWidth={1.5} strokeDasharray="4 4" className="stroke-blue-500/60" />
            <path d={pathOf(sample(two, [0, END]), scale)} fill="none" strokeWidth={1.5} strokeDasharray="4 4" className="stroke-orange-500/60" />
            <path d={pathOf(sample(one, [0, t]), scale)} fill="none" strokeWidth={3} className="stroke-blue-500" />
            <path d={pathOf(sample(two, [0, t]), scale)} fill="none" strokeWidth={3} className="stroke-orange-500" />
            <line x1={scale.px(t)} x2={scale.px(t)} y1={scale.py(one(t))} y2={scale.py(two(t))} strokeWidth={5} className="stroke-foreground" />
            {!perturbed && <DragPoint scale={scale} at={[0, second]} axis="y" within={within} step={0.05} label="Condición inicial de φ₂" onMove={([, y]) => setSecond(y)} />}
            <DragPoint scale={scale} at={[0, first]} axis="y" within={within} step={0.05} label={perturbed ? "Condición inicial" : "Condición inicial de φ₁"} className="fill-blue-500" onMove={([, y]) => setFirst(y)} />
          </>
        )}
      </Plot>
      {perturbed ? (
        <Slider label={`Error de la ecuación: δ = ${format(delta)}`} value={delta} range={[0, 1]} step={0.05} onChange={setDelta} />
      ) : (
        <Slider label={`Salida de φ₂: ${format(second)}`} value={second} range={within.y} step={0.05} onChange={setSecond} />
      )}
      <TimeControl clock={clock} label={(time) => `t = ${time}`} />
      <Readout
        items={[
          { label: "Se han separado", value: format(Math.abs(one(t) - two(t))), tone: "moving" },
          { label: "Como mucho podían", value: format(bound(t)), tone: "exact" },
        ]}
      />
      <StepNotes index={index} steps={FUNNELS} />
    </AnimationFrame>
  )
}

type Blob = { id: string; text: string; field: Field; view: { x: Range; y: Range }; radius: number; start: Vec; end: number; seeds: Vec[]; title: string; note: string }
const BLOBS: Blob[] = [
  {
    id: "silla",
    text: "(x₁, −x₂)",
    field: (x, y) => [x, -y],
    view: { x: [-3, 3], y: [-2, 2] },
    radius: 0.35,
    start: [0.45, 1.3],
    end: 1.7,
    seeds: [[0.4, 1], [1.2, 1], [-0.4, 1], [-1.2, 1], [0.4, -1], [1.2, -1], [-0.4, -1], [-1.2, -1]],
    title: "Se estira en una dirección y se aplasta en la otra",
    note: "Dos puntos que empiezan juntos pueden acabar lejos si están separados en horizontal. Ponlos sobre el eje vertical y mira cómo la mancha se parte hacia los dos lados.",
  },
  {
    id: "pendulo",
    text: "Péndulo",
    field: (x, y) => [y, -Math.sin(x)],
    view: { x: [-3.6, 3.6], y: [-2.4, 2.4] },
    radius: 0.35,
    start: [1.6, 0],
    end: 14,
    seeds: [[0.7, 0], [1.4, 0], [2.1, 0], [2.7, 0], [0, 2.2], [0, -2.2]],
    title: "Se enrolla",
    note: "Los péndulos que salen más alto tardan más en volver, así que la mancha se retrasa por fuera y acaba enrollada. A cada instante, un cambio pequeño al salir es un cambio pequeño al llegar. Pero «pequeño» cuesta cada vez más.",
  },
]

// La solución general como una aplicación: mueve a la vez todas las condiciones iniciales de una mancha.
export function FlowBlob() {
  const [id, setId] = useState("silla")
  const [center, setCenter] = useState<Vec>(BLOBS[0].start)
  const [fraction, setFraction] = useState(1)
  const index = BLOBS.findIndex((option) => option.id === id)
  const current = BLOBS[index]
  const clock = useClock(1, 5, 0.6)
  const t = clock.t * current.end
  const ring = Array.from({ length: 160 }, (_, i): Vec => [center[0] + fraction * current.radius * Math.cos((i * Math.PI) / 80), center[1] + fraction * current.radius * Math.sin((i * Math.PI) / 80)])
  const image = ring.map((p) => flow(current.field, p, t, 0.05)).map(([x, y]) => ({ x, y }))
  const start = ring.map(([x, y]) => ({ x, y }))
  const [ex, ey] = flow(current.field, center, t)
  return (
    <AnimationFrame title="Suelta muchos puntos a la vez">
      <Choices
        label="Campo"
        options={BLOBS}
        value={id}
        onChange={(value) => {
          setId(value)
          setCenter(BLOBS.find((option) => option.id === value)!.start)
        }}
      />
      <Plot x={current.view.x} y={current.view.y} ratio={0.62} max={440} xName="x₁" yName="x₂" label={`Mancha de condiciones iniciales en t = ${format(t)}`}>
        {(scale) => (
          <>
            {current.seeds.map(([x, y]) => (
              <path key={`${x} ${y}`} d={pathOf(planarOrbit(current.field, { x, y }, current.view).points, scale)} fill="none" strokeWidth={1.3} className="stroke-muted-foreground/35" />
            ))}
            <path d={`${pathOf(start, scale)}Z`} strokeWidth={1.5} strokeDasharray="4 4" className="fill-blue-500/10 stroke-blue-500" />
            <path d={pathOf(flowPath((s) => flow(current.field, center, s, 0.05), 0, t), scale)} fill="none" strokeWidth={1.5} className="stroke-orange-500" />
            <path d={`${pathOf(image, scale)}Z`} strokeWidth={2.5} className="fill-orange-500/25 stroke-orange-500" />
            <circle cx={scale.px(ex)} cy={scale.py(ey)} r={3.5} className="fill-orange-600" />
            <DragPoint scale={scale} at={center} within={{ x: [current.view.x[0] * 0.8, current.view.x[1] * 0.8], y: [current.view.y[0] * 0.8, current.view.y[1] * 0.8] }} label="Centro de la mancha" className="fill-blue-500" onMove={setCenter} />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} label={() => `t = ${format(t)}`} />
      <Slider label="Tamaño de la mancha" value={fraction} range={[0.1, 1]} step={0.05} onChange={setFraction} />
      <Readout items={[{ label: "Área al salir", value: format(area(start), 3), tone: "exact" }, { label: "Área ahora", value: format(area(image), 3), tone: "moving" }]} />
      <StepNotes index={index} steps={BLOBS} />
    </AnimationFrame>
  )
}
