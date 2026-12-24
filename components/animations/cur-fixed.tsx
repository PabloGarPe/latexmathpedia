"use client"

import { useMemo, useState } from "react"
import { KEYS, MAP, onPaper, picard, place, press, PRESSES, room, SPAN, still, times, type GuessId, type KeyId, type Placing, type Point } from "@/lib/animations/fixed-points"
import { SHAPES } from "@/lib/animations/world"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, format, pathOf, Plot, sample, Slider, TimeControl, useClock, type Scale } from "./plot"
import { Stats } from "./tec-diode"

const SPAIN = SHAPES.espana.map(onPaper)
const CITIES: { name: string; at: Point }[] = [{ name: "Oviedo", at: onPaper([-5.85, 43.36]) }, { name: "Madrid", at: onPaper([-3.7, 40.42]) }, { name: "Sevilla", at: onPaper([-5.98, 37.39]) }, { name: "Barcelona", at: onPaper([2.17, 41.39]) }, { name: "Valencia", at: onPaper([-0.38, 39.47]) }]
const FRAME: Point[] = [[-MAP[0] / 2, -MAP[1] / 2], [MAP[0] / 2, -MAP[1] / 2], [MAP[0] / 2, MAP[1] / 2], [-MAP[0] / 2, MAP[1] / 2]]
const closed = (points: Point[], { px, py }: Scale) => `${points.map(([x, y], i) => `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join("")}Z`
// Un mapa encima del mismo mapa: siempre hay un punto justo sobre sí mismo.
export function MapOnMap() {
  const [wish, setWish] = useState<Point>([1.4, -1])
  const [scale, setScale] = useState(0.42)
  const [angle, setAngle] = useState(25)
  const [copies, setCopies] = useState(1)
  const limit = room(scale, angle)
  const at = wish.map((value, k) => Math.min(Math.max(value, -limit[k]), limit[k])) as Point
  const placing: Placing = { at, scale, angle }
  const fixed = still(placing)
  const nested = (points: Point[], times: number) => points.map((point) => Array.from({ length: times }).reduce<Point>((p) => place(placing, p), point))
  return (
    <AnimationFrame title="Un mapa encima del mismo mapa">
      <Plot x={[-5.5, 5.5]} y={[-4.45, 4.45]} ratio={8.9 / 11} min={0} max={520} axes={false} label="Mapa de España con una copia más pequeña y girada encima">
        {(view) => (
          <>
            <path d={closed(FRAME, view)} className="fill-blue-500/10 stroke-blue-500/50" />
            <path d={closed(SPAIN, view)} className="fill-blue-500/25 stroke-blue-600 dark:stroke-blue-400" />
            {CITIES.map(({ name, at: [x, y] }) => <g key={name}><circle cx={view.px(x)} cy={view.py(y)} r={3} className="fill-blue-700 dark:fill-blue-300" /><text x={view.px(x)} y={view.py(y) - 6} textAnchor="middle" fontSize={11} className="fill-foreground">{name}</text></g>)}
            {Array.from({ length: copies }, (_, k) => (
              <g key={k}>
                <path d={closed(nested(FRAME, k + 1), view)} className="fill-orange-200 stroke-orange-600 dark:fill-orange-950" fillOpacity={0.85} />
                <path d={closed(nested(SPAIN, k + 1), view)} className="fill-orange-500/40 stroke-orange-600" />
                {k === 0 && CITIES.map(({ name, at }) => { const [[x, y]] = nested([at], 1); return <circle key={name} cx={view.px(x)} cy={view.py(y)} r={2} className="fill-orange-800 dark:fill-orange-200" /> })}
              </g>
            ))}
            <circle cx={view.px(fixed[0])} cy={view.py(fixed[1])} r={7} strokeWidth={2.5} className="fill-emerald-500 stroke-background" />
            {copies === 1 && <DragPoint scale={view} at={at} within={{ x: [-limit[0], limit[0]], y: [-limit[1], limit[1]] }} label="Centro del mapa pequeño" onMove={setWish} />}
          </>
        )}
      </Plot>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label={<>Tamaño: <strong>{Math.round(100 * scale)} %</strong></>} value={scale} range={[0.15, 0.6]} step={0.01} onChange={setScale} />
        <Slider label={<>Giro: <strong>{angle}°</strong></>} value={angle} range={[-180, 180]} step={5} onChange={setAngle} />
      </div>
      <Slider label={<>Mapas, uno dentro de otro: <strong>{copies}</strong></>} value={copies} range={[1, 7]} step={1} onChange={setCopies} />
      <StepNotes
        index={copies > 1 ? 1 : 0}
        steps={[
          { title: "El punto verde es el mismo sitio en los dos", note: "Arrastra el mapa pequeño, gíralo o encógelo. El punto se mueve, pero siempre hay uno, y solo uno." },
          { title: "Repetir lleva hasta él", note: "En el mapa pequeño también está el mapa pequeño, y dentro otro. Todos rodean al mismo punto, y cada vez más de cerca." },
        ]}
      />
    </AnimationFrame>
  )
}

const VERDICTS: Record<KeyId, { title: string; note: string }> = {
  cos: { title: "✓ Se para en 0,739", note: "Es el número que es igual a su coseno. Empieza en otro sitio: acaba en el mismo." },
  raiz: { title: "✓ Se para en 2", note: "Porque la raíz de 2 + 2 es 2. Cada pulsación lo deja unas cuatro veces más cerca." },
  tres: { title: "✗ Da vueltas y no se para", note: "Hay un número quieto, el 1,732, pero esta tecla no acerca a él: lo rodea siempre a la misma distancia." },
}
// Pulsar la misma tecla una y otra vez, con el dibujo de la telaraña.
export function SameKey() {
  const [id, setId] = useState<KeyId>("cos")
  const key = KEYS[id]
  const [start, setStart] = useState<number>(KEYS.cos.start)
  const list = useMemo(() => press(key.f, start), [key, start])
  const clock = useClock(PRESSES, 9)
  const step = Math.floor(clock.t)
  const web = list.slice(0, step + 1).flatMap((x, i) => (i < step ? [{ x, y: i ? x : 0 }, { x, y: list[i + 1] }, { x: list[i + 1], y: list[i + 1] }] : i ? [] : [{ x, y: 0 }]))
  return (
    <AnimationFrame title="La misma tecla, muchas veces">
      <Choices label="Tecla de la calculadora" options={Object.entries(KEYS).map(([id, { text }]) => ({ id: id as KeyId, text }))} value={id} onChange={(next) => { setId(next); setStart(KEYS[next].start); clock.set(0) }} />
      <p className="rounded-lg border bg-background px-4 py-2 text-right font-mono text-2xl tabular-nums" aria-live="polite">{format(list[step], 5)}</p>
      <Plot x={[...key.window]} y={[-0.06 * key.window[1], key.window[1]]} ratio={0.62} label={`La curva ${key.text}, la diagonal y el camino de las pulsaciones`}>
        {(scale) => (
          <>
            <line x1={scale.px(0)} y1={scale.py(0)} x2={scale.px(key.window[1])} y2={scale.py(key.window[1])} strokeDasharray="5 4" className="stroke-foreground/50" />
            <path d={pathOf(sample((x) => (x > 0.02 || id !== "tres" ? key.f(x) : Number.NaN), [...key.window]), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
            <path d={pathOf(web, scale)} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-orange-500" />
            <circle cx={scale.px(list[step])} cy={scale.py(step ? list[step] : 0)} r={6} strokeWidth={2} className="fill-orange-500 stroke-background" />
          </>
        )}
      </Plot>
      <Slider label={<>Empezar en <strong>{format(start, 1)}</strong></>} value={start} range={id === "tres" ? [0.8, 3.6] : [0, key.window[1]]} step={0.1} onChange={(next) => { setStart(next); clock.set(0) }} />
      <TimeControl clock={clock} play="Pulsar" label={() => <>Pulsaciones: <strong>{step}</strong></>} />
      <StepNotes
        index={step < 12 ? 0 : 1 + Object.keys(KEYS).indexOf(id)}
        steps={[
          { title: "Lo que sale vuelve a entrar", note: "La curva da el resultado, y la diagonal lo devuelve abajo para la siguiente pulsación. Donde se cruzan, lo que entra es lo que sale." },
          ...Object.values(VERDICTS),
        ]}
      />
    </AnimationFrame>
  )
}

const ROUNDS = 9
// Lo mismo con curvas: cada vuelta mete la curva en la ecuación y sale otra mejor.
export function CurveByCurve() {
  const [guess, setGuess] = useState<GuessId>("garabato")
  const [round, setRound] = useState(0)
  const curves = useMemo(() => picard(guess, ROUNDS), [guess])
  const points = (curve: number[]) => curve.map((y, i) => ({ x: times[i], y }))
  const off = Math.max(...curves[round].map((y, i) => Math.abs(y - Math.exp(times[i]))))
  return (
    <AnimationFrame title="Y ahora, con curvas enteras">
      <Choices label="Con qué se empieza" options={[{ id: "garabato", text: "Empezar con un garabato" }, { id: "recta", text: "Con una raya" }]} value={guess} onChange={(next) => { setGuess(next); setRound(0) }} />
      <Plot x={SPAN} y={[-1.5, 7.6]} ratio={0.6} label="Curvas que se acercan a la solución" xName="tiempo">
        {(scale) => (
          <>
            <path d={pathOf(points(times.map(Math.exp)), scale)} fill="none" strokeWidth={6} strokeOpacity={0.35} className="stroke-blue-500" />
            {curves.slice(0, round).map((curve, i) => <path key={i} d={pathOf(points(curve), scale)} fill="none" strokeWidth={1.2} strokeOpacity={0.35} className="stroke-orange-500" />)}
            <path d={pathOf(points(curves[round]), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
          </>
        )}
      </Plot>
      <Slider label={<>Vueltas: <strong>{round}</strong></>} value={round} range={[0, ROUNDS]} step={1} onChange={setRound} />
      <Stats items={[{ label: "Lo más que se separa", value: format(off), className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={round === 0 ? 0 : off > 0.06 ? 1 : 2}
        steps={[
          { title: "Buscamos algo que crece tanto como lo que ya hay", note: "Como el dinero a interés continuo. Empezamos con cualquier curva, aunque sea un disparate." },
          { title: "Cada vuelta se parece más", note: "De la curva que hay se calcula cuánto crecería, y con eso se dibuja la siguiente. Mejora desde el centro hacia fuera." },
          { title: "✓ Se queda quieta en la solución", note: "La curva que no cambia al darle otra vuelta es la que cumple la ecuación. Con el otro comienzo se llega a la misma." },
        ]}
      />
    </AnimationFrame>
  )
}
