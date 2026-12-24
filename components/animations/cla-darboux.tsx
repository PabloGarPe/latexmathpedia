"use client"

import { useMemo, useState } from "react"
import { firstTouch, HILL, wildBranch, wildCrossings, wildNear } from "@/lib/animations/classics"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock } from "./plot"

const [LOW, HIGH] = [HILL.slope(HILL.from), HILL.slope(HILL.to)]
const CURVE = sample(HILL.f, [HILL.from, HILL.to])
const LIFT = 1.1
// Una recta con la pendiente elegida sube hasta rozar la curva: donde toca, la curva tiene esa pendiente.
export function RisingLine() {
  const [slope, setSlope] = useState(0.8)
  const clock = useClock(1, 2.5)
  const { x, intercept } = firstTouch(slope)
  const touching = clock.t > 0.999
  const height = intercept - LIFT * (1 - clock.t)
  return (
    <AnimationFrame title="Sube una recta hasta que roce la curva">
      <Plot x={[-0.4, 4.4]} y={[-1.4, 2.6]} label="Una curva y una recta que sube desde abajo" xName="x">
        {(scale) => (
          <>
            {[HILL.from, HILL.to].map((end) => (
              <line key={end} x1={scale.px(end - 0.35)} x2={scale.px(end + 0.35)} y1={scale.py(HILL.f(end) - 0.35 * HILL.slope(end))} y2={scale.py(HILL.f(end) + 0.35 * HILL.slope(end))} strokeWidth={2} strokeDasharray="5 4" className="stroke-foreground/60" />
            ))}
            <path d={pathOf(CURVE, scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
            <line x1={scale.px(-0.4)} x2={scale.px(4.4)} y1={scale.py(height - 0.4 * slope)} y2={scale.py(height + 4.4 * slope)} strokeWidth={2.5} className="stroke-orange-500" />
            {touching && <circle cx={scale.px(x)} cy={scale.py(HILL.f(x))} r={6} strokeWidth={2} className="fill-emerald-500 stroke-background" />}
          </>
        )}
      </Plot>
      <Slider label={<>Pendiente que buscas: <strong>{format(slope)}</strong></>} value={slope} range={[-0.5, 2.1]} step={0.05} onChange={setSlope} />
      <TimeControl clock={clock} play="Subir la recta" label={() => "Altura de la recta"} />
      <Readout items={[{ label: "Pendiente al empezar", value: format(LOW) }, { label: "al acabar", value: format(HIGH) }, { label: "Toca en x =", value: touching ? format(x) : "—", tone: "ok" }]} />
      <StepNotes
        index={touching ? 1 : 0}
        steps={[
          { title: "Elige cualquier pendiente entre la del principio y la del final", note: "Son las dos rayas de trazos. Después, sube la recta sin inclinarla." },
          { title: "✓ Donde roza, la curva tiene esa pendiente", note: "Si la cruzara, la recta habría tocado antes en otro sitio. Prueba con las que quieras: siempre hay un punto." },
        ]}
      />
    </AnimationFrame>
  )
}

const ZOOMS = [0.25, 0.025, 0.0025]
// La derivada de x²·sen(1/x) cerca del 0: no se calma nunca, y por eso no se salta ninguna altura.
export function RestlessSlope() {
  const [zoom, setZoom] = useState(0)
  const [height, setHeight] = useState(0.4)
  const window = ZOOMS[zoom]
  const near = wildNear(window)
  const branch = useMemo(() => wildBranch(window, near), [window, near])
  const right = wildCrossings(branch, height)
  // La derivada es par, así que a la izquierda pasa lo mismo.
  const marks = [...right, ...right.map((value) => -value)]
  return (
    <AnimationFrame title="Una derivada que no se calma">
      <Choices label="Aumento" options={[{ id: 0, text: "Sin lupa" }, { id: 1, text: "× 10" }, { id: 2, text: "× 100" }]} value={zoom} onChange={setZoom} />
      <Plot x={[-window, window]} y={[-1.7, 1.7]} label="Derivada de x² sen(1/x) alrededor del cero" xName="x" yName="f ′">
        {(scale) => (
          <>
            <rect x={scale.px(-near)} width={scale.px(near) - scale.px(-near)} y={scale.py(1)} height={scale.py(-1) - scale.py(1)} className="fill-blue-600/50 dark:fill-blue-400/50" />
            <path d={pathOf(branch, scale)} fill="none" strokeWidth={1.6} className="stroke-blue-600 dark:stroke-blue-400" />
            <path d={pathOf(branch.map((point) => ({ x: -point.x, y: point.y })), scale)} fill="none" strokeWidth={1.6} className="stroke-blue-600 dark:stroke-blue-400" />
            <line x1={0} x2={scale.width} y1={scale.py(height)} y2={scale.py(height)} strokeWidth={2} className="stroke-orange-500" />
            {marks.map((x) => <circle key={x} cx={scale.px(x)} cy={scale.py(height)} r={3.5} className="fill-orange-500" />)}
            <circle cx={scale.px(0)} cy={scale.py(0)} r={5} strokeWidth={2} className="fill-foreground stroke-background" />
          </>
        )}
      </Plot>
      <Slider label={<>Altura que buscas: <strong>{format(height)}</strong></>} value={height} range={[-0.95, 0.95]} step={0.05} onChange={setHeight} />
      <Readout items={[{ label: "Ancho de la ventana", value: format(2 * window, 3 + zoom) }, { label: "Veces que pasa por ahí, solo en lo que se distingue", value: marks.length, tone: "moving" }]} />
      <StepNotes
        index={zoom}
        steps={[
          { title: "En el 0 vale 0, pero alrededor oscila", note: "Es la derivada de x²·sen(1/x). La franja del centro son vaivenes tan juntos que no se distinguen." },
          { title: "Diez veces más cerca, lo mismo", note: "No hay límite, así que no es continua en el 0. Tampoco se salta ninguna altura." },
          { title: "Y cien veces más cerca", note: "Una derivada solo puede ser discontinua así: volviéndose loca, no pegando un salto." },
        ]}
      />
    </AnimationFrame>
  )
}
