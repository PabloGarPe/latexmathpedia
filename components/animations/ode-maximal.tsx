"use client"

import { useState } from "react"
import { compact, ESCAPES, exitOf, logistic, square, squareInterval, takeOff } from "@/lib/animations/flows"
import { directionField } from "@/lib/tools/numeric/isoclines"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, format, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock, type Range } from "./plot"

const FIELD = "stroke-muted-foreground/35"

// x′ = x²: se arrastra la condición inicial y la asíntota se mueve con ella.
const T: Range = [-4, 4]
const X: Range = [-3, 3]
export function BlowUpTime() {
  const [[t0, x0], setStart] = useState<[number, number]>([0, 0.6])
  const [from, to] = squareInterval(t0, x0)
  const limit = Number.isFinite(to) ? to : Number.isFinite(from) ? from : null
  const visible: Range = [Math.max(from, T[0]), Math.min(to, T[1])]
  const curve = sample((t) => square(t, t0, x0), visible, 500).map((p) => (Math.abs(p.y) > 9 || !(p.x > from && p.x < to) ? { x: NaN, y: NaN } : p))
  const end = (value: number) => (Number.isFinite(value) ? format(value) : value > 0 ? "∞" : "−∞")
  return (
    <AnimationFrame title="Mueve el punto de salida: la pared se mueve con él">
      <Plot x={T} y={X} xName="t" yName="x" label={`Solución de x′ = x² que pasa por (${format(t0)}; ${format(x0)}). Vive entre ${end(from)} y ${end(to)}`}>
        {(scale) => (
          <>
            <path d={pathOf(directionField((_, x) => x * x, { t: T, y: X }, 17), scale)} fill="none" strokeWidth={1.2} className={FIELD} />
            {limit !== null && <line x1={scale.px(limit)} x2={scale.px(limit)} y1={0} y2={scale.height} strokeWidth={2} strokeDasharray="6 5" className="stroke-red-500" />}
            <rect x={scale.px(visible[0])} y={scale.height - 9} width={Math.max(0, scale.px(visible[1]) - scale.px(visible[0]))} height={9} className="fill-orange-500/40" />
            <path d={pathOf(curve, scale)} fill="none" strokeWidth={3} className="stroke-orange-500" />
            <DragPoint scale={scale} at={[t0, x0]} within={{ x: [-3.5, 3.5], y: [-2.6, 2.6] }} label="Condición inicial" onMove={setStart} />
          </>
        )}
      </Plot>
      <Readout
        items={[
          { label: "x(t₀) = x₀:", value: `x(${format(t0)}) = ${format(x0)}`, tone: "moving" },
          { label: "Vive en", value: `(${end(from)}; ${end(to)})` },
          { label: "Se escapa en", value: limit === null ? "nunca" : `t = ${format(limit)}`, tone: limit === null ? "ok" : "bad" },
        ]}
      />
    </AnimationFrame>
  )
}

