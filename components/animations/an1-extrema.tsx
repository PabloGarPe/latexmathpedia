"use client"

import { useMemo, useState } from "react"
import { curvature, eigen, heading, landing, quadratic, quadraticLevel, roll, shapeOf, VALLEYS, type Hessian, type ShapeId, type ValleyId, type Vec } from "@/lib/animations/analysis1"
import { zeroSet } from "@/lib/tools/ode/phase"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { bySign, Scene } from "./an1-surface"
import { Choices, ease, format, mix, pathOf, Plot, Readout, sample, Slider, TimeControl, useAnimation, useClock, type Range } from "./plot"

const PRESETS: { id: ShapeId; text: string; form: Hessian }[] = [
  { id: "cuenco", text: "Cuenco", form: { a: 0.8, b: 0, c: 0.6 } },
  { id: "cumbre", text: "Cumbre", form: { a: -0.8, b: 0, c: -0.6 } },
  { id: "silla", text: "Silla", form: { a: 0.9, b: 0, c: -0.9 } },
  { id: "canal", text: "Canal", form: { a: 0.8, b: 0.4, c: 0.2 } },
]
const SHAPES: ShapeId[] = ["cuenco", "cumbre", "silla", "canal", "lomo", "llano"]
const COEFFICIENTS: { key: keyof Hessian; text: string }[] = [{ key: "a", text: "a" }, { key: "b", text: "b" }, { key: "c", text: "c" }]
const signTone = (value: number) => (Math.abs(value) < 1e-9 ? "neutral" : value > 0 ? "exact" : "moving")
// La forma cuadrática con sus tres coeficientes: de un cuenco a una silla pasando por el canal.
export function QuadraticShape() {
  const [form, setForm] = useState<Hessian>(PRESETS[0].form)
  const { run, stop } = useAnimation()
  const { high, low } = eigen(form)
  const shape = shapeOf(form)
  const go = (goal: Hessian) => run(900, (t) => {
    if (t >= 1) return setForm(goal)
    const [a, b, c] = mix([form.a, form.b, form.c], [goal.a, goal.b, goal.c], ease(t))
    setForm({ a, b, c })
  })
  return (
    <AnimationFrame title="a·x² + 2b·xy + c·y²">
      <Choices<ShapeId | ""> label="Forma" options={PRESETS.map(({ id, text }) => ({ value: id, text }))} value={shape} onChange={(value) => go(PRESETS.find((preset) => preset.id === value)!.form)} />
      <Scene label={`Forma con valores propios ${format(high)} y ${format(low)}: ${shape}`} sheets={[{ f: (x, y) => quadratic(form, x, y), paint: bySign }]} dots={[[0, 0, 0]]} tall={0.65} y={[-0.92, 0.98]} />
      <div className="grid grid-cols-3 gap-3">
        {COEFFICIENTS.map(({ key, text }) => <Slider key={key} label={`${text} = ${format(form[key], 1)}`} value={form[key]} range={[-1, 1]} step={0.1} onChange={(value) => { stop(); setForm({ ...form, [key]: value }) }} />)}
      </div>
      <Readout items={[{ label: "λ₁ =", value: format(high), tone: signTone(high) }, { label: "λ₂ =", value: format(low), tone: signTone(low) }]} />
      <StepNotes
        index={SHAPES.indexOf(shape)}
        steps={[
          { title: "Definida positiva: un cuenco", note: "Todo lo de alrededor está más alto (azul). Los dos valores propios son positivos y el punto es un mínimo." },
          { title: "Definida negativa: una cumbre", note: "Todo lo de alrededor está más bajo (naranja). Los dos valores propios son negativos y el punto es un máximo." },
          { title: "Indefinida: una silla", note: "En unas direcciones sube y en otras baja. Un valor propio de cada signo: ni máximo ni mínimo." },
          { title: "Semidefinida: un canal", note: "Hay una dirección en la que no pasa nada: un valor propio es 0. Es la frontera entre el cuenco y la silla." },
          { title: "Semidefinida negativa: un lomo", note: "El canal al revés, con un valor propio 0. Es la frontera entre la cumbre y la silla." },
          { title: "Nada de nada", note: "Con los tres coeficientes a 0 la hessiana no dice nada del punto." },
        ]}
      />
    </AnimationFrame>
  )
}

