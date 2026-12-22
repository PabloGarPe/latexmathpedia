"use client"

import { useState } from "react"
import { MathBlock } from "@/components/tools/math-block"
import { CONE_EXAMPLES, outsideCone } from "@/lib/animations/initial-value"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Handle, pathOf, Plot, Readout, sample, Slider } from "./plot"

// La condición de Lipschitz, dibujada: la gráfica de f(y) no puede salirse del cono de pendientes ±L.
export default function LipschitzCone() {
  const [id, setId] = useState(CONE_EXAMPLES[0].id)
  const [at, setAt] = useState(CONE_EXAMPLES[0].start)
  const [slope, setSlope] = useState(1)
  const index = Math.max(CONE_EXAMPLES.findIndex((option) => option.id === id), 0)
  const { f, y: domain, range, maxSlope } = CONE_EXAMPLES[index]

  const points = sample(f, domain, 480)
  const outside = points.map((point) => outsideCone(f, at, slope, point.x))
  const escapes = outside.some(Boolean)
  const reach = domain[1] - domain[0]
  const tip = f(at)

  return (
    <AnimationFrame title="El cono de Lipschitz">
      <Choices
        label="Función"
        options={CONE_EXAMPLES.map((option) => ({ value: option.id, tex: `f(y)=${option.tex}` }))}
        value={id}
        onChange={(value) => {
          setId(value)
          setAt(CONE_EXAMPLES.find((option) => option.id === value)?.start ?? 0)
          setSlope(1)
        }}
      />
      <Plot x={domain} y={range} xName="y" yName="f(y)" label={escapes ? "La gráfica se sale del cono" : "La gráfica queda dentro del cono"}>
        {(scale) => (
          <>
            {[-1, 1].map((side) => (
              <path
                key={side}
                d={`${pathOf([{ x: at, y: tip }, { x: at + side * reach, y: tip + slope * reach }, { x: at + side * reach, y: tip - slope * reach }], scale)}Z`}
                className="fill-emerald-500/15 stroke-emerald-500"
              />
            ))}
            <path d={pathOf(points, scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            <path d={pathOf(points.map((point, i) => (outside[i] ? point : { x: NaN, y: NaN })), scale)} fill="none" strokeWidth={4.5} className="stroke-red-500" />
            <Handle scale={scale} x={at} y={tip} value={at} range={domain} step={reach / 60} label="Vértice del cono" onMove={(value) => setAt(Math.abs(value) < reach / 80 ? 0 : value)} />
          </>
        )}
      </Plot>
      <Slider label={`Pendiente del cono: L = ${format(slope, 1)}`} value={slope} range={[0.5, maxSlope]} step={0.1} onChange={setSlope} />
      <Readout items={[{ label: "La gráfica", value: escapes ? "se sale del cono" : "cabe en el cono", tone: escapes ? "bad" : "ok" }]} />
      <StepNotes index={index} steps={CONE_EXAMPLES.map((option) => ({ title: option.verdict, note: option.note }))} />
      <MathBlock tex="|f(t,y_1)-f(t,y_2)|\le L\,|y_1-y_2|" className="text-sm" />
    </AnimationFrame>
  )
}
