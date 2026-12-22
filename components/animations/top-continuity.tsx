"use client"

import { useState } from "react"
import { isContinuous, isOpenIn, jump, MOVED_POINT, preimage, SMOOTH, SOURCES, type Piece, type Run, type SourceId } from "@/lib/animations/topology"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, format, pathOf, Plot, Readout, sample, Slider, type Range, type Scale } from "./plot"

const X: Range = [-3.2, 3.2]
const Y: Range = [-2.2, 2.2]
const inX = (value: number) => Math.min(Math.max(value, X[0]), X[1])
const DOTS = { open: "fill-background", closed: "" }

function FunctionLine({ pieces, scale }: { pieces: Piece[]; scale: Scale }) {
  const ends = pieces.flatMap(({ from, to, closedFrom, closedTo, f }) => [{ x: from, closed: closedFrom, y: f(from) }, { x: to, closed: closedTo, y: f(to) }]).filter(({ x }) => Number.isFinite(x))
  return (
    <>
      {pieces.map(({ from, to, f }, i) => from < to && <path key={i} d={pathOf(sample(f, [Math.max(from, X[0]), Math.min(to, X[1])]), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />)}
      {[...ends].sort((a, b) => Number(a.closed) - Number(b.closed)).map(({ x, y, closed }, i) => (
        <circle key={i} cx={scale.px(x)} cy={scale.py(y)} r={4.5} strokeWidth={2} className={`stroke-blue-600 dark:stroke-blue-400 ${closed ? "fill-blue-600 dark:fill-blue-400" : DOTS.open}`} />
      ))}
    </>
  )
}

// La gráfica con V = (a, b) en el eje vertical y su preimagen marcada en el horizontal.
function PreimagePlot({ pieces, center, half, runs, good, onMove }: { pieces: Piece[]; center: number; half: number; runs: Run[]; good: boolean; onMove: (y: number) => void }) {
  const tone = good ? { band: "fill-emerald-500/15", line: "stroke-emerald-600 dark:stroke-emerald-400", dot: "fill-emerald-600 dark:fill-emerald-400" } : { band: "fill-red-500/15", line: "stroke-red-600 dark:stroke-red-400", dot: "fill-red-600 dark:fill-red-400" }
  const handle = X[0] + 0.35
  return (
    <Plot x={X} y={Y} ratio={0.62} label={`Intervalo V de ${format(center - half)} a ${format(center + half)}; su preimagen tiene ${runs.length} trozos y ${good ? "es abierta" : "no es abierta"}`} xName="x">
      {(scale) => {
        const { px, py } = scale
        const [top, bottom] = [py(center + half), py(center - half)]
        return (
          <>
            <rect x={0} width={scale.width} y={top} height={bottom - top} className="fill-orange-500/15" />
            {runs.map(({ low, high }, i) => <rect key={i} x={px(inX(low))} width={Math.max(px(inX(high)) - px(inX(low)), 1)} y={0} height={scale.height} className={tone.band} />)}
            <FunctionLine pieces={pieces} scale={scale} />
            {runs.map(({ low, high, closedLow, closedHigh }, i) => (
              <g key={i} strokeWidth={2.5}>
                <line x1={px(inX(low))} x2={px(inX(high))} y1={py(0)} y2={py(0)} strokeWidth={5} className={tone.line} />
                {low > X[0] && low < high && <circle cx={px(low)} cy={py(0)} r={5} className={`${tone.line} ${closedLow ? tone.dot : DOTS.open}`} />}
                {high < X[1] && <circle cx={px(high)} cy={py(0)} r={5} className={`${tone.line} ${closedHigh ? tone.dot : DOTS.open}`} />}
              </g>
            ))}
            <line x1={px(handle)} x2={px(handle)} y1={top} y2={bottom} strokeWidth={4} className="stroke-orange-500" />
            {[top, bottom].map((y) => <circle key={y} cx={px(handle)} cy={y} r={4.5} strokeWidth={2} className="fill-background stroke-orange-500" />)}
            <DragPoint scale={scale} axis="y" at={[handle, center]} within={{ x: X, y: [-1.9, 1.9] }} label="Centro del intervalo V" onMove={([, y]) => onMove(y)} />
          </>
        )
      }}
    </Plot>
  )
}

const FUNCTIONS = [
  { id: "lisa", text: "De un trazo", pieces: SMOOTH, title: "Nunca falla", note: "La preimagen puede tener uno, dos o tres trozos, pero ninguno se queda con un extremo. Por eso es continua." },
  { id: "salto", text: "Con un salto", pieces: jump("derecha"), title: "Falla a la altura del salto", note: "Lleva V a la altura de f(0) = 0,6. El 0 entra en la preimagen y nada de su izquierda entra con él: no es abierta." },
  { id: "punto", text: "Con un punto movido", pieces: MOVED_POINT, title: "Falla con un solo punto", note: "Con V alrededor de 1,6 la preimagen contiene al 1 suelto. Alrededor de 0,5 le falta ese punto, pero sigue siendo abierta." },
]
export function PreimageStrip() {
  const [id, setId] = useState("lisa")
  const [center, setCenter] = useState(0.5)
  const [half, setHalf] = useState(0.4)
  const index = FUNCTIONS.findIndex((option) => option.id === id)
  const { pieces } = FUNCTIONS[index]
  const runs = preimage(pieces, center - half, center + half)
  const good = isOpenIn("usual", runs)
  return (
    <AnimationFrame title="Mueve el intervalo V y mira de dónde viene">
      <Choices label="Función" options={FUNCTIONS} value={id} onChange={setId} />
      <PreimagePlot pieces={pieces} center={center} half={half} runs={runs} good={good} onMove={setCenter} />
      <Slider label={`Anchura de V: ${format(2 * half)}`} value={half} range={[0.1, 0.9]} step={0.05} onChange={setHalf} />
      <Readout items={[{ label: "V =", value: `(${format(center - half)}; ${format(center + half)})`, tone: "moving" }, { label: "f⁻¹(V):", value: good ? "abierta" : "no abierta", tone: good ? "ok" : "bad" }]} />
      <StepNotes index={index} steps={FUNCTIONS} />
    </AnimationFrame>
  )
}

const SIDES = [{ id: "derecha" as const, text: "f(0) arriba" }, { id: "izquierda" as const, text: "f(0) abajo" }]
const NOTES: Record<SourceId, Record<"derecha" | "izquierda", string>> = {
  usual: {
    derecha: "La preimagen es [0, algo). Ningún intervalo (a, b) que contenga al 0 cabe dentro, así que no es abierta.",
    izquierda: "La preimagen es (algo, 0]. Ningún intervalo (a, b) que contenga al 0 cabe dentro, así que no es abierta.",
  },
  sorgenfrey: {
    derecha: "Ahora [0, b) es un abierto. El 0 ya no tiene que ir con los puntos de su izquierda, y el salto deja de verse.",
    izquierda: "Aquí el 0 va con los puntos de su derecha, y f(0) está con los de la izquierda. El salto se sigue viendo.",
  },
  superior: {
    derecha: "Aquí el 0 va con los puntos de su izquierda, y f(0) está con los de la derecha. El salto se sigue viendo.",
    izquierda: "Ahora (a, 0] es un abierto. El 0 ya no tiene que ir con los puntos de su derecha, y el salto deja de verse.",
  },
  discreta: {
    derecha: "Cada punto es un abierto por sí solo, así que cualquier preimagen lo es. Desde aquí toda función es continua.",
    izquierda: "Cada punto es un abierto por sí solo, así que cualquier preimagen lo es. Desde aquí toda función es continua.",
  },
}
// La misma función con salto, cambiando qué conjuntos son abiertos en la salida.
export function ChangeTopology() {
  const [source, setSource] = useState<SourceId>("usual")
  const [side, setSide] = useState<"derecha" | "izquierda">("derecha")
  const [center, setCenter] = useState(0.6)
  const pieces = jump(side)
  const runs = preimage(pieces, center - 0.4, center + 0.4)
  const good = isOpenIn(source, runs)
  const continuous = isContinuous(pieces, source)
  const steps = SOURCES.flatMap(({ id, name, base }) => SIDES.map((option) => ({ id, side: option.id, title: `${name}: abiertos básicos ${base}`, note: NOTES[id][option.id] })))
  return (
    <AnimationFrame title="La misma función, otros abiertos en la salida">
      <Choices label="Topología de salida" options={SOURCES.map(({ id, name }) => ({ id, text: name }))} value={source} onChange={setSource} />
      <PreimagePlot pieces={pieces} center={center} half={0.4} runs={runs} good={good} onMove={setCenter} />
      <Choices label="Valor de f en 0" options={SIDES} value={side} onChange={(value) => { setSide(value); setCenter(value === "derecha" ? 0.6 : -0.6) }} />
      <Readout items={[{ label: "f⁻¹(V):", value: good ? "abierta" : "no abierta", tone: good ? "ok" : "bad" }, { label: "f:", value: continuous ? "continua" : "no continua", tone: continuous ? "ok" : "bad" }]} />
      <StepNotes index={steps.findIndex((step) => step.id === source && step.side === side)} steps={steps} />
    </AnimationFrame>
  )
}
