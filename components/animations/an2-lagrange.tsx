"use client"

import { useState } from "react"
import { levelCurve, OBJECTIVES, splitGradient, TOUCH, type ObjectiveId, type Vec } from "@/lib/animations/analysis2"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Arrow, Choices, DragPoint, format, Handle, pathOf, Plot, Readout, sample, Slider, type Range, type Scale } from "./plot"

const TURN = 2 * Math.PI
const WHERE: Range = [-1.95, 1.95]
const GOALS: { value: ObjectiveId; tex: string }[] = [{ value: "suma", tex: "f=x+y" }, { value: "silla", tex: "f=x^2-y^2" }]
const LEVELS: Record<ObjectiveId, number[]> = { suma: [-2, -1, 0, 1, 2], silla: [-2, -1, -0.4, 0.4, 1, 2] }
const levels = (id: ObjectiveId, heights: number[], scale: Scale) => heights.flatMap((c) => levelCurve(id, c, 5)).map((points) => pathOf(points, scale)).join("")
const onCircle = (t: number): Vec => [Math.cos(t), Math.sin(t)]
const plus = (p: Vec, v: Vec, size: number): Vec => [p[0] + v[0] * size, p[1] + v[1] * size]

// Un punto que da la vuelta a la circunferencia: los dos gradientes y la altura de f por el camino.
export function CircleWalk() {
  const [id, setId] = useState<ObjectiveId>("suma")
  const [raw, setRaw] = useState(0.15)
  const { f, gradient } = OBJECTIVES[id]
  const stops = id === "suma" ? [Math.PI / 4, (5 * Math.PI) / 4] : [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2, TURN]
  const t = stops.find((stop) => Math.abs(stop - raw) < 0.03) ?? raw
  const at = onCircle(t)
  const { lambda, along } = splitGradient(gradient(at), [2 * at[0], 2 * at[1]])
  const push = Math.hypot(...along)
  const top = id === "suma" ? 1.75 : 1.3
  const still = push < 1e-9
  return (
    <AnimationFrame title="Un paseo por la circunferencia">
      <Choices label="Función que se quiere hacer grande" options={GOALS} value={id} onChange={setId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Plot x={WHERE} y={WHERE} ratio={1} max={440} xName="x" yName="y" label={`Punto (${format(at[0])}; ${format(at[1])}), f vale ${format(f(at))}`}>
          {(scale) => (
            <>
              <path d={levels(id, LEVELS[id], scale)} fill="none" className="stroke-orange-500/35" />
              <path d={levels(id, [f(at)], scale)} fill="none" strokeWidth={2} strokeDasharray="6 4" className="stroke-orange-500" />
              <circle cx={scale.px(0)} cy={scale.py(0)} r={scale.px(1) - scale.px(0)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
              <Arrow scale={scale} from={at} to={plus(at, at, 0.8)} className="stroke-blue-600 dark:stroke-blue-400" />
              <Arrow scale={scale} from={at} to={plus(at, gradient(at), 0.45)} className="stroke-orange-600 dark:stroke-orange-400" />
              <Arrow scale={scale} from={at} to={plus(at, along, 0.45)} width={4} className="stroke-emerald-600 dark:stroke-emerald-400" />
              <DragPoint scale={scale} at={at} within={{ x: WHERE, y: WHERE }} label="Punto de la circunferencia" className="fill-foreground" onMove={([x, y]) => setRaw((Math.atan2(y, x) + TURN) % TURN)} />
            </>
          )}
        </Plot>
        <Plot x={[-0.2, TURN + 0.2]} y={[-top, top]} ratio={1} max={440} yName="f" label={`Altura de f al dar la vuelta; ahora ${format(f(at))}`}>
          {(scale) => (
            <>
              <path d={pathOf(sample((s) => f(onCircle(s)), [0, TURN]), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
              <path d={pathOf([-1.1, 1.1].map((s) => ({ x: t + s, y: f(at) + s * (along[1] * at[0] - along[0] * at[1]) })), scale)} fill="none" strokeWidth={2.5} strokeLinecap="round" className="stroke-emerald-600 dark:stroke-emerald-400" />
              {["90°", "180°", "270°"].map((text, i) => <text key={text} x={scale.px(((i + 1) * Math.PI) / 2)} y={scale.height - 7} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{text}</text>)}
              <Handle scale={scale} x={t} y={f(at)} value={t} range={[0, TURN]} step={0.05} label="Ángulo" className="fill-foreground" onMove={setRaw} />
            </>
          )}
        </Plot>
      </div>
      <Readout items={[{ label: "f en el punto:", value: format(f(at)), tone: "moving" }, { label: "Lo que empuja por la curva:", value: format(push), tone: still ? "bad" : "ok" }, { label: "λ:", value: still ? format(lambda) : "no hay", tone: "exact" }]} />
      <StepNotes
        index={still ? 1 : 0}
        steps={[
          { title: "Aún puedes mejorar", note: "La flecha verde es la parte de ∇f (naranja) que va por la curva. Si la sigues, f sube. En la otra gráfica, es la pendiente." },
          { title: "Ya no hay flecha verde", note: "Todo ∇f va en la dirección de ∇g (azul), que se sale de la curva. Moverse un poco no cambia nada: es un candidato a extremo." },
        ]}
      />
    </AnimationFrame>
  )
}

const TOUCH_VIEW: Record<ObjectiveId, { view: { x: Range; y: Range }; span: Range; text: string; others: number[] }> = {
  suma: { view: { x: [-1.7, 2.3], y: [-1.7, 2.3] }, span: [0, 2], text: "x + y en la circunferencia", others: [-1, 0, 1, 2] },
  silla: { view: { x: [-0.6, 4.4], y: [-1.9, 3.1] }, span: [0.4, 5], text: "x² − y² en una recta", others: [0.5, 1.5, 3, 5] },
}
// Se sube la altura c hasta que la curva de nivel deja de tocar la restricción.
export function TouchingLevel() {
  const [id, setId] = useState<ObjectiveId>("suma")
  const [heights, setHeights] = useState<Record<ObjectiveId, number>>({ suma: 0.5, silla: 1 })
  const { best, at, gradientG, common } = TOUCH[id]
  const { view, span, others } = TOUCH_VIEW[id]
  const c = Math.abs(heights[id] - best) < 0.025 ? best : heights[id]
  const meet = common(c)
  return (
    <AnimationFrame title="Sube la curva de nivel hasta que ya no llegue">
      <Choices<ObjectiveId> label="Problema" options={(["suma", "silla"] as const).map((value) => ({ value, text: TOUCH_VIEW[value].text }))} value={id} onChange={setId} />
      <div className="mx-auto w-full max-w-md">
        <Plot x={view.x} y={view.y} ratio={1} max={460} xName="x" yName="y" label={`La curva de nivel ${format(c)} y la restricción tienen ${meet.length} puntos en común`}>
          {(scale) => (
            <>
              <path d={levels(id, others, scale)} fill="none" className="stroke-orange-500/30" />
              {id === "suma" ? (
                <circle cx={scale.px(0)} cy={scale.py(0)} r={scale.px(1) - scale.px(0)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
              ) : (
                <path d={pathOf([-1, 5].map((x) => ({ x, y: 2 * x - 3 })), scale)} strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
              )}
              <path d={levels(id, [c], scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
              {meet.length === 1 && <Arrow scale={scale} from={at} to={plus(at, gradientG, 0.42)} width={5} className="stroke-blue-600 dark:stroke-blue-400" />}
              {meet.length === 1 && <Arrow scale={scale} from={at} to={plus(at, OBJECTIVES[id].gradient(at), 0.32)} className="stroke-orange-600 dark:stroke-orange-400" />}
              {meet.map(([x, y], i) => <circle key={i} cx={scale.px(x)} cy={scale.py(y)} r={6} strokeWidth={2} className={`stroke-background ${meet.length === 1 ? "fill-emerald-600" : "fill-foreground"}`} />)}
            </>
          )}
        </Plot>
      </div>
      <Slider label={`Altura c = ${format(c)}`} value={c} range={span} step={0.01} onChange={(value) => setHeights({ ...heights, [id]: value })} />
      <Readout items={[{ label: "Puntos en común:", value: meet.length, tone: meet.length === 1 ? "ok" : meet.length ? "moving" : "bad" }]} />
      <StepNotes
        index={2 - meet.length}
        steps={[
          { title: "Se cruzan: todavía cabe más", note: "Si la curva de nivel atraviesa la restricción, a un lado de ese cruce f vale más. Este no es el máximo." },
          { title: "Se tocan sin cruzarse: el máximo", note: "Es la última altura que alcanza la restricción. Las dos curvas tienen la misma tangente, así que sus gradientes van en la misma dirección." },
          { title: "Demasiado alto", note: "Ningún punto de la restricción llega a esta altura." },
        ]}
      />
    </AnimationFrame>
  )
}

const CURVES = {
  cubica: { text: "y = x³", h: (x: number) => x ** 3, slope: (x: number) => 3 * x * x },
  parabola: { text: "y = x²", h: (x: number) => x * x, slope: (x: number) => 2 * x },
}
type CurveId = keyof typeof CURVES
const SIDE: Range = [-1.35, 1.35]
// f(x, y) = y sobre dos curvas: en las dos los gradientes se alinean en el origen, y solo en una hay extremo.
export function FalseCandidate() {
  const [id, setId] = useState<CurveId>("cubica")
  const [raw, setRaw] = useState(-0.7)
  const { h, slope } = CURVES[id]
  const x = Math.abs(raw) < 0.035 ? 0 : raw
  const at: Vec = [x, h(x)]
  const higher = (side: number) => sample((s) => ((h(s) - at[1]) * side > 1e-6 ? h(s) : NaN), SIDE, 400)
  return (
    <AnimationFrame title="Los gradientes se alinean, ¿hay extremo?">
      <Choices<CurveId> label="Restricción" options={(["cubica", "parabola"] as const).map((value) => ({ value, text: CURVES[value].text }))} value={id} onChange={setId} />
      <div className="mx-auto w-full max-w-md">
        <Plot x={SIDE} y={SIDE} ratio={1} max={440} xName="x" yName="f = y" label={`Punto (${format(at[0])}; ${format(at[1])}) de la curva ${CURVES[id].text}`}>
          {(scale) => (
            <>
              <line x1={0} x2={scale.width} y1={scale.py(at[1])} y2={scale.py(at[1])} strokeWidth={2} strokeDasharray="6 4" className="stroke-orange-500" />
              <path d={pathOf(higher(1), scale)} fill="none" strokeWidth={4} className="stroke-emerald-500" />
              <path d={pathOf(higher(-1), scale)} fill="none" strokeWidth={4} className="stroke-red-500" />
              <Arrow scale={scale} from={at} to={plus(at, [-slope(x), 1], 0.55 / Math.hypot(slope(x), 1))} width={5} className="stroke-blue-600 dark:stroke-blue-400" />
              <Arrow scale={scale} from={at} to={plus(at, [0, 1], 0.4)} className="stroke-orange-600 dark:stroke-orange-400" />
              <Handle scale={scale} x={x} y={at[1]} value={x} range={[-1.05, 1.05]} label="Punto de la curva" className="fill-foreground" onMove={setRaw} />
            </>
          )}
        </Plot>
      </div>
      <StepNotes
        index={x !== 0 ? 0 : id === "cubica" ? 1 : 2}
        steps={[
          { title: "Lleva el punto al origen", note: "En verde, la parte de la curva donde f vale más que en tu punto. En rojo, donde vale menos. Las flechas son ∇f (naranja) y ∇g (azul)." },
          { title: "Alineados, y no es extremo", note: "Los gradientes coinciden, pero a un lado f sube y al otro baja. Lagrange da candidatos, no respuestas." },
          { title: "Alineados, y es un mínimo", note: "Aquí todo lo de alrededor está en verde: ningún punto de la curva baja de 0." },
        ]}
      />
    </AnimationFrame>
  )
}
