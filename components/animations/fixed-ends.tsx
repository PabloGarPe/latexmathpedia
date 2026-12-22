"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { familyOf, monicFrom, prescribedRule } from "@/lib/animations/quadrature"
import { AnimationFrame } from "./animation-frame"
import { ease, mix, pathOf, Plot, Readout, sample, Slider, useAnimation, type Range } from "./plot"

const X: Range = [-1.12, 1.12]
const NAMES = { legendre: "Gauss", "radau-izquierda": "Radau a la izquierda", "radau-derecha": "Radau a la derecha", lobatto: "Lobatto" }

const nodesOf = (n: number, left: boolean, right: boolean) => prescribedRule(n, left, right).rule.map((node) => node.x)

// Al fijar un extremo, los nodos libres se recolocan en las raíces de otro polinomio y se pierde un grado.
export default function FixedEnds() {
  const [n, setN] = useState(3)
  const [left, setLeft] = useState(false)
  const [right, setRight] = useState(false)
  const [nodes, setNodes] = useState(() => nodesOf(3, false, false))
  const { run, stop } = useAnimation()

  const { rule, free, degree } = prescribedRule(n, left, right)
  const isFixed = (i: number) => (left && i === 0) || (right && i === n - 1)
  const roots = nodes.filter((_, i) => !isFixed(i))
  const curve = sample((x) => monicFrom(roots, x), [-1, 1])
  const size = Math.max(...curve.map((point) => Math.abs(point.y)))

  const toggle = (nextLeft: boolean, nextRight: boolean) => {
    setLeft(nextLeft)
    setRight(nextRight)
    const target = nodesOf(n, nextLeft, nextRight)
    run(900, (t) => setNodes(mix(nodes, target, ease(t))))
  }

  return (
    <AnimationFrame title="Fijar los extremos cuesta precisión">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant={left ? "default" : "outline"} aria-pressed={left} className="cursor-pointer" onClick={() => toggle(!left, right)}>
          Fijar el izquierdo
        </Button>
        <Button type="button" size="sm" variant={right ? "default" : "outline"} aria-pressed={right} className="cursor-pointer" onClick={() => toggle(left, !right)}>
          Fijar el derecho
        </Button>
      </div>
      <Plot x={X} y={[-1.25, 1.25]} ratio={0.42} min={190} max={300} label={`${NAMES[familyOf(left, right)]} con ${n} nodos: grado de precisión ${degree}`}>
        {(scale) => (
          <>
            <path d={pathOf(curve.map(({ x, y }) => ({ x, y: y / size })), scale)} fill="none" strokeWidth={2} className="stroke-blue-500" />
            {nodes.map((node, i) => {
              const radius = 5 + 8 * Math.sqrt(rule[i].weight / 1.4)
              return isFixed(i) ? (
                <rect key={i} x={scale.px(node) - radius} y={scale.py(0) - radius} width={2 * radius} height={2 * radius} rx={2} strokeWidth={2} className="fill-foreground stroke-background" />
              ) : (
                <circle key={i} cx={scale.px(node)} cy={scale.py(0)} r={radius} strokeWidth={2} className="fill-orange-500 stroke-background" />
              )
            })}
            {[-1, 1].map((end) => (
              <text key={end} x={scale.px(end)} y={scale.py(0) + 34} textAnchor="middle" fontSize={13} className="fill-muted-foreground">
                {end === 1 ? "β = 1" : "α = −1"}
              </text>
            ))}
          </>
        )}
      </Plot>
      <Slider
        label={`Nodos: n = ${n}`}
        value={n}
        range={[2, 6]}
        step={1}
        onChange={(value) => {
          stop()
          setN(value)
          setNodes(nodesOf(value, left, right))
        }}
      />
      <Readout
        items={[
          { label: "Fórmula", value: NAMES[familyOf(left, right)] },
          { label: "Nodos libres", value: `m = ${free.length}`, tone: "moving" },
          { label: "Grado de precisión", value: `n + m − 1 = ${degree}`, tone: "ok" },
        ]}
      />
      <p className="text-xs text-muted-foreground">La curva azul es el polinomio ortogonal, a escala: los nodos libres (naranja) son sus raíces. Los cuadrados son los nodos fijados. Cuanto mayor es el punto, mayor es su peso, y ninguno es negativo.</p>
    </AnimationFrame>
  )
}
