"use client"

import { useMemo, useState } from "react"
import { outerSquares, rationals, type Shape } from "@/lib/animations/measure"
import { dyadicSquares, PLANE_SHAPES, squaresArea } from "@/lib/tools/analysis/lebesgue"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Plot, Readout, Slider } from "./plot"

const POINTS = rationals(60)
const SHARES = [{ id: "mitad", text: "Cada caja, la mitad que la anterior" }, { id: "igual", text: "Todas iguales" }]
const EPSILONS = [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01]

// Tapar los racionales uno a uno. Debajo, las mismas cajas puestas en fila: su longitud total.
export function CoverRationals() {
  const [share, setShare] = useState("mitad")
  const [count, setCount] = useState(12)
  const [level, setLevel] = useState(1)
  const epsilon = EPSILONS[level]
  const half = share === "mitad"
  const boxes = POINTS.slice(0, count).map(({ p, q }, i) => ({ at: p / q, size: half ? epsilon / 2 ** (i + 1) : epsilon / 8 }))
  const total = boxes.reduce((sum, { size }) => sum + size, 0)
  let from = 0
  const row = boxes.map(({ size }) => ({ from, size, next: (from += size) }))
  return (
    <AnimationFrame title="Tapa los racionales de [0, 1]">
      <Choices label="Tamaño de las cajas" options={SHARES} value={share} onChange={setShare} />
      <Plot x={[-0.32, 1.32]} y={[0, 11]} ratio={0.32} min={205} max={225} label={`${count} racionales tapados con una longitud total de ${format(total, 3)}`}>
        {(scale) => {
          const unit = scale.px(1) - scale.px(0)
          return (
            <>
              <text x={scale.px(0)} y={scale.py(10.1)} fontSize={12} className="fill-muted-foreground">Las cajas en su sitio</text>
              <line x1={scale.px(0)} x2={scale.px(1)} y1={scale.py(7.6)} y2={scale.py(7.6)} strokeWidth={2} className="stroke-foreground/40" />
              {boxes.map(({ at, size }, i) => <rect key={i} x={scale.px(at) - Math.max(size * unit, 1) / 2} y={scale.py(8.7)} width={Math.max(size * unit, 1)} height={scale.py(6.5) - scale.py(8.7)} className="fill-orange-500/35 stroke-orange-500" />)}
              {boxes.map(({ at }, i) => <circle key={i} cx={scale.px(at)} cy={scale.py(7.6)} r={2.5} className="fill-blue-600" />)}
              <text x={scale.px(0)} y={scale.py(5.6)} textAnchor="middle" fontSize={12} className="fill-muted-foreground">0</text>
              <text x={scale.px(1)} y={scale.py(5.6)} textAnchor="middle" fontSize={12} className="fill-muted-foreground">1</text>
              <text x={scale.px(0)} y={scale.py(4)} fontSize={12} className="fill-muted-foreground">Las cajas en fila</text>
              {row.map((box, i) => box.from < 1.4 && <rect key={i} x={scale.px(box.from)} y={scale.py(3.4)} width={box.size * unit} height={scale.py(1.6) - scale.py(3.4)} className={i % 2 ? "fill-orange-500" : "fill-orange-400"} />)}
              <rect x={scale.px(0)} y={scale.py(3.4)} width={unit} height={scale.py(1.6) - scale.py(3.4)} fill="none" className="stroke-foreground/50" />
              {half && <path d={`M${scale.px(epsilon)} ${scale.py(3.9)}V${scale.py(1.1)}`} strokeWidth={2} strokeDasharray="4 3" className="stroke-blue-500" />}
              {half && <text x={scale.px(epsilon)} y={scale.py(0.15)} textAnchor="middle" fontSize={13} className="fill-blue-700 dark:fill-blue-400">ε</text>}
            </>
          )
        }}
      </Plot>
      <Slider label={`Racionales tapados: ${count}`} value={count} range={[1, POINTS.length]} step={1} onChange={setCount} />
      <Slider label={`ε = ${format(epsilon)}`} value={level} range={[0, EPSILONS.length - 1]} step={1} onChange={setLevel} />
      <div className="[&>dl]:flex-col">
        <Readout items={[{ label: "Longitud gastada:", value: half && format(total, 3) === format(epsilon, 3) ? `casi ${format(epsilon)}` : format(total, 3), tone: "moving" }, { label: "Si los tapas todos:", value: half ? `${format(epsilon)} como mucho` : "infinita", tone: half ? "ok" : "bad" }]} />
      </div>
      <StepNotes
        index={half ? 0 : 1}
        steps={[
          { title: "La fila nunca llega a ε", note: "Cada caja nueva gasta la mitad de lo que queda. Da igual cuántos puntos falten: el presupuesto no se acaba. Y ε lo pones tú, tan pequeño como quieras." },
          { title: "La fila crece sin parar", note: "Con cajas iguales, cada punto cuesta lo mismo y hay infinitos. Este recubrimiento también vale, pero la medida exterior se queda con el más barato." },
        ]}
      />
    </AnimationFrame>
  )
}

