"use client"

import { useState } from "react"
import { area, flow, flowPath, lagrangeConstant, rotation, type Vec } from "@/lib/animations/flows"
import { levelCurve } from "@/lib/tools/numeric/isoclines"
import { linearFlow } from "@/lib/tools/ode/planar"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Arrow, Choices, DragPoint, format, pathOf, Plot, Readout, Slider, TimeControl, useClock, type Range } from "./plot"

const pendulum = (x: number, y: number): Vec => [y, -Math.sin(x)]
const VIEW: { x: Range; y: Range } = { x: [-4.2, 4.2], y: [-2.7, 2.7] }
const QUANTITIES = [
  { id: "energia", text: "H = y²/2 − cos x", H: (x: number, y: number) => (y * y) / 2 - Math.cos(x), levels: [-0.9, -0.6, -0.2, 0.3, 0.99, 1.8, 2.8], title: "Se conserva", note: "La bola recorre siempre la misma curva de nivel. Con saber en cuál empieza ya conoces toda su órbita, sin resolver nada." },
  { id: "suma", text: "H = x + y", H: (x: number, y: number) => x + y, levels: [-4, -3, -2, -1, 0, 1, 2, 3, 4], title: "No se conserva", note: "La bola cruza las curvas de nivel, así que esta H no dice nada de la órbita. Que cambie en un solo instante basta para descartarla." },
]
// El péndulo sobre las curvas de nivel de una función: si es integral primera, no se sale de la suya.
export function EnergyLevels() {
  const [id, setId] = useState("energia")
  const [start, setStart] = useState<Vec>([1.9, 0.3])
  const clock = useClock(12, 8, 3)
  const index = QUANTITIES.findIndex((option) => option.id === id)
  const { H, levels } = QUANTITIES[index]
  const own = H(...start)
  const at = flow(pendulum, start, clock.t)
  const window = { t: VIEW.x, y: VIEW.y }
  return (
    <AnimationFrame title="¿Se queda la bola en su curva?">
      <Choices label="Cantidad" options={QUANTITIES} value={id} onChange={setId} />
      <Plot x={VIEW.x} y={VIEW.y} ratio={0.62} max={420} xName="x" yName="y" label={`H vale ${format(H(...at))} y al salir valía ${format(own)}`}>
        {(scale) => (
          <>
            {levels.map((level) => (
              <path key={level} d={pathOf(levelCurve(H, level, window, 60), scale)} fill="none" strokeWidth={1.3} className="stroke-blue-500/35" />
            ))}
            <path d={pathOf(levelCurve(H, own, window, 60), scale)} fill="none" strokeWidth={3} className="stroke-blue-500" />
            <path d={pathOf(flowPath((t) => flow(pendulum, start, t, 0.05), 0, clock.t, 100), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
            <circle cx={scale.px(at[0])} cy={scale.py(at[1])} r={8} strokeWidth={2} className="fill-orange-500 stroke-background" />
            <DragPoint scale={scale} at={start} within={{ x: [-3, 3], y: [-1.9, 1.9] }} label="Punto de salida" className="fill-foreground" onMove={setStart} />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} label={(t) => `t = ${t}`} />
      <Readout items={[{ label: "H al salir:", value: format(own), tone: "exact" }, { label: "H ahora:", value: format(H(...at)), tone: Math.abs(H(...at) - own) < 0.005 ? "ok" : "bad" }]} />
      <StepNotes index={index} steps={QUANTITIES} />
    </AnimationFrame>
  )
}

// Liouville: el área que forman dos soluciones solo depende de la traza.
export function GrowingParallelogram() {
  const [trace, setTrace] = useState(0.5)
  const clock = useClock(3, 4, 1.2)
  const move = linearFlow([[trace / 2 + 0.3, 1.1], [-0.9, trace / 2 - 0.3]])
  const [one, two] = [move(0.9, 0, clock.t), move(0, 0.9, clock.t)]
  const corners = [[0, 0], one, [one[0] + two[0], one[1] + two[1]], two].map(([x, y]) => ({ x, y }))
  const verdict = trace === 0 ? "no cambia" : trace > 0 ? "crece" : "se encoge"
  return (
    <AnimationFrame title="Dos soluciones encierran un área">
      <Plot x={[-3.2, 3.2]} y={[-2.4, 2.4]} ratio={0.75} max={420} label={`El área es ${format(area(corners) / 0.81)} veces la del principio`}>
        {(scale) => (
          <>
            <rect x={scale.px(0)} y={scale.py(0.9)} width={scale.px(0.9) - scale.px(0)} height={scale.py(0) - scale.py(0.9)} strokeDasharray="4 4" className="fill-blue-500/10 stroke-blue-500" />
            {[[0.9, 0], [0, 0.9]].map(([x, y]) => (
              <path key={x} d={pathOf(flowPath((t) => move(x, y, t), 0, clock.t), scale)} fill="none" strokeWidth={1.5} strokeDasharray="3 4" className="stroke-muted-foreground" />
            ))}
            <path d={`${pathOf(corners, scale)}Z`} className="fill-orange-500/25" />
            <Arrow scale={scale} from={[0, 0]} to={one} className="stroke-orange-600 dark:stroke-orange-400" width={3.5} />
            <Arrow scale={scale} from={[0, 0]} to={two} className="stroke-emerald-600 dark:stroke-emerald-400" width={3.5} />
          </>
        )}
      </Plot>
      <Slider label={`Traza de A: ${format(trace)}`} value={trace} range={[-1, 0.8]} step={0.1} onChange={(value) => setTrace(Math.abs(value) < 0.05 ? 0 : value)} />
      <TimeControl clock={clock} label={(t) => `t = ${t}`} />
      <Readout
        items={[
          { label: "Área, respecto a la del principio:", value: format(area(corners) / 0.81), tone: "moving" },
          { label: "exp(t · tr A) =", value: format(Math.exp(trace * clock.t)), tone: "exact" },
          { label: "El área", value: verdict },
        ]}
      />
    </AnimationFrame>
  )
}

const CIRCLE: Range = [-2.9, 2.9]
// Lagrange: la solución de la ecuación completa es la de la homogénea con una constante que se va corrigiendo.
export function LagrangeConstant() {
  const [start, setStart] = useState<Vec>([0, 0])
  const clock = useClock(6.28, 7, 2)
  const u = lagrangeConstant(start, clock.t)
  const x = rotation(u, clock.t)
  return (
    <AnimationFrame title="La constante deja de ser constante">
      <div className="grid gap-3 sm:grid-cols-2">
        <Plot x={CIRCLE} y={CIRCLE} ratio={1} min={200} max={340} label={`La constante u vale (${format(u[0])}; ${format(u[1])})`}>
          {(scale) => (
            <>
              <text x={8} y={20} fontSize={14} className="fill-muted-foreground">u(t), la «constante»</text>
              <path d={pathOf(flowPath((t) => lagrangeConstant(start, t), 0, clock.t), scale)} fill="none" strokeWidth={3} className="stroke-blue-500" />
              <circle cx={scale.px(u[0])} cy={scale.py(u[1])} r={7} strokeWidth={2} className="fill-blue-500 stroke-background" />
            </>
          )}
        </Plot>
        <Plot x={CIRCLE} y={CIRCLE} ratio={1} min={200} max={340} label={`La solución está en (${format(x[0])}; ${format(x[1])})`}>
          {(scale) => (
            <>
              <text x={8} y={20} fontSize={14} className="fill-muted-foreground">x(t) = Φ(t)·u(t)</text>
              <path d={pathOf(flowPath((t) => rotation(u, t), 0, 2 * Math.PI), scale)} fill="none" strokeWidth={1.8} strokeDasharray="5 5" className="stroke-blue-500" />
              <path d={pathOf(flowPath((t) => rotation(lagrangeConstant(start, t), t), 0, clock.t), scale)} fill="none" strokeWidth={3} className="stroke-orange-500" />
              <circle cx={scale.px(x[0])} cy={scale.py(x[1])} r={7} strokeWidth={2} className="fill-orange-500 stroke-background" />
              <DragPoint scale={scale} at={start} within={{ x: [-0.8, 1.5], y: [-1.2, 1.2] }} label="Condición inicial" className="fill-foreground" onMove={setStart} />
            </>
          )}
        </Plot>
      </div>
      <TimeControl clock={clock} label={(t) => `t = ${t}`} />
      <p className="text-sm text-muted-foreground">La circunferencia de rayas es lo que haría la solución si el empujón b se apagase en este instante: la homogénea con la constante que hay ahora. Como b no se apaga, en cada momento se salta a la siguiente.</p>
    </AnimationFrame>
  )
}
