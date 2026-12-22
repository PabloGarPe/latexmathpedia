"use client"

import { useState } from "react"
import { MathBlock } from "@/components/tools/math-block"
import { matrixWith, planarType, snapToBorder, type Vec } from "@/lib/animations/flows"
import { linearFlow, linearOrbit, ringPoints } from "@/lib/tools/ode/planar"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Arrow, Choices, DragPoint, format, pathOf, Plot, Readout, sample, TimeControl, useClock, type Range } from "./plot"

const BOX = 2
const SQUARE: Range = [-BOX, BOX]

function Portrait({ matrix, label }: { matrix: number[][]; label: string }) {
  const orbits = ringPoints(BOX, 12).concat(ringPoints(BOX * 0.45, 6)).map(({ x, y }) => {
    // Un foco casi centro da cientos de vueltas: con unas pocas se entiende y no se emborrona.
    const { points, start } = linearOrbit(matrix, x, y, BOX)
    return { points: points.slice(Math.max(0, start - 500), start + 900), at: [x, y] as Vec }
  })
  return (
    <Plot x={SQUARE} y={SQUARE} ratio={1} min={200} max={360} xName="x" yName="y" label={label}>
      {(scale) => (
        <>
          {orbits.map(({ points, at }, i) => {
            const [vx, vy] = [matrix[0][0] * at[0] + matrix[0][1] * at[1], matrix[1][0] * at[0] + matrix[1][1] * at[1]]
            const size = Math.hypot(vx, vy) || 1
            return (
              <g key={i}>
                <path d={pathOf(points, scale)} fill="none" strokeWidth={1.8} className="stroke-blue-500/70" />
                <Arrow scale={scale} from={at} to={[at[0] + (0.14 * vx) / size, at[1] + (0.14 * vy) / size]} className="stroke-blue-600 dark:stroke-blue-400" width={2} />
              </g>
            )
          })}
          <circle cx={scale.px(0)} cy={scale.py(0)} r={4} className="fill-foreground" />
        </>
      )}
    </Plot>
  )
}

// El plano (traza, determinante) y, al lado, el retrato del punto elegido.
const TRACE: Range = [-4, 4]
const DET: Range = [-2.4, 4]
const LABELS: { text: string; at: Vec }[] = [
  { text: "sillas", at: [0, -1.3] },
  { text: "nodos", at: [-3.2, 0.3] },
  { text: "nodos", at: [3.2, 0.3] },
  { text: "focos", at: [-1.4, 2.6] },
  { text: "focos", at: [1.4, 2.6] },
]
const PRESETS: { id: string; text: string; at: Vec }[] = [
  { id: "nodo", text: "Nodo", at: [-2.6, 0.9] },
  { id: "silla", text: "Silla", at: [0.4, -1] },
  { id: "foco", text: "Foco", at: [-0.8, 1.8] },
  { id: "centro", text: "Centro", at: [0, 1.5] },
  { id: "transicion", text: "De transición", at: [-2.4, 1.44] },
]
export function TraceDeterminantMap() {
  const [[trace, det], setPoint] = useState<Vec>(PRESETS[0].at)
  const type = planarType(trace, det)
  const disc = trace * trace - 4 * det
  const root = Math.sqrt(Math.abs(disc)) / 2
  const values = disc >= -1e-9 ? `${format(trace / 2 + root)} y ${format(trace / 2 - root)}` : `${format(trace / 2)} ± ${format(root)}i`
  const chosen = PRESETS.find((option) => option.at[0] === trace && option.at[1] === det)?.id ?? ""
  return (
    <AnimationFrame title="Un punto del mapa, un retrato">
      <Choices label="Ejemplos" options={PRESETS.map(({ id, text }) => ({ value: id, text }))} value={chosen} onChange={(id) => setPoint(PRESETS.find((option) => option.id === id)!.at)} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Plot x={TRACE} y={DET} ratio={1} min={200} max={360} xName="traza" yName="determinante" label={`Traza ${format(trace)}, determinante ${format(det)}: ${type.name}`}>
          {(scale) => (
            <>
              <rect x={0} y={0} width={scale.px(0)} height={scale.py(0)} className="fill-emerald-500/12" />
              <rect x={scale.px(0)} y={0} width={scale.width - scale.px(0)} height={scale.py(0)} className="fill-orange-500/10" />
              <path d={pathOf(sample((t) => (t * t) / 4, TRACE), scale)} fill="none" strokeWidth={2} className="stroke-muted-foreground" />
              <line x1={scale.px(0)} x2={scale.px(0)} y1={0} y2={scale.py(0)} strokeWidth={2} className="stroke-muted-foreground" />
              {LABELS.map(({ text, at }) => (
                <text key={`${text}${at[0]}`} x={scale.px(at[0])} y={scale.py(at[1])} textAnchor="middle" fontSize={13} className="fill-muted-foreground">
                  {text}
                </text>
              ))}
              <DragPoint scale={scale} at={[trace, det]} within={{ x: [-3.8, 3.8], y: [-2.2, 3.8] }} label="Traza y determinante" onMove={([x, y]) => setPoint(snapToBorder(x, y))} step={0.15} />
            </>
          )}
        </Plot>
        <Portrait matrix={matrixWith(trace, det)} label={`Retrato de fases: ${type.name}`} />
      </div>
      <Readout items={[{ label: "Es", value: type.name, tone: "moving" }, { label: "Valores propios", value: values }]} />
      <p className="text-sm text-muted-foreground">En verde, las órbitas van al origen; en naranja, salen de él. Sobre la curva los dos valores propios son iguales, y al cruzarla un nodo se convierte en foco.</p>
    </AnimationFrame>
  )
}

