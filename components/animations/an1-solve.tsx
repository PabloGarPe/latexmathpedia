"use client"

import { useState } from "react"
import { cell, CROSSINGS, heading, heightsAt, MAPS, solveY, widestX, type CrossId, type MapId, type Vec } from "@/lib/animations/analysis1"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, format, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock, type Range, type Scale } from "./plot"

const VIEW: Range = [-1.65, 1.65]
const arc = (from: number, to: number) => Array.from({ length: 61 }, (_, i) => { const [x, y] = heading(from + ((to - from) * i) / 60); return { x, y } })
const box = (scale: Scale, x: Vec, y: Vec) => ({ x: scale.px(x[0]), y: scale.py(y[1]), width: Math.max(scale.px(x[1]) - scale.px(x[0]), 0), height: Math.max(scale.py(y[0]) - scale.py(y[1]), 0) })
// Un punto que recorre la circunferencia con su ventana: el trozo en que cada x tiene una sola y.
export function CircleWindow() {
  const [raw, setRaw] = useState(53)
  const [h, setH] = useState(0.35)
  const degrees = [0, 90, 180, 270, 360].find((stop) => Math.abs(stop - raw) < 3) ?? raw
  const [a, b] = heading(degrees)
  const wide = widestX([a, b], h)
  const edge = b === 0
  const works = wide > 0
  // La ventana que no vale: tan ancha como el trozo de curva que asoma en la franja.
  const bulge = 1 - Math.sqrt(1 - h * h)
  const attempt = Math.max(bulge, 0.015)
  return (
    <AnimationFrame title="Recorre la circunferencia con una ventana">
      <div className="mx-auto w-full max-w-md">
        <Plot x={VIEW} y={VIEW} ratio={1} max={460} xName="x" yName="y" label={`Punto (${format(a)}; ${format(b)}); ${works ? `la ventana mide ${format(2 * wide)} de ancho` : "no hay ventana"}`}>
          {(scale) => (
            <>
              <rect {...box(scale, VIEW, [b - h, b + h])} className="fill-foreground/5" />
              {works ? (
                <rect {...box(scale, [a - wide, a + wide], [b - h, b + h])} strokeWidth={2} className="fill-emerald-500/20 stroke-emerald-600 dark:stroke-emerald-400" />
              ) : (
                <rect {...box(scale, [a - attempt, a + attempt], [b - h, b + h])} strokeWidth={2} strokeDasharray="5 4" className="fill-red-500/15 stroke-red-500" />
              )}
              <path d={pathOf(arc(0, 360), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
              {works && <path d={pathOf(sample((x) => Math.sign(b) * Math.sqrt(Math.max(1 - x * x, 0)), [a - wide, a + wide], 60), scale)} fill="none" strokeWidth={5} className="stroke-emerald-600 dark:stroke-emerald-400" />}
              {edge &&
                [-1, 1].map((side) => {
                  const hits = heightsAt(a + (side * bulge) / 2, b, h)
                  return (
                    <text key={side} x={scale.px(a + side * attempt) + side * 10} y={scale.py(0) - 8} textAnchor={side < 0 ? "end" : "start"} fontSize={13} className="fill-red-700 font-semibold dark:fill-red-400">{hits ? `${hits} alturas` : "0"}</text>
                  )
                })}
              <DragPoint scale={scale} at={[a, b]} within={{ x: VIEW, y: VIEW }} label="Punto de la circunferencia" className="fill-foreground" onMove={([x, y]) => setRaw(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360)} />
            </>
          )}
        </Plot>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label={`Vuelta: ${Math.round(degrees)}°`} value={degrees} range={[0, 360]} step={1} onChange={setRaw} />
        <Slider label={`Alto de la ventana: ${format(2 * h)}`} value={h} range={[0.05, 0.6]} step={0.01} onChange={setH} />
      </div>
      <Readout items={[{ label: "Ancho que vale:", value: works ? format(2 * wide) : "ninguno", tone: works ? "ok" : "bad" }, { label: "∂F/∂y = 2y =", value: format(2 * b), tone: edge ? "bad" : "exact" }]} />
      <StepNotes
        index={edge ? 2 : works ? 0 : 1}
        steps={[
          { title: "Dentro de la ventana, y es función de x", note: "Lo verde es la gráfica de una función: cada x tiene una sola y. Fuera da igual lo que pase. Lleva el punto hacia los lados." },
          { title: "Demasiado alta: se cuela la otra rama", note: "Cada x tiene dos alturas dentro. Baja la ventana y volverá a valer: el teorema promete que hay alguna, no que sirvan todas." },
          { title: "Aquí no hay ventana que valga", note: "A un lado cada x tiene dos alturas y al otro ninguna, por pequeña que la hagas. Es justo donde ∂F/∂y se anula." },
        ]}
      />
    </AnimationFrame>
  )
}

const CROSS_TEXT: Record<CrossId, string> = { circulo: "x² + y² − 1 = 0", quinto: "y⁵ + y − x = 0" }
const FRAME: Record<CrossId, { x: Range; y: Range; height: Range; start: number }> = {
  circulo: { x: [-0.1, 1.45], y: [-0.05, 1.5], height: [-1, 2.2], start: 0.6 },
  quinto: { x: [-2.6, 2.6], y: [-1.6, 1.6], height: [-7, 7], start: 1.3 },
}
// Por qué hay una y para cada x: al subir por la vertical, F pasa de negativa a positiva una sola vez.
export function CrossOnce() {
  const [id, setId] = useState<CrossId>("circulo")
  const [x, setX] = useState(FRAME.circulo.start)
  const { F, Fx, Fy, x: across, y: band } = CROSSINGS[id]
  const frame = FRAME[id]
  const y = solveY(id, x)
  const inside = id === "circulo" ? arc(0, 360) : [...sample((t) => t, frame.y, 120).map(({ x: t }) => ({ x: t ** 5 + t, y: t })), { x: 99, y: frame.y[0] }]
  const curve = id === "circulo" ? inside : inside.slice(0, -1)
  const ends = band.map((value) => ({ value, F: F(x, value) }))
  return (
    <AnimationFrame title="Sube por la vertical y mira el signo de F">
      <Choices<CrossId> label="Ecuación" options={(["circulo", "quinto"] as const).map((value) => ({ value, text: CROSS_TEXT[value] }))} value={id} onChange={(value) => { setId(value); setX(FRAME[value].start) }} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Plot x={frame.x} y={frame.y} ratio={0.9} min={100} max={420} xName="x" yName="y" label={`Con x = ${format(x)}, ${y === null ? "F no se anula en la franja" : `F se anula en y = ${format(y)}`}`}>
          {(scale) => (
            <>
              <rect x={0} y={0} width={scale.width} height={scale.height} className="fill-blue-500/15" />
              <path d={`${pathOf(inside, scale)}Z`} className="fill-background" />
              <path d={`${pathOf(inside, scale)}Z`} className="fill-orange-500/25" />
              <path d={pathOf(curve, scale)} fill="none" strokeWidth={2.5} className="stroke-foreground/70" />
              <path d={band.map((value) => `M0 ${scale.py(value).toFixed(1)}H${scale.width}`).join("")} strokeDasharray="5 4" className="stroke-foreground/50" />
              <line x1={scale.px(x)} x2={scale.px(x)} y1={scale.py(band[0])} y2={scale.py(band[1])} strokeWidth={3} className="stroke-foreground" />
              {ends.map((end) => <circle key={end.value} cx={scale.px(x)} cy={scale.py(end.value)} r={6} strokeWidth={2} className={`stroke-background ${end.F < 0 ? "fill-orange-500" : "fill-blue-600"}`} />)}
              {y !== null && <circle cx={scale.px(x)} cy={scale.py(y)} r={7} strokeWidth={2} className="fill-emerald-600 stroke-background" />}
              <text x={10} y={scale.height - 10} fontSize={13} className="fill-orange-700 font-medium dark:fill-orange-300">{id === "circulo" ? "F < 0" : ""}</text>
              <text x={scale.width - 10} y={scale.height - 10} textAnchor="end" fontSize={13} className="fill-orange-700 font-medium dark:fill-orange-300">{id === "circulo" ? "" : "F < 0"}</text>
              <text x={id === "circulo" ? scale.width - 10 : 10} y={18} textAnchor={id === "circulo" ? "end" : "start"} fontSize={13} className="fill-blue-700 font-medium dark:fill-blue-300">F &gt; 0</text>
            </>
          )}
        </Plot>
        <Plot x={[band[0] - 0.08 * (band[1] - band[0]), band[1] + 0.08 * (band[1] - band[0])]} y={frame.height} ratio={0.9} min={100} max={420} xName="y" yName="F" label={`F a lo largo de la vertical: de ${format(ends[0].F)} a ${format(ends[1].F)}`}>
          {(scale) => (
            <>
              <path d={pathOf(sample((t) => (F(x, t) <= 0 ? F(x, t) : NaN), band as Range, 200), scale)} fill="none" strokeWidth={3} className="stroke-orange-500" />
              <path d={pathOf(sample((t) => (F(x, t) >= 0 ? F(x, t) : NaN), band as Range, 200), scale)} fill="none" strokeWidth={3} className="stroke-blue-600 dark:stroke-blue-400" />
              {ends.map((end) => <circle key={end.value} cx={scale.px(end.value)} cy={scale.py(end.F)} r={6} strokeWidth={2} className={`stroke-background ${end.F < 0 ? "fill-orange-500" : "fill-blue-600"}`} />)}
              {y !== null && <circle cx={scale.px(y)} cy={scale.py(0)} r={7} strokeWidth={2} className="fill-emerald-600 stroke-background" />}
            </>
          )}
        </Plot>
      </div>
      <Slider label={`x = ${format(x)}`} value={x} range={across as Range} step={0.01} onChange={setX} />
      <Readout items={[{ label: "y =", value: y === null ? "no hay" : format(y), tone: y === null ? "bad" : "ok" }, { label: "Pendiente:", value: y === null ? "no hay" : format(-Fx(x, y) / Fy(x, y)), tone: "exact" }]} />
      <StepNotes
        index={y === null ? 1 : id === "circulo" ? 0 : 2}
        steps={[
          { title: "Abajo negativa, arriba positiva", note: "Como F solo crece al subir, tiene que pasar por 0, y una sola vez. Ese cruce es la y que toca a tu x." },
          { title: "Te has pasado de ancho", note: "En el borde de abajo F ya es positiva, así que no hay cruce. La x tiene que quedarse cerca de la del punto de partida." },
          { title: "Aquí no hay fórmula para y", note: "No se puede despejar con sumas, productos y raíces. Pero F siempre crece al subir, así que la y existe, es única y hasta sabes su pendiente." },
        ]}
      />
    </AnimationFrame>
  )
}

const SIDE: Record<MapId, number> = { pliegue: 0.3, vuelta: 0.7 }
const WORLD: Record<MapId, { text: string; from: Range; to: Range; start: Vec; lines: [number, number] }> = {
  pliegue: { text: "Doblar", from: [-1.75, 1.75], to: [-1.95, 1.95], start: [0.4, 0.75], lines: [8, 8] },
  vuelta: { text: "Enrollar", from: [-4.3, 4.3], to: [-4.1, 4.1], start: [0.55, 2.7], lines: [6, 24] },
}
const steps = (count: number, [from, to]: Vec) => Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count)
// Una cuadrícula que se deforma. El jacobiano dice cuánto crece cada cuadrado, y si se anula, la hoja se pliega.
export function FoldedGrid() {
  const [id, setId] = useState<MapId>("pliegue")
  const [points, setPoints] = useState<Record<MapId, Vec>>({ pliegue: WORLD.pliegue.start, vuelta: WORLD.vuelta.start })
  const clock = useClock(1, 3.5, 1)
  const map = MAPS[id]
  const world = WORLD[id]
  const [x, rawY] = points[id]
  const y = id === "pliegue" && Math.abs(rawY) < 0.06 ? 0 : rawY
  const t = clock.t
  const bend = (p: number, q: number): Vec => { const [u, v] = map.F(p, q); return [p + (u - p) * t, q + (v - q) * t] }
  const det = map.det(x, y)
  const broken = det === 0
  const twin = map.twin(x, y)
  const seen = twin[0] >= map.x[0] && twin[0] <= map.x[1] && twin[1] >= map.y[0] && twin[1] <= map.y[1]
  const lines = [
    ...steps(world.lines[0], map.x).flatMap((p) => [-1, 1].map((side) => ({ side, points: steps(40, [0, side > 0 ? map.y[1] : map.y[0]]).map((q): Vec => [p, q]) }))),
    ...steps(world.lines[1], map.y).map((q) => ({ side: Math.sign(q) || 1, points: steps(16, map.x).map((p): Vec => [p, q]) })),
  ].sort((p, q) => p.side - q.side)
  const paint = (scale: Scale, move: (p: number, q: number) => Vec) => {
    const draw = (list: Vec[]) => pathOf(list.map(([p, q]) => { const [u, v] = move(p, q); return { x: u, y: v } }), scale)
    const spot = move(x, y)
    const other = move(...twin)
    return (
      <>
        {lines.map(({ side, points: list }, i) => <path key={i} d={draw(list)} fill="none" strokeWidth={1.25} className={side > 0 ? "stroke-blue-500/60" : "stroke-orange-500/60"} />)}
        <path d={`${draw(cell([x, y], SIDE[id]))}Z`} strokeWidth={2} className={broken ? "fill-red-500/30 stroke-red-500" : "fill-emerald-500/40 stroke-emerald-600 dark:stroke-emerald-400"} />
        {seen && !broken && <circle cx={scale.px(other[0])} cy={scale.py(other[1])} r={9} fill="none" strokeWidth={2.5} className="stroke-foreground" />}
        <circle cx={scale.px(spot[0])} cy={scale.py(spot[1])} r={5} strokeWidth={2} className="fill-foreground stroke-background" />
      </>
    )
  }
  return (
    <AnimationFrame title="Deforma la hoja y busca puntos repetidos">
      <Choices<MapId> label="Transformación" options={(["pliegue", "vuelta"] as const).map((value) => ({ value, text: WORLD[value].text }))} value={id} onChange={setId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Plot x={world.from} y={world.from} axes={false} ratio={1} min={100} max={420} label={`La hoja sin deformar, con un cuadrado en (${format(x)}; ${format(y)})`}>
          {(scale) => (
            <>
              {!broken && <circle cx={scale.px(x)} cy={scale.py(y)} r={scale.px(map.safe(x, y)) - scale.px(0)} strokeDasharray="5 4" strokeWidth={1.5} className="fill-emerald-500/10 stroke-emerald-600 dark:stroke-emerald-400" />}
              {paint(scale, (p, q) => [p, q])}
              <DragPoint scale={scale} at={[x, y]} within={{ x: map.x, y: map.y }} label="El cuadrado" className="fill-foreground" onMove={(point) => setPoints({ ...points, [id]: point })} />
            </>
          )}
        </Plot>
        <Plot x={world.to} y={world.to} axes={false} ratio={1} min={100} max={420} label="La hoja deformada">
          {(scale) => paint(scale, bend)}
        </Plot>
      </div>
      <TimeControl clock={clock} play="Deformar" label={() => (t < 0.01 ? "Sin deformar" : t > 0.99 ? "Deformada" : "Deformando")} />
      <Readout items={[{ label: "Jacobiano:", value: format(det), tone: broken ? "bad" : "ok" }, { label: "El área se multiplica por", value: format(Math.abs(det)), tone: broken ? "bad" : "moving" }]} />
      <StepNotes
        index={id === "vuelta" ? 2 : broken ? 1 : 0}
        steps={[
          { title: "Lejos del doblez, hay vuelta atrás", note: "El aro es el otro punto que cae en el mismo sitio. En el círculo a rayas no se repite ninguno, así que ahí la función tiene inversa." },
          { title: "En el doblez no hay círculo que valga", note: "El cuadrado se ha aplastado y su área es 0. A cada lado del pliegue hay parejas que caen juntas, tan cerca como quieras." },
          { title: "Nunca se anula, y aun así se repite", note: "El jacobiano es positivo en todas partes, pero al dar una vuelta entera vuelves al mismo sitio (el aro). El teorema solo promete inversa cerca de cada punto." },
        ]}
      />
    </AnimationFrame>
  )
}