type BendId = "redondo" | "estrecho" | "silla"
const BENDS: Record<BendId, { text: string; form: Hessian; start: number }> = {
  redondo: { text: "x³ − 3xeʸ + e³ʸ", form: { a: 6, b: -3, c: 6 }, start: 20 },
  estrecho: { text: "(x² − 1)² + (eʸ − x²)²", form: { a: 16, b: -4, c: 2 }, start: 40 },
  silla: { text: "x² + 4xy + y²", form: { a: 2, b: 4, c: 2 }, start: 100 },
}
const UNIT: Range = [-1, 1]
// Se gira un corte por un punto crítico: la curvatura mayor y la menor están en las direcciones propias.
export function CurvatureCompass() {
  const [id, setId] = useState<BendId>("redondo")
  const clock = useClock(180, 6, BENDS.redondo.start)
  const { form } = BENDS[id]
  const { high, low, angle } = eigen(form)
  const other = (angle + 90) % 180
  const degrees = [angle, other].find((stop) => Math.min(Math.abs(stop - clock.t), Math.abs(stop + 180 - clock.t), Math.abs(stop - 180 - clock.t)) < 2) ?? clock.t
  const [u, v] = heading(degrees)
  const bend = curvature(form, degrees)
  const [most, least] = [degrees === angle, degrees === other]
  const parabola = (value: number, scale: Parameters<typeof pathOf>[1]) => pathOf(sample((t) => (value * t * t) / 2, UNIT, 60), scale)
  const reach = high / 2
  const heights = [0.1, 0.3, 0.6].map((part) => part * reach)
  const levels = low > 0 ? heights : [...heights, ...[0.3, 1, 2].map((part) => (part * low) / 2)]
  return (
    <AnimationFrame title="Gira el corte y mira cuánto se curva">
      <Choices<BendId> label="Función" options={(Object.keys(BENDS) as BendId[]).map((value) => ({ value, text: BENDS[value].text }))} value={id} onChange={(value) => { setId(value); clock.set(BENDS[value].start) }} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Plot x={UNIT} y={UNIT} axes={false} ratio={1} min={100} max={400} label={`Curvas de nivel desde arriba y un corte a ${Math.round(degrees)} grados`}>
          {(scale) => (
            <>
              {levels.flatMap((height) => quadraticLevel(form, height, 2).map((points, i) => <path key={`${height}-${i}`} d={pathOf(points, scale)} fill="none" strokeWidth={1.5} className={height > 0 ? "stroke-blue-500/60" : "stroke-orange-500/60"} />))}
              {[angle, other].map((turn) => { const [p, q] = heading(turn); return <line key={turn} x1={scale.px(-2 * p)} x2={scale.px(2 * p)} y1={scale.py(-2 * q)} y2={scale.py(2 * q)} strokeDasharray="4 5" className="stroke-foreground/40" /> })}
              <line x1={scale.px(-0.92 * u)} x2={scale.px(0.92 * u)} y1={scale.py(-0.92 * v)} y2={scale.py(0.92 * v)} strokeWidth={4} strokeLinecap="round" className={most || least ? "stroke-emerald-600 dark:stroke-emerald-400" : "stroke-foreground"} />
              <circle cx={scale.px(0)} cy={scale.py(0)} r={5} strokeWidth={2} className="fill-foreground stroke-background" />
            </>
          )}
        </Plot>
        <Plot x={UNIT} y={low > 0 ? [-0.12 * reach, 1.05 * reach] : [0.7 * low, 1.05 * reach]} ratio={1} min={100} max={400} label={`El corte es una parábola de curvatura ${format(bend, 1)}`}>
          {(scale) => (
            <>
              <path d={`${parabola(high, scale)}${parabola(low, scale)}`} fill="none" strokeWidth={1.5} strokeDasharray="5 4" className="stroke-foreground/50" />
              <path d={parabola(bend, scale)} fill="none" strokeWidth={4} strokeLinecap="round" className={most || least ? "stroke-emerald-600 dark:stroke-emerald-400" : "stroke-foreground"} />
              <circle cx={scale.px(0)} cy={scale.py(0)} r={5} strokeWidth={2} className="fill-foreground stroke-background" />
            </>
          )}
        </Plot>
      </div>
      <TimeControl clock={clock} play="Girar" label={() => `Dirección: ${Math.round(degrees)}°`} />
      <Readout items={[{ label: "Curvatura del corte:", value: format(bend), tone: most || least ? "ok" : signTone(bend) }, { label: "Mayor:", value: format(high) }, { label: "Menor:", value: format(low) }]} />
      <StepNotes
        index={most ? 1 : least ? (low > 0 ? 2 : 3) : 0}
        steps={[
          { title: "Cada corte es una parábola", note: "Primero, el punto visto desde arriba; al lado, o debajo, el corte. A rayas, la parábola más cerrada y la más abierta que vas a encontrar." },
          { title: "La dirección que más se curva", note: "Es una dirección propia de la hessiana y su curvatura es el valor propio mayor. Aquí las curvas de nivel están más juntas." },
          { title: "La que menos se curva, en ángulo recto", note: "Es la otra dirección propia. Si hasta esta sube, suben todas: por eso basta con mirar el signo de los valores propios." },
          { title: "La que más baja, en ángulo recto", note: "Es la otra dirección propia, con valor propio negativo. Por un lado subes y por el otro bajas: una silla." },
        ]}
      />
    </AnimationFrame>
  )
}