// Las direcciones propias como carriles: la solución es la suma de dos movimientos independientes.
const SLOW: Vec = [0.96, 0.28]
const FAST: Vec = [-0.45, 0.89]
const RAILS = [
  { id: "nodo", text: "Nodo", rates: [-0.5, -2.2] as Vec, end: 5, title: "Los dos se frenan, pero uno mucho antes", note: "La parte rápida desaparece enseguida y solo queda la lenta. Por eso todas las órbitas entran pegadas al carril lento, menos las que salen justo sobre el rápido." },
  { id: "silla", text: "Silla", rates: [0.45, -1.4] as Vec, end: 3.2, title: "Uno se acerca y el otro se aleja", note: "La solución baja por un carril mientras se escapa por el otro. Solo si sale exactamente sobre el carril que se frena llega al origen." },
]
export function TwoRails() {
  const [id, setId] = useState("nodo")
  const [start, setStart] = useState<Vec>([0.6, 1.6])
  const clock = useClock(1, 5, 0.12)
  const index = RAILS.findIndex((option) => option.id === id)
  const { rates, end } = RAILS[index]
  const t = clock.t * end
  const cross = SLOW[0] * FAST[1] - SLOW[1] * FAST[0]
  const [a, b] = [(start[0] * FAST[1] - start[1] * FAST[0]) / cross, (SLOW[0] * start[1] - SLOW[1] * start[0]) / cross]
  const parts = (s: number): [Vec, Vec] => {
    const [p, q] = [a * Math.exp(rates[0] * s), b * Math.exp(rates[1] * s)]
    return [[p * SLOW[0], p * SLOW[1]], [q * FAST[0], q * FAST[1]]]
  }
  const [one, two] = parts(t)
  const at: Vec = [one[0] + two[0], one[1] + two[1]]
  const path = (to: number) => sample((s) => s, [0, to], 160).map(({ x: s }) => { const [p, q] = parts(s); return { x: p[0] + q[0], y: p[1] + q[1] } })
  return (
    <AnimationFrame title="Dos carriles y un movimiento en cada uno">
      <Choices label="Tipo" options={RAILS} value={id} onChange={setId} />
      <Plot x={[-2.6, 2.6]} y={[-1.9, 1.9]} ratio={0.73} max={440} label={`La solución en t = ${format(t)} es (${format(at[0])}; ${format(at[1])})`}>
        {(scale) => (
          <>
            {([[SLOW, "stroke-blue-500/50"], [FAST, "stroke-emerald-500/50"]] as const).map(([[x, y], color]) => (
              <line key={color} x1={scale.px(-4 * x)} y1={scale.py(-4 * y)} x2={scale.px(4 * x)} y2={scale.py(4 * y)} strokeWidth={2} className={color} />
            ))}
            <path d={pathOf(path(end), scale)} fill="none" strokeWidth={1.5} strokeDasharray="4 4" className="stroke-orange-500/60" />
            <path d={pathOf(path(t), scale)} fill="none" strokeWidth={3} className="stroke-orange-500" />
            <Arrow scale={scale} from={[0, 0]} to={one} className="stroke-blue-600 dark:stroke-blue-400" width={3.5} />
            <Arrow scale={scale} from={[0, 0]} to={two} className="stroke-emerald-600 dark:stroke-emerald-400" width={3.5} />
            <path d={pathOf([one, at, two].map(([x, y]) => ({ x, y })), scale)} fill="none" strokeWidth={1.5} strokeDasharray="3 4" className="stroke-muted-foreground" />
            <circle cx={scale.px(at[0])} cy={scale.py(at[1])} r={6} strokeWidth={2} className="fill-orange-500 stroke-background" />
            <DragPoint scale={scale} at={start} within={{ x: [-2.2, 2.2], y: [-1.7, 1.7] }} label="Punto de salida" className="fill-foreground" onMove={setStart} />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} label={() => `t = ${format(t)}`} />
      <Readout
        items={[
          { label: `Carril azul, λ = ${format(rates[0], 1)}:`, value: format(a * Math.exp(rates[0] * t)), tone: "exact" },
          { label: `Carril verde, λ = ${format(rates[1], 1)}:`, value: format(b * Math.exp(rates[1] * t)), tone: "ok" },
        ]}
      />
      <StepNotes index={index} steps={RAILS} />
    </AnimationFrame>
  )
}

// e^{tA} como movimiento de todo el plano.
const GRIDS = [
  { id: "silla", text: "Silla", a: [[0.55, 0], [0, -0.55]], title: "Estira y aplasta", note: "Lo que gana en horizontal lo pierde en vertical: la traza es 0 y el área de cada casilla no cambia." },
  { id: "nodo", text: "Nodo", a: [[-0.3, 0], [0, -0.9]], title: "Encoge hacia el origen", note: "Más deprisa en vertical que en horizontal. La cuadrícula se queda tumbada sobre la dirección lenta." },
  { id: "foco", text: "Foco", a: [[-0.22, -1], [1, -0.22]], title: "Gira y encoge", note: "La parte imaginaria de los valores propios es el giro, y la real, lo que encoge." },
  { id: "centro", text: "Centro", a: [[0, -1], [1, 0]], title: "Solo gira", note: "En t = 2π la cuadrícula vuelve a su sitio: todas las soluciones son periódicas." },
  { id: "jordan", text: "Bloque de Jordan", a: [[0, 1], [0, 0]], title: "Se desliza", note: "Un valor propio doble con una sola dirección propia: las filas resbalan unas sobre otras, cada vez más. Es el t que aparece en la exponencial." },
]
const matrixTex = (rows: string[][]) => `\\begin{pmatrix}${rows.map((row) => row.join("&").replaceAll(",", "{,}").replaceAll("−", "-")).join("\\\\")}\\end{pmatrix}`
const LINES = Array.from({ length: 13 }, (_, i) => (i - 6) / 2)
export function ExponentialGrid() {
  const [id, setId] = useState("foco")
  const clock = useClock(6.28, 7, 0.9)
  const index = GRIDS.findIndex((option) => option.id === id)
  const { a } = GRIDS[index]
  const move = linearFlow(a)
  const t = clock.t * (id === "centro" || id === "foco" ? 1 : 0.4)
  const [e1, e2] = [move(1, 0, t), move(0, 1, t)]
  return (
    <AnimationFrame title="La exponencial mueve el plano entero">
      <Choices label="Matriz" options={GRIDS} value={id} onChange={setId} />
      <Plot x={[-2.6, 2.6]} y={[-1.9, 1.9]} ratio={0.73} max={440} label={`Cuadrícula deformada por la exponencial de tA en t = ${format(t)}`}>
        {(scale) => (
          <>
            <path d={LINES.flatMap((k) => [[k, -3, k, 3], [-3, k, 3, k]]).map(([x1, y1, x2, y2]) => pathOf([{ x: x1, y: y1 }, { x: x2, y: y2 }], scale)).join("")} fill="none" className="stroke-muted-foreground/20" />
            <path
              d={LINES.flatMap((k) => [[k, -3, k, 3], [-3, k, 3, k]])
                .map(([x1, y1, x2, y2]) => { const [p, q] = [move(x1, y1, t), move(x2, y2, t)]; return pathOf([{ x: p[0], y: p[1] }, { x: q[0], y: q[1] }], scale) })
                .join("")}
              fill="none"
              strokeWidth={1.3}
              className="stroke-blue-500/60"
            />
            <path d={`${pathOf([[0, 0], e1, [e1[0] + e2[0], e1[1] + e2[1]], e2].map(([x, y]) => ({ x, y })), scale)}Z`} className="fill-orange-500/25" />
            <Arrow scale={scale} from={[0, 0]} to={e1} className="stroke-orange-600 dark:stroke-orange-400" width={3.5} />
            <Arrow scale={scale} from={[0, 0]} to={e2} className="stroke-emerald-600 dark:stroke-emerald-400" width={3.5} />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} label={() => `t = ${format(t)}`} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <MathBlock display={false} tex={`e^{tA}=${matrixTex([[e1[0], e2[0]], [e1[1], e2[1]]].map((row) => row.map((value) => format(value))))}`} />
        <MathBlock display={false} tex={`A=${matrixTex(a.map((row) => row.map((value) => format(value, Number.isInteger(value) ? 0 : 2))))}`} />
      </div>
      <StepNotes index={index} steps={GRIDS} />
    </AnimationFrame>
  )
}
