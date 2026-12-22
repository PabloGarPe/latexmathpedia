"use client"

import { useState } from "react"
import { Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { methodSteps, STEP_END, stepField, stepSolution, type Rule } from "@/lib/animations/initial-value"
import { AnimationFrame } from "./animation-frame"
import { Choices, format, pathOf, Plot, Readout, sample, Slider, useAnimation, type Range } from "./plot"

const T: Range = [-0.12, STEP_END + 0.12]
const RULES: { value: Rule; text: string; method: string }[] = [
  { value: "izquierda", text: "Rectángulo izquierdo", method: "Euler explícito" },
  { value: "derecha", text: "Rectángulo derecho", method: "Euler implícito" },
  { value: "trapecio", text: "Trapecio", method: "regla del trapecio" },
]

// Arriba el integrando y su área aproximada; abajo la solución. Cada área es lo que sube el punto de abajo.
export default function IntegralSteps() {
  const [rule, setRule] = useState<Rule>("izquierda")
  const [count, setCount] = useState(5)
  const [progress, setProgress] = useState(1 / 5)
  const { run, stop, running } = useAnimation()

  const steps = methodSteps(rule, count)
  const position = progress * count
  const index = Math.min(Math.max(Math.ceil(position - 1e-9) - 1, 0), count - 1)
  const partial = position - index
  const drawn = steps.slice(0, index + 1).map((step, i) => ({ ...step, part: i < index ? 1 : partial }))
  const current = steps[index]
  const end = steps[count - 1].to
  const exactEnd = stepSolution(STEP_END)

  const reset = () => {
    stop()
    setProgress(1 / count)
  }

  return (
    <AnimationFrame title="Cada área es lo que sube la solución">
      <Choices label="Fórmula de cuadratura" options={RULES} value={rule} onChange={(value) => { stop(); setRule(value) }} />
      <div className="grid gap-2">
        <Plot x={T} y={[-0.25, 2.35]} ratio={0.32} min={150} max={210} xName="t" label="Integrando f(s, y(s)) y el área con la que se aproxima su integral en cada paso">
          {(scale) => (
            <>
              {drawn.map(({ t, h, left, right, part }, i) => {
                const middle = left + (right - left) * part
                return <path key={i} d={`${pathOf([{ x: t, y: 0 }, { x: t, y: left }, { x: t + h * part, y: middle }, { x: t + h * part, y: 0 }], scale)}Z`} strokeWidth={1.5} className={`stroke-orange-500 ${i === index ? "fill-orange-500/35" : "fill-orange-500/15"}`} />
              })}
              <path d={pathOf(sample((t) => stepField(stepSolution(t)), [0, STEP_END]), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
              <text x={scale.px(STEP_END)} y={16} textAnchor="end" fontSize={13} className="fill-muted-foreground">
                f(s, y(s))
              </text>
            </>
          )}
        </Plot>
        <Plot x={T} y={[-0.25, 2.6]} ratio={0.42} min={190} max={270} xName="t" label="Solución exacta y puntos del método">
          {(scale) => (
            <>
              <path d={pathOf(sample(stepSolution, [0, STEP_END]), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
              <path d={pathOf([{ x: 0, y: 0 }, ...drawn.map(({ t, h, from, to, part }) => ({ x: t + h * part, y: from + (to - from) * part }))], scale)} fill="none" strokeWidth={2} className="stroke-orange-500" />
              {drawn.map(({ t, h, from, to, part }, i) => {
                const [x, y] = [t + h * part, from + (to - from) * part]
                return (
                  <g key={i}>
                    <line x1={scale.px(x)} x2={scale.px(x)} y1={scale.py(from)} y2={scale.py(y)} strokeWidth={i === index ? 6 : 3} className={i === index ? "stroke-orange-500/60" : "stroke-orange-500/25"} />
                    <circle cx={scale.px(x)} cy={scale.py(y)} r={5.5} strokeWidth={2} className="fill-orange-500 stroke-background" />
                  </g>
                )
              })}
              <text x={scale.px(0) + 6} y={16} fontSize={13} className="fill-muted-foreground">
                y(t)
              </text>
            </>
          )}
        </Plot>
      </div>
      <Slider label={`Pasos: ${count}, de tamaño h = ${format(STEP_END / count)}`} value={count} range={[4, 12]} step={1} onChange={(value) => { stop(); setCount(value); setProgress(1 / value) }} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" disabled={running} className="cursor-pointer" onClick={() => run(Math.min(1100 * count, 6000), setProgress)}>
            <Play aria-hidden="true" />
            Avanzar todos los pasos
          </Button>
          <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={reset}>
            Volver al primero
          </Button>
        </div>
        <Readout
          items={[
            { label: "Método", value: RULES.find((option) => option.value === rule)?.method ?? "" },
            { label: "Área del paso", value: format((current.to - current.from) * partial, 3), tone: "moving" },
            { label: `Error al llegar a t = ${STEP_END}`, value: format(Math.abs(end - exactEnd), 3) },
          ]}
        />
      </div>
    </AnimationFrame>
  )
}
