"use client"

import { useState } from "react"
import { crossing, distance, NEARLY_PARALLEL, residual, residualRegion, solve, WELL_CROSSED, type System, type Vec } from "@/lib/animations/matrices"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, format, pathOf, Plot, Readout, Slider, type Range, type Scale } from "./plot"

const SYSTEMS: { id: string; text: string; system: System }[] = [
  { id: "apuntes", text: "Casi paralelas", system: NEARLY_PARALLEL },
  { id: "bien", text: "Bien cruzadas", system: WELL_CROSSED },
]
// Recta p·x₁ + q·x₂ = c, de lado a lado del dibujo.
const linePath = ([p, q]: Vec, c: number, [from, to]: Range, scale: Scale) => pathOf([from, to].map((x) => ({ x, y: (c - p * x) / q })), scale)
const polygon = (points: Vec[], scale: Scale) => `${pathOf(points.map(([x, y]) => ({ x, y })), scale)}Z`
const X: Range = [-2.2, 4.2]
const Y: Range = [-1.1, 2.7]

const NUDGES = [
  { title: "Una centésima mueve la solución dos unidades", note: "Las rectas van casi una encima de la otra. Al desplazar una un pelo, el corte resbala a lo largo de las dos." },
  { title: "Una centésima mueve la solución menos de una centésima", note: "Aquí el corte está bien definido, y el mismo cambio en los datos no se aprecia." },
]
// El sistema de los apuntes: mover b₂ una centésima cambia la solución de (1, 1) a (−1, 0).
export function NudgedLines() {
  const [id, setId] = useState("apuntes")
  const [nudge, setNudge] = useState(0)
  const index = SYSTEMS.findIndex((option) => option.id === id)
  const { system } = SYSTEMS[index]
  const { a, b } = system
  const moved: Vec = [b[0], b[1] + nudge]
  const [x, near] = [solve(system), solve({ a, b: moved })]
  return (
    <AnimationFrame title="Mueve una recta una centésima">
      <Choices label="Sistema" options={SYSTEMS} value={id} onChange={setId} />
      <Plot x={X} y={Y} ratio={0.55} max={400} xName="x₁" yName="x₂" label={`La solución es (${format(near[0])}; ${format(near[1])})`}>
        {(scale) => (
          <>
            <path d={linePath(a[0], b[0], X, scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            <path d={linePath(a[1], moved[1], X, scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
            <path d={pathOf([{ x: x[0], y: x[1] }, { x: near[0], y: near[1] }], scale)} fill="none" strokeWidth={6} strokeLinecap="round" className="stroke-red-500/60" />
            <circle cx={scale.px(x[0])} cy={scale.py(x[1])} r={6} strokeWidth={2} className="fill-blue-500 stroke-background" />
            <circle cx={scale.px(near[0])} cy={scale.py(near[1])} r={7.5} strokeWidth={2} className="fill-orange-500 stroke-background" />
          </>
        )}
      </Plot>
      <Slider label={`Término independiente b₂ = ${format(moved[1], 3)}`} value={nudge} range={[-0.01, 0.01]} step={0.001} onChange={setNudge} />
      <Readout items={[{ label: "Solución:", value: `(${format(near[0])}; ${format(near[1])})`, tone: "moving" }, { label: "Cambio en b:", value: format(Math.abs(nudge), 3) }, { label: "Cambio en x:", value: format(distance(x, near), 3), tone: distance(x, near) > 0.1 ? "bad" : "ok" }]} />
      <StepNotes index={index} steps={NUDGES} />
    </AnimationFrame>
  )
}

const EPSILON = 0.08
const WIDE: Range = [-2.6, 2.6]
// Cada recta con su margen de error: la solución puede estar en cualquier punto del rombo, y lo alargado que es, es κ₂.
export function CrossingAngle() {
  const [degrees, setDegrees] = useState(60)
  const { half, kappa, long, short } = crossing(degrees, EPSILON)
  const slope = Math.tan(half)
  const gap = EPSILON / Math.cos(half)
  return (
    <AnimationFrame title="El ángulo entre las dos rectas">
      <Plot x={WIDE} y={[-1.3, 1.3]} ratio={0.5} min={100} max={999} label={`Rectas con un ángulo de ${degrees} grados y número de condición ${format(kappa, 1)}`}>
        {(scale) => (
          <>
            {[slope, -slope].map((m, i) => (
              <g key={i} className={i ? "fill-orange-500/20 stroke-orange-500" : "fill-blue-500/20 stroke-blue-500"}>
                <path d={polygon([[-2.6, -2.6 * m - gap], [2.6, 2.6 * m - gap], [2.6, 2.6 * m + gap], [-2.6, -2.6 * m + gap]], scale)} stroke="none" />
                <path d={pathOf(WIDE.map((x) => ({ x, y: m * x })), scale)} fill="none" strokeWidth={2} />
              </g>
            ))}
            <path d={polygon([[long, 0], [0, short], [-long, 0], [0, -short]], scale)} strokeWidth={2} className="fill-red-500/50 stroke-red-600 dark:stroke-red-400" />
          </>
        )}
      </Plot>
      <Slider label={`Ángulo: ${degrees}°`} value={degrees} range={[4, 90]} step={1} onChange={setDegrees} />
      <Readout items={[{ label: "Número de condición κ₂:", value: format(kappa, 1), tone: kappa > 10 ? "bad" : "ok" }, { label: "Largo del rombo:", value: format(2 * long) }, { label: "Ancho:", value: format(2 * short) }]} />
      <p className="text-sm text-muted-foreground">La franja de cada recta es el margen de error de sus datos, siempre el mismo. La solución puede ser cualquier punto del rombo rojo.</p>
    </AnimationFrame>
  )
}

const TOLERANCE = 0.05
const RESIDUALS = [
  { title: "Un residuo pequeño no dice nada", note: "Muévete por la franja verde: las dos ecuaciones casi se cumplen y la solución está a varias unidades." },
  { title: "Residuo pequeño, error pequeño", note: "La zona verde es un cuadradito alrededor de la solución. Si las ecuaciones casi se cumplen, estás cerca." },
]
// Residuo contra error: dónde se cumplen casi las dos ecuaciones.
export function SmallResidual() {
  const [id, setId] = useState("apuntes")
  const [guess, setGuess] = useState<Vec>([3, 2])
  const index = SYSTEMS.findIndex((option) => option.id === id)
  const { system } = SYSTEMS[index]
  const { a, b } = system
  const x = solve(system)
  const [left, error] = [residual(system, guess), distance(x, guess)]
  return (
    <AnimationFrame title="¿Cómo sé si voy bien?">
      <Choices label="Sistema" options={SYSTEMS} value={id} onChange={setId} />
      <Plot x={X} y={Y} ratio={0.55} max={400} xName="x₁" yName="x₂" label={`Aproximación (${format(guess[0])}; ${format(guess[1])}) con residuo ${format(left, 3)}`}>
        {(scale) => (
          <>
            <path d={linePath(a[0], b[0], X, scale)} fill="none" strokeWidth={1.5} className="stroke-blue-500" />
            <path d={linePath(a[1], b[1], X, scale)} fill="none" strokeWidth={1.5} className="stroke-blue-500" />
            <path d={polygon(residualRegion(system, TOLERANCE), scale)} className="fill-emerald-500/50" />
            <path d={pathOf([x, guess].map(([p, q]) => ({ x: p, y: q })), scale)} fill="none" strokeWidth={1.5} strokeDasharray="4 4" className="stroke-red-500" />
            <circle cx={scale.px(x[0])} cy={scale.py(x[1])} r={6} strokeWidth={2} className="fill-blue-500 stroke-background" />
            <DragPoint scale={scale} at={guess} within={{ x: [-2, 4], y: [-0.9, 2.5] }} label="Aproximación" onMove={setGuess} />
          </>
        )}
      </Plot>
      <Readout items={[{ label: "Residuo:", value: format(left, 3), tone: left <= TOLERANCE ? "ok" : "bad" }, { label: "Error de verdad:", value: format(error, 3), tone: error < 0.1 ? "ok" : "bad" }]} />
      <StepNotes index={index} steps={RESIDUALS} />
    </AnimationFrame>
  )
}
