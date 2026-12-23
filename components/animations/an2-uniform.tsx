"use client"

import { useMemo, useState } from "react"
import { FAMILIES, polyline, waiting, waitingForAll, type FamilyId } from "@/lib/animations/analysis2"
import { bernstein } from "@/lib/tools/analysis/uniform-sequences"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, format, Handle, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock, type Range } from "./plot"

const VIEWS: Record<FamilyId, { text: string; x: Range; y: Range; from: number }> = {
  potencia: { text: "xⁿ", x: [-0.03, 1.03], y: [-0.45, 1.45], from: 0 },
  triangulo: { text: "Un pico que se estrecha", x: [-0.03, 1.03], y: [-0.9, 5.2], from: 0 },
  cociente: { text: "x/(1 + nx²)", x: [-2, 2], y: [-0.62, 0.62], from: -2 },
}
const LAST = 60
// Una banda de ancho ε alrededor del límite. Uniforme es que la gráfica entera acabe dentro.
export function EpsilonBand() {
  const [id, setId] = useState<FamilyId>("potencia")
  const [epsilon, setEpsilon] = useState(0.2)
  const [edge, setEdge] = useState(1)
  const clock = useClock(LAST - 1, 9, 5)
  const n = 1 + Math.round(clock.t)
  const { x, y, from } = VIEWS[id]
  const { f, sup } = FAMILIES[id]
  const to = id === "potencia" ? edge : x[1]
  const whole = id === "potencia" && edge === 1
  const far = sup(n, to)
  const inside = far < epsilon
  const points = sample((s) => f(n, s), [from, Math.min(to, id === "cociente" ? 2 : 1)], 900)
  const within = points.map((point) => (Math.abs(point.y) < epsilon ? point : { x: point.x, y: NaN }))
  return (
    <AnimationFrame title="¿Entra toda la gráfica en la banda?">
      <Choices<FamilyId> label="Sucesión de funciones" options={(["potencia", "triangulo", "cociente"] as const).map((value) => ({ value, text: VIEWS[value].text }))} value={id} onChange={setId} />
      <Plot x={x} y={y} ratio={0.52} min={240} max={340} label={`Con n = ${n}, lo más que se separa del límite es ${format(far, 3)} y la banda mide ${format(epsilon)}`}>
        {(scale) => (
          <>
            <rect x={scale.px(from)} width={scale.px(to) - scale.px(from)} y={scale.py(epsilon)} height={scale.py(-epsilon) - scale.py(epsilon)} className="fill-blue-500/20" />
            {[1, -1].map((side) => <line key={side} x1={scale.px(from)} x2={scale.px(to)} y1={scale.py(side * epsilon)} y2={scale.py(side * epsilon)} strokeDasharray="6 4" className="stroke-blue-600 dark:stroke-blue-400" />)}
            <line x1={scale.px(from)} x2={scale.px(to)} y1={scale.py(0)} y2={scale.py(0)} strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
            {whole && <circle cx={scale.px(1)} cy={scale.py(0)} r={5} strokeWidth={2} className="fill-background stroke-blue-600 dark:stroke-blue-400" />}
            <path d={pathOf(points, scale)} fill="none" strokeWidth={3} strokeLinejoin="round" className="stroke-red-500" />
            <path d={pathOf(within, scale)} fill="none" strokeWidth={3.5} strokeLinejoin="round" className="stroke-emerald-600 dark:stroke-emerald-400" />
            {whole && <circle cx={scale.px(1)} cy={scale.py(1)} r={5} className="fill-blue-600 dark:fill-blue-400" />}
            {id === "potencia" && <Handle scale={scale} x={edge} y={-0.32} value={edge} range={[0.5, 1]} step={0.01} label="Hasta dónde se mira, h" onMove={(value) => setEdge(value > 0.985 ? 1 : value)} />}
            {id === "potencia" && <text x={scale.px(edge) - 14} y={scale.py(-0.32) + 5} textAnchor="end" fontSize={13} className="fill-orange-700 dark:fill-orange-400">h = {format(edge)}</text>}
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Avanzar n" label={() => `n = ${n}`} />
      <Slider label={`Ancho de la banda, ε = ${format(epsilon)}`} value={epsilon} range={[0.06, 0.4]} step={0.01} onChange={setEpsilon} />
      <Readout items={[{ label: "Lo más que se separa:", value: format(far, far < 9.9 ? 3 : 1), tone: "moving" }, { label: "¿Toda dentro?", value: inside ? "sí" : "no", tone: inside ? "ok" : "bad" }]} />
      <StepNotes
        index={id === "potencia" ? (whole ? 0 : 1) : id === "triangulo" ? 2 : 3}
        steps={[
          { title: "Siempre se escapa un trozo", note: "En cada x < 1 la sucesión va a 0. Pero, para cualquier n, hay puntos pegados al 1 que siguen fuera. Arrastra h hacia la izquierda." },
          { title: "Sin acercarse al 1, entra entera", note: "En [0, h] el peor punto es h, y hⁿ va a 0. Con n grande cabe toda: aquí sí es uniforme." },
          { title: "El pico no baja, sube", note: "Cada punto se queda en 0 en cuanto el pico lo rebasa. Pero el pico mide n, así que la gráfica nunca cabe." },
          { title: "Aquí el peor punto también se rinde", note: "El máximo está en 1/√n y vale 1/(2√n). Baja, y arrastra con él a toda la gráfica: es uniforme en toda la recta." },
        ]}
      />
    </AnimationFrame>
  )
}

type WaitId = "potencia" | "cociente"
const TOP = 78
// El n desde el que cada punto entra en la banda. Uniforme es que haya un n que valga para todos.
export function WaitingTimes() {
  const [id, setId] = useState<WaitId>("potencia")
  const [epsilon, setEpsilon] = useState(0.15)
  const [x, setX] = useState(0.6)
  const n = waiting(id, epsilon, x)
  const all = waitingForAll(id, epsilon)
  const curve = sample((s) => waiting(id, epsilon, s), [0.005, 0.995], 600)
  return (
    <AnimationFrame title="Cuánto tiene que esperar cada punto">
      <Choices<WaitId> label="Sucesión de funciones" options={(["potencia", "cociente"] as const).map((value) => ({ value, text: VIEWS[value].text }))} value={id} onChange={setId} />
      <Plot x={[0, 1.02]} y={[-9, TOP]} ratio={0.48} min={230} max={320} yName="N" label={`En x = ${format(x)} hace falta n = ${n}`}>
        {(scale) => (
          <>
            {[20, 40, 60].map((mark) => <g key={mark}><line x1={0} x2={scale.width} y1={scale.py(mark)} y2={scale.py(mark)} className="stroke-border" /><text x={6} y={scale.py(mark) - 4} fontSize={12} className="fill-muted-foreground">{mark}</text></g>)}
            {id === "potencia" && <line x1={scale.px(1)} x2={scale.px(1)} y1={0} y2={scale.py(0)} strokeWidth={2} strokeDasharray="5 4" className="stroke-red-500" />}
            {Number.isFinite(all) && <line x1={0} x2={scale.width} y1={scale.py(all)} y2={scale.py(all)} strokeWidth={2} strokeDasharray="7 5" className="stroke-emerald-600 dark:stroke-emerald-400" />}
            <path d={pathOf(curve, scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
            <line x1={scale.px(x)} x2={scale.px(x)} y1={scale.py(0)} y2={scale.py(n)} strokeWidth={4} className="stroke-orange-500" />
            <Handle scale={scale} x={x} y={0} value={x} range={[0.02, 0.99]} step={0.01} label="Tu punto x" onMove={setX} />
          </>
        )}
      </Plot>
      <Slider label={`ε = ${format(epsilon)}`} value={epsilon} range={[0.07, 0.4]} step={0.01} onChange={setEpsilon} />
      <Readout items={[{ label: `N para x = ${format(x)}:`, value: n, tone: "moving" }, { label: "N para todos:", value: Number.isFinite(all) ? all : "no hay", tone: Number.isFinite(all) ? "ok" : "bad" }]} />
      <StepNotes
        index={id === "potencia" ? 0 : 1}
        steps={[
          { title: "Todos llegan, pero no hay un N para todos", note: "Cada punto espera un número finito. Cuanto más cerca del 1, más espera, y la curva se dispara. Es puntual y no uniforme." },
          { title: "Hay un punto que es el que más espera", note: "Está en x = 2ε. Cuando entra él, ya están todos dentro. Ese N (raya verde) vale para todos: es uniforme." },
        ]}
      />
    </AnimationFrame>
  )
}

const SHAPES = [
  { value: "pico", text: "Un pico", heights: [0.1, 0.1, 0.1, 0.5, 0.9, 0.5, 0.1, 0.1, 0.1] },
  { value: "dientes", text: "Dientes", heights: [0.2, 0.8, 0.2, 0.8, 0.2, 0.8, 0.2, 0.8, 0.2] },
  { value: "cuesta", text: "Una cuesta", heights: [0.1, 0.12, 0.2, 0.35, 0.7, 0.8, 0.72, 0.85, 0.9] },
]
const DEGREES = [2, 5, 10, 25, 60, 150].map((value) => ({ value, text: String(value) }))
const UNIT: Range = [0, 1]
// Una línea quebrada a mano y el polinomio de Bernstein que se le pega.
export function BernsteinFit() {
  const [heights, setHeights] = useState(SHAPES[0].heights)
  const [n, setN] = useState(10)
  const f = useMemo(() => polyline(heights), [heights])
  const fit = useMemo(() => sample((x) => bernstein(f, n, x), UNIT, 200), [f, n])
  const far = useMemo(() => Math.max(...fit.map(({ x, y }) => Math.abs(y - f(x)))), [f, fit])
  const name = SHAPES.find((shape) => shape.heights === heights)?.value ?? ""
  const line = heights.map((y, k) => ({ x: k / 8, y }))
  return (
    <AnimationFrame title="Dibuja una función y pégale un polinomio">
      <Choices<string> label="Dibujos de partida" options={SHAPES} value={name} onChange={(value) => setHeights(SHAPES.find((shape) => shape.value === value)!.heights)} />
      <Plot x={[-0.03, 1.03]} y={[-0.12, 1.12]} ratio={0.52} min={240} max={340} label={`El polinomio de grado ${n} se separa como mucho ${format(far, 3)}`}>
        {(scale) => (
          <>
            <path d={`${pathOf(line.map(({ x, y }) => ({ x, y: y + far })), scale)}${pathOf([...line].reverse().map(({ x, y }) => ({ x, y: y - far })), scale).replace("M", "L")}Z`} className="fill-blue-500/15" />
            <path d={pathOf(line, scale)} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-blue-600 dark:stroke-blue-400" />
            <path d={pathOf(fit, scale)} fill="none" strokeWidth={3} className="stroke-orange-500" />
            {line.map(({ x, y }, k) => <DragPoint key={k} scale={scale} at={[x, y]} axis="y" within={{ x: UNIT, y: UNIT }} step={0.05} label={`Altura en ${format(x, 3)}`} className="fill-blue-600" onMove={([, value]) => setHeights(heights.map((old, i) => (i === k ? value : old)))} />)}
          </>
        )}
      </Plot>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <span>Grado n:</span>
        <Choices label="Grado del polinomio" options={DEGREES} value={n} onChange={setN} />
      </div>
      <Readout items={[{ label: "Lo más que se separa:", value: format(far, 3), tone: "moving" }]} />
      <p className="text-sm text-muted-foreground">Arrastra los puntos azules. La banda azul es la más estrecha en la que cabe el polinomio: al subir el grado se cierra, dibujes lo que dibujes.</p>
    </AnimationFrame>
  )
}