// Un compacto que crece dentro del dominio: la solución siempre acaba saliendo.
const VIEW: { t: Range; x: Range } = { t: [-0.15, 4.2], x: [-0.35, 6] }
const ESCAPE_NOTES = [
  { title: "El dominio tiene un borde: x > 0", note: "La solución es un arco de circunferencia que llega a x = 0 en t = 2. Ahí se acaba el dominio. Por mucho que crezca el recuadro, sale por abajo antes de ese instante." },
  { title: "El dominio es todo el plano", note: "No hay borde que tocar, pero en t = 2 la solución ya se ha ido a infinito. Sale por arriba de cualquier recuadro." },
  { title: "El dominio es todo el plano", note: "Está acotada, así que solo puede salir por la derecha: el tiempo se acaba en el recuadro, no en la solución. Vive para siempre." },
]
export function LeavingCompacts() {
  const [id, setId] = useState(ESCAPES[0].id)
  const [size, setSize] = useState(0.6)
  const index = ESCAPES.findIndex((option) => option.id === id)
  const current = ESCAPES[index]
  const box = compact(size)
  const exit = exitOf(current, size)
  const curve = (from: number, to: number) => sample(current.solution, [from, Math.min(to, current.end - 1e-6)], 300)
  return (
    <AnimationFrame title="Agranda el recuadro: ¿por dónde sale la solución?">
      <Choices label="Ecuación" options={ESCAPES} value={id} onChange={setId} />
      <Plot x={VIEW.t} y={VIEW.x} xName="t" yName="x" label={`La solución sale del recuadro por ${exit.side} en t = ${format(exit.t)}`}>
        {(scale) => (
          <>
            {current.id === "borde" && (
              <>
                <rect x={0} y={scale.py(0)} width={scale.width} height={scale.height - scale.py(0)} className="fill-red-500/12" />
                <line x1={0} x2={scale.width} y1={scale.py(0)} y2={scale.py(0)} strokeWidth={2} strokeDasharray="6 5" className="stroke-red-500" />
              </>
            )}
            {current.id === "infinito" && <line x1={scale.px(2)} x2={scale.px(2)} y1={0} y2={scale.height} strokeWidth={2} strokeDasharray="6 5" className="stroke-red-500" />}
            <rect x={scale.px(0)} y={scale.py(box.high)} width={scale.px(box.t) - scale.px(0)} height={scale.py(box.low) - scale.py(box.high)} strokeWidth={2} className="fill-blue-500/10 stroke-blue-500" />
            <path d={pathOf(curve(exit.t, VIEW.t[1]), scale)} fill="none" strokeWidth={2.5} strokeDasharray="5 5" className="stroke-orange-500/60" />
            <path d={pathOf(curve(0, exit.t), scale)} fill="none" strokeWidth={3.5} className="stroke-orange-500" />
            <circle cx={scale.px(0)} cy={scale.py(current.solution(0))} r={5} className="fill-orange-500" />
            <circle cx={scale.px(exit.t)} cy={scale.py(exit.x)} r={7} strokeWidth={2} className="fill-background stroke-orange-500" />
          </>
        )}
      </Plot>
      <Slider label="Tamaño del recuadro" value={size} range={[0.3, 0.97]} step={0.01} onChange={setSize} />
      <Readout items={[{ label: "Sale en", value: `t = ${format(exit.t)}`, tone: "moving" }, { label: "Por", value: exit.side === "derecha" ? "la derecha" : exit.side }]} />
      <StepNotes index={index} steps={ESCAPE_NOTES} />
    </AnimationFrame>
  )
}

// Prolongar un trozo de solución: una sola manera, o muchas si falla la unicidad.
const CASES = [
  { id: "una", text: "x′ = x(3 − x)/2", known: logistic, start: 0 },
  { id: "muchas", text: "x′ = x^(2/3)", known: () => 0, start: 0 },
]
const EXTEND_NOTES = [
  { title: "Solo hay una manera de seguir", note: "Si dos trozos coinciden en un punto, coinciden en todo lo que comparten. Se pegan en uno más largo, y al final queda una única solución que ya no se puede alargar: la maximal." },
  { title: "Se puede seguir de muchas maneras", note: "Hasta aquí la solución vale 0. Puede seguir en 0 o despegar cuando quiera. Cada opción es una solución maximal distinta, así que «la solución» no significa nada todavía." },
]
export function ExtendSolution() {
  const [id, setId] = useState("una")
  const clock = useClock(6, 4, 1.8)
  const index = CASES.findIndex((option) => option.id === id)
  const current = CASES[index]
  const known = Math.max(clock.t, 0.05)
  const departures = [0, 0.8, 1.6, 2.4, 3.2].map((wait) => known + wait).filter((c) => c < 6)
  return (
    <AnimationFrame title="Alarga una solución que ya tienes">
      <Choices label="Ecuación" options={CASES} value={id} onChange={setId} />
      <Plot x={[-0.2, 6.2]} y={[-0.6, 4]} xName="t" yName="x" label={EXTEND_NOTES[index].title}>
        {(scale) => (
          <>
            {id === "una" ? (
              <path d={pathOf(sample(logistic, [known, 6.2]), scale)} fill="none" strokeWidth={2.5} strokeDasharray="6 5" className="stroke-blue-500" />
            ) : (
              <>
                <path d={pathOf(sample(() => 0, [known, 6.2], 2), scale)} fill="none" strokeWidth={2.5} strokeDasharray="6 5" className="stroke-blue-500" />
                {departures.map((c) => (
                  <path key={c - known} d={pathOf(sample((t) => takeOff(t, c), [c, 6.2]), scale)} fill="none" strokeWidth={2.5} strokeDasharray="6 5" className="stroke-blue-500" />
                ))}
              </>
            )}
            <path d={pathOf(sample(current.known, [0, known]), scale)} fill="none" strokeWidth={4} className="stroke-orange-500" />
            <circle cx={scale.px(known)} cy={scale.py(current.known(known))} r={6} strokeWidth={2} className="fill-orange-500 stroke-background" />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} label={(t) => `La conocemos hasta t = ${t}`} play="Avanzar" />
      <StepNotes index={index} steps={EXTEND_NOTES} />
    </AnimationFrame>
  )
}