const VIEW: { x: Range; y: Range } = { x: [-2.1, 2.1], y: [-1.75, 1.05] }
const TERRAIN: Record<ValleyId, { text: string; heights: number[] }> = {
  puerto: { text: "Dos valles y un puerto", heights: [0.1, 0.4, 1, 1.8, 3, 5, 8] },
  sinpuerto: { text: "Dos valles sin puerto", heights: [0.05, 0.15, 0.4, 0.75, 1, 1.6, 3, 6] },
  escape: { text: "Un valle con escape", heights: [-0.9, -0.5, 0, 0.7, 1.8, 4, -2, -4, -7] },
}
const VALLEY_IDS = Object.keys(TERRAIN) as ValleyId[]
const STARTS: Vec[] = Array.from({ length: 9 }, (_, i) => i).flatMap((i) => Array.from({ length: 6 }, (_, j): Vec => [-1.85 + i * 0.45 + (j % 2) * 0.12, -1.5 + j * 0.46]))
const FRAMES = 90
const TARGETS = ["fill-blue-600 dark:fill-blue-400", "fill-orange-500"]
// Se sueltan canicas por todo el mapa. El color dice en qué fondo acabarán.
export function RollingBalls() {
  const [id, setId] = useState<ValleyId>("sinpuerto")
  const clock = useClock(1, 6)
  const valley = VALLEYS[id]
  const paths = useMemo(() => STARTS.map((start) => { const path = roll(valley, start, FRAMES); return { path, goal: landing(valley, path) } }), [valley])
  const contours = useMemo(() => TERRAIN[id].heights.map((height) => zeroSet((x, y) => valley.f(x, y) - height, VIEW, 90)), [id, valley])
  const lost = paths.filter(({ goal }) => goal < 0).length
  const place = ({ path }: { path: Vec[] }): Vec => {
    // Al principio va despacio, que es cuando pasa casi todo.
    const now = clock.t ** 1.8 * FRAMES
    const i = Math.min(Math.floor(now), FRAMES - 1)
    const part = now - i
    return [path[i][0] + (path[i + 1][0] - path[i][0]) * part, path[i][1] + (path[i + 1][1] - path[i][1]) * part]
  }
  return (
    <AnimationFrame title="Suelta canicas y mira dónde paran">
      <Choices<ValleyId> label="Terreno" options={VALLEY_IDS.map((value) => ({ value, text: TERRAIN[value].text }))} value={id} onChange={(value) => { setId(value); clock.set(0) }} />
      <Plot x={VIEW.x} y={VIEW.y} axes={false} ratio={2.8 / 4.2} min={100} max={999} label={`${TERRAIN[id].text}: ${valley.minima.map((_, i) => `${paths.filter(({ goal }) => goal === i).length} canicas acaban en el mínimo ${i + 1}`).join(", ")} y ${lost} se escapan`}>
        {(scale) => (
          <>
            {contours.map((segments, i) => <path key={i} d={segments.map(([x1, y1, x2, y2]) => `M${scale.px(x1).toFixed(1)} ${scale.py(y1).toFixed(1)}L${scale.px(x2).toFixed(1)} ${scale.py(y2).toFixed(1)}`).join("")} fill="none" className="stroke-foreground/25" />)}
            {valley.minima.map(([x, y]) => <circle key={x} cx={scale.px(x)} cy={scale.py(y)} r={11} fill="none" strokeWidth={2.5} className="stroke-emerald-600 dark:stroke-emerald-400" />)}
            {valley.saddles.map(([x, y]) => <path key={x} d={`M${scale.px(x) - 6} ${scale.py(y) - 6}l12 12m0 -12l-12 12`} strokeWidth={3} strokeLinecap="round" className="stroke-red-600 dark:stroke-red-400" />)}
            {paths.map((ball, i) => { const [x, y] = place(ball); return <circle key={i} cx={scale.px(x).toFixed(1)} cy={scale.py(y).toFixed(1)} r={4.5} className={ball.goal < 0 ? "fill-red-500" : TARGETS[id === "escape" ? 0 : ball.goal]} /> })}
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Soltar" label={() => (clock.t < 0.01 ? "En la salida" : clock.t > 0.99 ? "Paradas" : "Rodando cuesta abajo")} />
      <StepNotes
        index={VALLEY_IDS.indexOf(id)}
        steps={[
          { title: "Entre los dos valles hay un puerto", note: "Los círculos verdes son los mínimos y la cruz, un punto de silla. Es lo que uno espera: para pasar de un valle a otro hay que cruzar un puerto." },
          { title: "Dos mínimos y ningún otro punto crítico", note: "Es la función de los apuntes, y no hay ni máximo ni silla. El puerto está infinitamente lejos, hacia abajo: siempre se puede cruzar un poco más bajo." },
          { title: "El único punto crítico es un mínimo, y no es global", note: "La otra de los apuntes. Las canicas rojas caen para siempre hacia la izquierda, mucho más abajo que el fondo del valle." },
        ]}
      />
    </AnimationFrame>
  )
}