const SHAPES: { id: Shape; text: string; box: [number, number] }[] = [
  { id: "disco", text: "Disco", box: [-1.02, 1.02] },
  { id: "corona", text: "Corona", box: [-1.02, 1.02] },
  { id: "triangulo", text: "Triángulo", box: [-0.02, 1.02] },
]
const OUTLINE = 180

// Cuadrados diádicos por dentro, de los grandes a los pequeños, y por fuera, los que hacen falta para tapar.
export function DyadicBoxes() {
  const [shape, setShape] = useState<Shape>("disco")
  const [order, setOrder] = useState(2)
  const { area, outline } = PLANE_SHAPES[shape]
  const { box } = SHAPES.find(({ id }) => id === shape) ?? SHAPES[0]
  const inner = useMemo(() => dyadicSquares(shape, order), [shape, order])
  const outer = useMemo(() => outerSquares(shape, order), [shape, order])
  return (
    <AnimationFrame title="Llena por dentro y tapa por fuera">
      <Choices label="Conjunto" options={SHAPES} value={shape} onChange={setShape} />
      <Plot x={[-1.02, 1.02]} y={[-1.02, 1.02]} ratio={1} min={240} max={340} label={`Cuadrados por dentro ${format(squaresArea(inner))}, área ${format(area)}, cuadrados por fuera ${format(squaresArea(outer))}`}>
        {({ width, height }) => {
          const size = Math.min(width, height)
          const at = (x: number, y: number) => [(width - size) / 2 + ((x - box[0]) / (box[1] - box[0])) * size, size - ((y - box[0]) / (box[1] - box[0])) * size]
          const squares = (list: { order: number; i: number; j: number }[]) =>
            list.map(({ order: k, i, j }) => {
              const side = 2 ** -k
              const [x, y] = at(i * side, (j + 1) * side)
              const w = ((side / (box[1] - box[0])) * size).toFixed(1)
              return `M${x.toFixed(1)} ${y.toFixed(1)}h${w}v${w}h-${w}Z`
            }).join("")
          const edges = outline(0).map((_, part) => Array.from({ length: OUTLINE + 1 }, (_, i) => at(...outline(i / OUTLINE)[part]).map((value) => value.toFixed(1)).join(" ")))
          return (
            <>
              <rect width={width} height={height} className="fill-background" />
              <path d={squares(outer)} strokeWidth={0.6} className="fill-orange-500/25 stroke-orange-500/50" />
              <path d={squares(inner)} className="fill-background" />
              <path d={squares(inner)} strokeWidth={0.8} className="fill-blue-500/35 stroke-blue-600/60" />
              {edges.map((points, i) => <path key={i} d={`M${points.join("L")}Z`} fill="none" strokeWidth={2} className="stroke-foreground" />)}
            </>
          )
        }}
      </Plot>
      <Slider label={`Lado del cuadrado más pequeño: 1/${2 ** order}`} value={order} range={[1, 5]} step={1} onChange={setOrder} />
      <Readout items={[{ label: "Caben dentro (azul):", value: `${format(squaresArea(inner))} en ${inner.length} cuadrados`, tone: "exact" }, { label: "Área:", value: format(area) }, { label: "Lo tapan (azul y naranja):", value: format(squaresArea(outer)), tone: "moving" }]} />
    </AnimationFrame>
  )
}
