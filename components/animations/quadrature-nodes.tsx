"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { applyWeights, degreeFrom, equispacedNodes, EXACT_TOLERANCE, gaussNodes, interpolate, interpolatoryWeights, MIN_GAP, monomialErrors, moveNode } from "@/lib/animations/quadrature"
import { AnimationFrame } from "./animation-frame"
import { Choices, ease, format, Handle, mix, pathOf, Plot, Readout, sample, useAnimation, type Range } from "./plot"

const FUNCTIONS = [
  { id: "exp", tex: "e^x", f: Math.exp, exact: Math.E - 1 / Math.E, y: [-0.35, 3.1] as Range },
  { id: "onda", tex: "\\tfrac32+\\operatorname{sen}(3x+1)", f: (x: number) => 1.5 + Math.sin(3 * x + 1), exact: 3 + (Math.cos(-2) - Math.cos(4)) / 3, y: [-0.35, 3.1] as Range },
]
const X: Range = [-1.12, 1.12]
const DEGREES = 6
const SUPERSCRIPTS = ["", "", "²", "³", "⁴", "⁵", "⁶"]

// Los nodos se arrastran y se ve, a la vez, el área que calcula la fórmula y en qué monomios falla.
export default function QuadratureNodes() {
  const [id, setId] = useState(FUNCTIONS[0].id)
  const [nodes, setNodes] = useState(() => equispacedNodes(2))
  const { run, stop } = useAnimation()
  const { f, exact, y } = FUNCTIONS.find((option) => option.id === id) ?? FUNCTIONS[0]

  const n = nodes.length
  const weights = interpolatoryWeights(nodes)
  const values = nodes.map(f)
  const approx = applyWeights(nodes, weights, f)
  const errors = monomialErrors(nodes, weights, DEGREES)
  const degree = degreeFrom(errors)
  const goTo = (target: number[]) => run(900, (t) => setNodes(t === 1 ? target : mix(nodes, target, ease(t))))

  return (
    <AnimationFrame title="Mueve los nodos">
      <div className="flex flex-wrap justify-between gap-x-6 gap-y-2">
        <Choices
          label="Número de nodos"
          options={[1, 2, 3].map((value) => ({ value, text: value === 1 ? "1 nodo" : `${value} nodos` }))}
          value={n}
          onChange={(value) => {
            stop()
            setNodes(equispacedNodes(value))
          }}
        />
        <Choices label="Función" options={FUNCTIONS.map((option) => ({ value: option.id, tex: option.tex }))} value={id} onChange={setId} />
      </div>

      <Plot x={X} y={y} label={`Área calculada con ${n} nodos: ${format(approx, 3)}. Área exacta: ${format(exact, 3)}`}>
        {(scale) => {
          const curve = sample(f, [-1, 1])
          const polynomial = sample((x) => interpolate(nodes, values, x), [-1, 1])
          return (
            <>
              <path d={`${pathOf([{ x: -1, y: 0 }, ...polynomial, { x: 1, y: 0 }], scale)}Z`} className="fill-orange-500/20" />
              <path d={pathOf(polynomial, scale)} fill="none" strokeWidth={2} strokeDasharray="6 4" className="stroke-orange-500" />
              <path d={pathOf(curve, scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
              {nodes.map((node, i) => (
                <g key={i}>
                  <line x1={scale.px(node)} x2={scale.px(node)} y1={scale.py(0)} y2={scale.py(values[i])} strokeDasharray="3 3" className="stroke-orange-500" />
                  <Handle
                    scale={scale}
                    x={node}
                    y={values[i]}
                    value={node}
                    range={[i ? nodes[i - 1] + MIN_GAP : -1, i < n - 1 ? nodes[i + 1] - MIN_GAP : 1]}
                    label={`Nodo ${i + 1}`}
                    onMove={(to) => {
                      stop()
                      setNodes(moveNode(nodes, i, to))
                    }}
                  />
                </g>
              ))}
            </>
          )
        }}
      </Plot>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" className="cursor-pointer" onClick={() => goTo(equispacedNodes(n))}>
            Repartirlos por igual
          </Button>
          <Button type="button" size="sm" className="cursor-pointer" onClick={() => goTo(gaussNodes(n))}>
            Llevarlos a Gauss
          </Button>
        </div>
        <Readout
          items={[
            { label: "Área exacta", value: format(exact, 4), tone: "exact" },
            { label: "Fórmula", value: format(approx, 4), tone: "moving" },
            { label: "Error", value: format(Math.abs(approx - exact), 4) },
          ]}
        />
      </div>

      <div>
        <p className="text-sm">
          ¿Qué potencias integra bien? <span className="font-semibold">Grado de precisión: {degree}</span> <span className="text-muted-foreground">(máximo con {n === 1 ? "1 nodo" : `${n} nodos`}: {2 * n - 1})</span>
        </p>
        <div role="list" className="mt-2 grid grid-cols-7 gap-1.5 text-center text-xs">
          {errors.map((error, k) => {
            const exactHere = error <= EXACT_TOLERANCE
            const color = !exactHere ? "bg-red-500" : k <= degree ? "bg-emerald-500" : "bg-muted-foreground/50"
            return (
              <div key={k} role="listitem" className="grid gap-1">
                <span className="flex h-12 items-end overflow-hidden rounded bg-muted" aria-hidden="true">
                  <span className={`block w-full rounded ${color}`} style={{ height: `${exactHere ? 8 : Math.min(12 + 88 * Math.sqrt(error / 1.8), 100)}%` }} />
                </span>
                <span>{k === 0 ? "1" : <><i>x</i>{SUPERSCRIPTS[k]}</>}</span>
                <span className={exactHere ? "text-muted-foreground" : "text-red-700 dark:text-red-400"}>{exactHere ? "bien" : "falla"}</span>
              </div>
            )
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Cuanto más alta la barra roja, mayor es el error en esa potencia. En gris, una potencia que acierta después de haber fallado otra anterior: ya no cuenta para el grado.</p>
      </div>
    </AnimationFrame>
  )
}
