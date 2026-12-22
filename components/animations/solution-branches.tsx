"use client"

import { useState } from "react"
import { Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { blowUp, branch, sineFlow } from "@/lib/animations/initial-value"
import { directionField } from "@/lib/tools/numeric/isoclines"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, pathOf, Plot, sample, Slider, useAnimation, type Range } from "./plot"

const T: Range = [0, 4]
type Case = {
  id: string
  text: string
  y: Range
  field: (t: number, y: number) => number
  solution: (t: number, parameter: number) => number
  family: number[]
  parameter: Range
  start: number
  label: (parameter: number) => string
  title: string
  note: string
}

const CASES: Case[] = [
  {
    id: "una",
    text: "Una sola",
    y: [-2, 4],
    field: (_, y) => Math.sin(y),
    solution: sineFlow,
    family: [-1.5, -1, -0.5, -0.1, 0.1, 0.5, 1, 1.5, 2, 2.6],
    parameter: [-1.8, 2.9],
    start: 0.4,
    label: (eta) => `Dato inicial: y(0) = ${format(eta)}`,
    title: "y′ = sen y es lipschitziana",
    note: "De cada dato inicial sale una curva y solo una. Se acercan entre ellas, pero nunca se tocan.",
  },
  {
    id: "infinitas",
    text: "Infinitas",
    y: [-0.5, 3.5],
    field: (_, y) => Math.sqrt(Math.abs(y)),
    solution: branch,
    family: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5],
    parameter: [0, 4],
    start: 1.2,
    label: (c) => `Instante en que despega: c = ${format(c)}`,
    title: "y′ = √|y| con y(0) = 0 no es lipschitziana en 0",
    note: "Quedarse en 0 es solución, y despegar en cualquier instante c también. Todas salen del mismo punto: un método numérico no sabría cuál aproximar.",
  },
  {
    id: "explota",
    text: "Explota antes",
    y: [-0.5, 8],
    field: (_, y) => y * y,
    solution: blowUp,
    family: [0.1, 0.2, 0.3, 0.5, 0.8, 1.2],
    parameter: [0.1, 2],
    start: 0.4,
    label: (eta) => `Dato inicial: y(0) = ${format(eta)}`,
    title: "y′ = y² solo es localmente lipschitziana",
    note: "La solución es única, pero se va a infinito en t = 1/η: no llega al final del intervalo. Cuanto mayor es el dato inicial, antes explota.",
  },
]

export default function SolutionBranches() {
  const [id, setId] = useState(CASES[0].id)
  const [parameter, setParameter] = useState(CASES[0].start)
  const [time, setTime] = useState(T[1])
  const { run, stop, running } = useAnimation()
  const index = Math.max(CASES.findIndex((option) => option.id === id), 0)
  const current = CASES[index]
  const limit = current.id === "explota" ? 1 / parameter : Infinity

  const curve = (value: number) => sample((t) => current.solution(t, value), [0, Math.max(time, 0.001)], 200).map((point) => (point.y > current.y[1] * 3 ? { x: NaN, y: NaN } : point))
  const end = current.solution(time, parameter)

  return (
    <AnimationFrame title="¿Cuántas soluciones salen de un punto?">
      <Choices
        label="Caso"
        options={CASES.map((option) => ({ value: option.id, text: option.text }))}
        value={id}
        onChange={(value) => {
          stop()
          setId(value)
          setParameter(CASES.find((option) => option.id === value)?.start ?? 0)
          setTime(T[1])
        }}
      />
      <Plot x={[-0.1, 4.1]} y={current.y} xName="t" yName="y" label={current.title}>
        {(scale) => (
          <>
            <path d={pathOf(directionField(current.field, { t: T, y: current.y }, 17), scale)} fill="none" strokeWidth={1.2} className="stroke-muted-foreground/40" />
            {current.family.map((value) => (
              <path key={value} d={pathOf(curve(value), scale)} fill="none" strokeWidth={2} className="stroke-blue-500/40" />
            ))}
            {limit < T[1] && <line x1={scale.px(limit)} x2={scale.px(limit)} y1={0} y2={scale.height} strokeWidth={2} strokeDasharray="6 5" className="stroke-red-500" />}
            <path d={pathOf(curve(parameter), scale)} fill="none" strokeWidth={3.5} className="stroke-orange-500" />
            {end <= current.y[1] && <circle cx={scale.px(time)} cy={scale.py(end)} r={6} strokeWidth={2} className="fill-orange-500 stroke-background" />}
          </>
        )}
      </Plot>
      <Slider label={current.label(parameter)} value={parameter} range={current.parameter} step={0.05} onChange={setParameter} />
      <Button type="button" size="sm" disabled={running} className="cursor-pointer" onClick={() => run(3200, (t) => setTime(T[1] * t))}>
        <Play aria-hidden="true" />
        Ver cómo avanzan
      </Button>
      <StepNotes index={index} steps={CASES.map(({ title, note }) => ({ title, note }))} />
    </AnimationFrame>
  )
}
