"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { noisyResults, unitRule } from "@/lib/animations/quadrature"
import { stabilityConstant } from "@/lib/tools/numeric/gauss"
import { AnimationFrame } from "./animation-frame"
import { format, Plot, Readout, Slider, type Range } from "./plot"

const DELTA = 0.01
const COUNT = 60
const LIMIT = 0.05
const X: Range = [-0.04, 1.04]
const FAMILIES = [
  { id: "newton-cotes", name: "Newton-Cotes" },
  { id: "gauss", name: "Gauss" },
] as const

// Los pesos de cada fórmula y 60 resultados con los datos movidos hasta ±0,01.
export default function NoisyWeights() {
  const [n, setN] = useState(7)
  const [seed, setSeed] = useState(3)
  const rules = FAMILIES.map((family) => ({ ...family, rule: unitRule(family.id, n) }))
  const largest = Math.max(0.25, ...rules.flatMap(({ rule }) => rule.map((node) => Math.abs(node.weight)))) * 1.1

  return (
    <AnimationFrame title="Datos con ruido: Newton-Cotes contra Gauss">
      <Slider label={`Nodos: n = ${n}`} value={n} range={[2, 15]} step={1} onChange={setN} />
      <div className="grid gap-4 sm:grid-cols-2">
        {rules.map(({ id, name, rule }) => {
          const results = noisyResults(rule, DELTA, COUNT, seed)
          const constant = stabilityConstant(rule)
          const negative = rule.filter((node) => node.weight < 0).length
          return (
            <div key={id} className="min-w-0 space-y-2">
              <p className="text-sm font-medium">{name}</p>
              <Plot x={X} y={[-largest, largest]} ratio={0.4} min={130} max={150} label={`Pesos de ${name} con ${n} nodos: ${negative} negativos`}>
                {({ px, py }) =>
                  rule.map((node) => (
                    <g key={node.x} className={node.weight < 0 ? "stroke-red-500 fill-red-500" : "stroke-emerald-500 fill-emerald-500"}>
                      <line x1={px(node.x)} x2={px(node.x)} y1={py(0)} y2={py(node.weight)} strokeWidth={5} />
                      <circle cx={px(node.x)} cy={py(node.weight)} r={3.5} />
                    </g>
                  ))
                }
              </Plot>
              <Plot x={[-LIMIT * 1.08, LIMIT * 1.08]} y={[-1, 1]} ratio={0.2} min={64} max={64} label={`Error de ${COUNT} resultados con datos ruidosos`}>
                {({ px, py }) => (
                  <>
                    <rect x={px(-DELTA)} width={px(DELTA) - px(-DELTA)} y={0} height={py(-1)} className="fill-blue-500/10" />
                    {results.map((result, i) => {
                      const out = Math.abs(result) > LIMIT
                      return (
                        <circle
                          key={i}
                          cx={px(Math.min(Math.max(result, -LIMIT), LIMIT))}
                          cy={py((((i * 37) % COUNT) / COUNT) * 1.5 - 0.75)}
                          r={3}
                          className={`transition-[cx] duration-300 motion-reduce:transition-none ${out ? "fill-red-500" : "fill-orange-500/80"}`}
                        />
                      )
                    })}
                  </>
                )}
              </Plot>
              <Readout
                items={[
                  { label: "Kₙ =", value: format(constant), tone: constant > 1.001 ? "bad" : "ok" },
                  { label: "Pesos negativos:", value: negative, tone: negative ? "bad" : "ok" },
                ]}
              />
            </div>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="button" size="sm" className="cursor-pointer" onClick={() => setSeed((current) => current + 1)}>
          Repetir con otro ruido
        </Button>
        <p className="min-w-0 flex-1 basis-60 text-xs text-muted-foreground">Arriba, los pesos. Abajo, cada punto es el error de un resultado; la franja azul mide lo mismo que el ruido de los datos (±0,01) y los puntos rojos se salen del dibujo.</p>
      </div>
    </AnimationFrame>
  )
}
