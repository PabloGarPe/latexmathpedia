"use client"

import { useMemo, useState } from "react"
import { nodal, nodalPeak, runge, rungeFit } from "@/lib/animations/numeric"
import { interpolationNodes, type NodeKind } from "@/lib/tools/numeric/interpolation-extra"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Handle, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock } from "./plot"

const KINDS: { id: NodeKind; text: string }[] = [
  { id: "equiespaciados", text: "Nodos equiespaciados" },
  { id: "chebyshev", text: "Nodos de Chebyshev" },
]

// 1/(1 + x²) en [−5, 5]: con más nodos iguales, más se dispara en los bordes.
export function RungeNodes() {
  const [kind, setKind] = useState<NodeKind>("equiespaciados")
  const [count, setCount] = useState(5)
  const { nodes, p, error } = useMemo(() => rungeFit(kind, count), [kind, count])
  return (
    <AnimationFrame title="Más nodos, ¿mejor?">
      <Choices label="Reparto de los nodos" options={KINDS} value={kind} onChange={setKind} />
      <Plot x={[-5.2, 5.2]} y={[-0.9, 1.9]} ratio={0.5} min={220} max={340} label={`Polinomio que pasa por ${count} puntos; error máximo ${format(error)}`}>
        {(scale) => (
          <>
            <path d={pathOf(sample(runge, [-5, 5]), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            <path d={pathOf(sample(p, [-5, 5], 400), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
            {nodes.map((x) => <circle key={x} cx={scale.px(x)} cy={scale.py(runge(x))} r={4.5} strokeWidth={1.5} className="fill-orange-500 stroke-background" />)}
          </>
        )}
      </Plot>
      <Slider label={`Nodos: ${count}`} value={count} range={[3, 21]} step={1} onChange={setCount} />
      <Readout items={[{ label: "Lo peor que se equivoca", value: format(error), tone: error > 0.5 ? "bad" : "ok" }]} />
      <StepNotes
        index={kind === "chebyshev" ? 2 : count < 9 ? 0 : 1}
        steps={[
          { title: "El polinomio pasa por todos los puntos", note: "En azul, la función; en naranja, el polinomio. Sube los nodos y fíjate en los bordes." },
          { title: "El centro mejora y los bordes se disparan", note: "Pasa por cada punto, pero entre los últimos da unos bandazos cada vez mayores." },
          { title: "Los mismos nodos, más apretados en los bordes", note: "Ahora añadir nodos sí ayuda, y el error baja en todas partes a la vez." },
        ]}
      />
    </AnimationFrame>
  )
}

// Puntos repartidos por igual en media circunferencia que caen al eje.
export function SemicircleNodes() {
  const [count, setCount] = useState(9)
  const clock = useClock(1, 1.8, 1)
  const nodes = interpolationNodes("chebyshev", -1, 1, count)
  return (
    <AnimationFrame title="De dónde salen los nodos de Chebyshev">
      <Plot x={[-1.12, 1.12]} y={[-0.12, 1.1]} ratio={0.545} min={160} max={430} label={`${count} puntos repartidos por media circunferencia y su sombra en el eje`}>
        {(scale) => (
          <>
            <path d={pathOf(sample((angle) => angle, [0, Math.PI], 90).map(({ x: angle }) => ({ x: Math.cos(angle), y: Math.sin(angle) })), scale)} fill="none" strokeWidth={2} className="stroke-blue-500" />
            {nodes.map((x, i) => {
              const height = Math.sqrt(1 - x * x)
              const y = height * (1 - clock.t)
              return (
                <g key={i}>
                  <path d={pathOf([{ x, y: height }, { x, y }], scale)} fill="none" strokeWidth={1.5} strokeDasharray="4 3" className="stroke-muted-foreground" />
                  <circle cx={scale.px(x)} cy={scale.py(height)} r={4.5} className="fill-blue-500" />
                  <circle cx={scale.px(x)} cy={scale.py(y)} r={5.5} strokeWidth={1.5} className="fill-orange-500 stroke-background" />
                </g>
              )
            })}
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Dejar caer" label={() => "Caída"} />
      <Slider label={`Puntos: ${count}`} value={count} range={[3, 15]} step={1} onChange={setCount} />
      <p className="text-sm text-muted-foreground">En la circunferencia están todos a la misma distancia. Al caer, los de los lados quedan casi encima unos de otros, porque ahí la curva es casi vertical.</p>
    </AnimationFrame>
  )
}

const FIVE = 5
const BEST = 2 ** (1 - FIVE)
// El producto de las distancias a los nodos, que es lo que tú controlas del error.
export function NodalPolynomial() {
  const [nodes, setNodes] = useState(() => interpolationNodes("equiespaciados", -1, 1, FIVE))
  const peak = nodalPeak(nodes)
  const kind = KINDS.find(({ id }) => interpolationNodes(id, -1, 1, FIVE).every((x, i) => Math.abs(x - nodes[i]) < 1e-9))?.id ?? ""
  return (
    <AnimationFrame title="Coloca tú los cinco nodos">
      <Choices<string> label="Colocaciones conocidas" options={KINDS} value={kind} onChange={(id) => setNodes(interpolationNodes(id as NodeKind, -1, 1, FIVE))} />
      <Plot x={[-1.08, 1.08]} y={[-0.17, 0.17]} ratio={0.45} min={220} max={320} label={`Polinomio nodal de cinco nodos; altura máxima ${format(peak, 4)}`}>
        {(scale) => (
          <>
            <rect x={0} width={scale.width} y={scale.py(BEST)} height={scale.py(-BEST) - scale.py(BEST)} className="fill-emerald-500/15" />
            <path d={pathOf(sample(nodal(nodes), [-1, 1], 240), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
            {nodes.map((x, i) => (
              <Handle key={i} scale={scale} x={x} y={0} value={x} range={[-1, 1]} label={`Nodo ${i + 1}`} onMove={(value) => setNodes(nodes.map((node, j) => (i === j ? value : node)))} />
            ))}
          </>
        )}
      </Plot>
      <Readout
        items={[
          { label: "Pico más alto", value: format(peak, 4), tone: peak < BEST * 1.02 ? "ok" : "moving" },
          { label: "Lo mínimo posible", value: format(BEST, 4), tone: "ok" },
        ]}
      />
      <StepNotes
        index={peak < BEST * 1.02 ? 1 : 0}
        steps={[
          { title: "Intenta que quepa en la banda verde", note: "Arrastra los nodos. Si bajas un pico, sube otro: los de los bordes son los más difíciles." },
          { title: "Todos los picos a la misma altura", note: "No se puede bajar uno sin subir otro. Esa es la colocación de Chebyshev." },
        ]}
      />
    </AnimationFrame>
  )
}
