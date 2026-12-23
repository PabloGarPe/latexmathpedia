"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { arrivals, labelSteps, LOOP, NEGATIVE, waveAt, WAVES, type LabelStep, type WaveId } from "@/lib/animations/networks"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { BLUE, Head, LabelTable, NetPlot, partOf, QUIET, signed, Track, trackOf, Vertex, Weight } from "./mor-net"
import { Choices, Plot, Readout, Slider, TimeControl, useAnimation, useClock } from "./plot"

const DONE = "fill-blue-500/25 stroke-blue-600 dark:stroke-blue-400"
const SEEN = "fill-orange-500/15 stroke-orange-500"
const FAR = "fill-muted stroke-foreground/35"

// Lo que se cuenta cada vez que la ola alcanza un vértice, en el orden en que lo hace.
const arrivalNotes = (id: WaveId) => {
  const network = WAVES[id]
  const { d, from } = arrivals(network)
  const { names, links } = network
  return d
    .map((_, v) => v)
    .sort((a, b) => d[a] - d[b])
    .map((v, k, order) => {
      const parent = from[v]
      if (parent === null) return { title: `La ola sale del vértice ${names[v]}`, note: "Avanza igual de rápido por todos los arcos: el que vale 8 tarda 8 en recorrerse." }
      const others = links.filter((link) => link.to === v && link.from !== parent && d[link.from] < d[v]).map((link) => `Por ${names[link.from]} habría tardado ${d[link.from] + link.weight}.`)
      const step = links.find((link) => link.from === parent && link.to === v)?.weight ?? 0
      return { title: `Valor ${d[v]}: la ola llega al vértice ${names[v]}`, note: `Viene de ${names[parent]}: ${d[parent]} + ${step} = ${d[v]}. ${others.join(" ")}${k === order.length - 1 ? " Ya están todos." : ""}` }
    })
}
const WAVE_NOTES = { mapa: arrivalNotes("mapa"), apuntes: arrivalNotes("apuntes") }
const WAVE_NAMES: { value: WaveId; text: string }[] = [{ value: "mapa", text: "Una red pequeña" }, { value: "apuntes", text: "La de los apuntes" }]
// El agua sale de la raíz y recorre los arcos a la misma velocidad: llega a cada vértice por su camino de menor valor.
export function ShortestWave() {
  const [id, setId] = useState<WaveId>("mapa")
  const network = WAVES[id]
  const end = Math.max(...arrivals(network).d)
  const clock = useClock(end, 8)
  const wave = waveAt(network, clock.t)
  const count = wave.closed.filter(Boolean).length
  return (
    <AnimationFrame title="Una ola por la red">
      <Choices<WaveId> label="Red" options={WAVE_NAMES} value={id} onChange={(value) => { setId(value); clock.set(0) }} />
      <NetPlot label={`La ola ha llegado a ${count} de ${network.names.length} vértices`}>
        {(scale) => (
          <>
            {network.links.map((link, i) => {
              const points = trackOf(scale, network, i)
              const used = wave.closed[link.to] && wave.from[link.to] === link.from
              const wet = wave.filled[i]
              return (
                <g key={i}>
                  <Track points={points} className="stroke-foreground/25" />
                  <Head points={points} className={used ? "fill-blue-600 dark:fill-blue-400" : "fill-muted-foreground"} />
                  {wet > 0 && <path d={partOf(points, wet).map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("")} fill="none" strokeWidth={used ? 6 : 5} strokeLinecap="round" className={used ? BLUE : wave.closed[link.to] ? "stroke-blue-500/30" : "stroke-orange-500"} />}
                  <Weight points={points} text={String(link.weight)} />
                </g>
              )
            })}
            {network.at.map((at, v) => <Vertex key={v} scale={scale} at={at} text={network.names[v]} className={wave.closed[v] ? DONE : wave.d[v] < Infinity ? SEEN : FAR} />)}
          </>
        )}
      </NetPlot>
      <LabelTable names={network.names} labels={wave} tone={(v) => (wave.closed[v] ? "text-blue-700 dark:text-blue-400" : wave.d[v] < Infinity ? "text-orange-700 dark:text-orange-400" : "text-muted-foreground")} />
      <TimeControl clock={clock} label={(t) => `La ola ha recorrido: ${t}`} play="Soltar la ola" />
      <StepNotes index={(id === "mapa" ? 0 : WAVE_NOTES.mapa.length) + count - 1} steps={[...WAVE_NOTES.mapa, ...WAVE_NOTES.apuntes]} />
    </AnimationFrame>
  )
}

type Method = "dijkstra" | "ford"
const RUNS = { dijkstra: labelSteps(NEGATIVE, false), ford: labelSteps(NEGATIVE, true) }
const METHODS: { value: Method; text: string }[] = [{ value: "dijkstra", text: "Dijkstra" }, { value: "ford", text: "Ford-Moore-Bellman" }]
const runNotes = (method: Method) =>
  RUNS[method].map((step, k, steps) => {
    const { names, links } = NEGATIVE
    if (step.chosen === null) return { title: "Empieza en 1", note: "En la tabla está lo que valen los arcos que salen de 1. Todavía puede bajar." }
    const v = step.chosen
    const before = steps[k - 1]
    const sum = (to: number) => `${step.d[v]} ${signed(links.find((link) => link.from === v && link.to === to)?.weight ?? 0).replace(/^(\d)/, "+$1").replace(/^(.)/, "$1 ")}`
    const parts = step.improved.map((to) => `d(${names[to]}) baja a ${sum(to)} = ${step.d[to]}.${before.closed[to] ? ` El ${names[to]} ya había salido, así que vuelve a entrar.` : ""}`)
    if (step.ignored !== null) parts.push(`Se llega a ${names[step.ignored]} con ${sum(step.ignored)} = 1, mejor que 2. Pero ${names[step.ignored]} ya está cerrado y no se toca.`)
    if (!parts.length) parts.push("No mejora a nadie.")
    if (k === steps.length - 1) parts.push(method === "dijkstra" ? "Acaba diciendo que d(2) = 2, y hay un camino que vale 1." : "Acaba con d(2) = 1, que es lo correcto.")
    return { title: `Sale el ${names[v]}, que es el menor: d = ${signed(step.d[v])}`, note: parts.join(" ") }
  })
const RUN_NOTES = [...runNotes("dijkstra"), ...runNotes("ford")]
// La misma red, con un arco que vale −4, por los dos algoritmos.
export function NegativeArc() {
  const [method, setMethod] = useState<Method>("dijkstra")
  const [k, setK] = useState(0)
  const steps = RUNS[method]
  const step: LabelStep = steps[k]
  const { names, links, at } = NEGATIVE
  const last = k === steps.length - 1
  const wrong = (v: number) => method === "dijkstra" && v === 1 && (step.ignored !== null || last)
  return (
    <AnimationFrame title="Un arco que descuenta 4">
      <Choices<Method> label="Algoritmo" options={METHODS} value={method} onChange={(value) => { setMethod(value); setK(0) }} />
      <NetPlot label={`${method === "dijkstra" ? "Dijkstra" : "Ford-Moore-Bellman"}, paso ${k}`}>
        {(scale) => (
          <>
            {links.map((link, i) => {
              const points = trackOf(scale, NEGATIVE, i)
              const ignored = step.ignored === link.to && step.chosen === link.from
              const improved = step.chosen === link.from && step.improved.includes(link.to)
              const used = step.from[link.to] === link.from
              return (
                <g key={i}>
                  <Track points={points} width={ignored || improved || used ? 5 : 2.5} className={ignored ? "stroke-red-500" : improved ? "stroke-orange-500" : used ? "stroke-blue-500/60" : QUIET} />
                  <Head points={points} wide={ignored || improved || used ? 6 : 5} className={ignored ? "fill-red-500" : improved ? "fill-orange-500" : used ? "fill-blue-600 dark:fill-blue-400" : "fill-muted-foreground"} />
                  <Weight points={points} text={signed(link.weight)} className={link.weight < 0 ? "fill-red-700 dark:fill-red-400" : undefined} />
                </g>
              )
            })}
            {at.map((place, v) => <Vertex key={v} scale={scale} at={place} text={names[v]} className={wrong(v) ? "fill-red-500/25 stroke-red-500" : step.chosen === v ? "fill-orange-500/50 stroke-orange-500" : step.closed[v] ? DONE : FAR} />)}
          </>
        )}
      </NetPlot>
      <LabelTable names={names} labels={step} tone={(v) => (wrong(v) ? "text-red-700 dark:text-red-400" : step.improved.includes(v) ? "text-orange-700 dark:text-orange-400" : step.closed[v] ? "text-blue-700 dark:text-blue-400" : "")} />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={last} onClick={() => setK(k + 1)}>Siguiente</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={k === 0} onClick={() => setK(k - 1)}>Anterior</Button>
        <span className="text-sm tabular-nums text-muted-foreground">Paso {k} de {steps.length - 1}</span>
      </div>
      <StepNotes index={(method === "dijkstra" ? 0 : RUNS.dijkstra.length) + k} steps={RUN_NOTES} />
    </AnimationFrame>
  )
}

const MOST = 8
// Un camino con un circuito: cada vuelta suma siempre lo mismo.
export function MoneyLoop() {
  const [back, setBack] = useState(-5)
  const [laps, setLaps] = useState(0)
  const [move, setMove] = useState(0)
  const { run, stop, running } = useAnimation()
  const network = LOOP.net(back)
  const lap = LOOP.lap(back)
  const worth = (count: number) => LOOP.straight + count * lap
  const sign = lap < 0 ? "bad" : lap > 0 ? "exact" : "ok"
  const go = () =>
    run(1100, (progress) => {
      setMove(progress < 1 ? progress : 0)
      if (progress === 1) setLaps((count) => Math.min(count + 1, MOST))
    })
  return (
    <AnimationFrame title="Dar vueltas antes de llegar">
      <NetPlot ratio={0.42} min={190} max={270} label={`Camino de r a s con ${laps} vueltas: vale ${worth(laps)}`}>
        {(scale) => {
          const tracks = network.links.map((_, i) => trackOf(scale, network, i))
          const ring = [1, 2, 3].flatMap((i) => tracks[i])
          const [x, y] = ring[Math.min(Math.floor(move * ring.length), ring.length - 1)]
          return (
            <>
              {network.links.map((link, i) => {
                const loop = i > 0 && i < 4
                return (
                  <g key={i}>
                    <Track points={tracks[i]} width={4} className={loop ? (lap < 0 ? "stroke-red-500" : "stroke-orange-500") : BLUE} />
                    <Head points={tracks[i]} wide={6} className={loop ? (lap < 0 ? "fill-red-500" : "fill-orange-500") : "fill-blue-600 dark:fill-blue-400"} />
                    <Weight points={tracks[i]} text={signed(link.weight)} />
                  </g>
                )
              })}
              {network.at.map((at, v) => <Vertex key={v} scale={scale} at={at} text={network.names[v]} className={DONE} />)}
              {running && <circle cx={x} cy={y} r={8} strokeWidth={2} className="fill-orange-500 stroke-background" />}
            </>
          )
        }}
      </NetPlot>
      <Plot x={[-0.7, MOST + 0.5]} y={[-23, 35]} axes={false} ratio={0.24} min={130} max={170} label={`Valor del camino con 0 a ${laps} vueltas`}>
        {(scale) => (
          <>
            <line x1={0} x2={scale.width} y1={scale.py(LOOP.straight)} y2={scale.py(LOOP.straight)} strokeDasharray="4 5" className="stroke-foreground/30" />
            {Array.from({ length: laps + 1 }, (_, count) => (
              <g key={count}>
                {count > 0 && <line x1={scale.px(count - 1)} y1={scale.py(worth(count - 1))} x2={scale.px(count)} y2={scale.py(worth(count))} strokeWidth={2} className={lap < 0 ? "stroke-red-500" : "stroke-orange-500"} />}
                <circle cx={scale.px(count)} cy={scale.py(worth(count))} r={5} className={count ? (lap < 0 ? "fill-red-500" : "fill-orange-500") : "fill-blue-600 dark:fill-blue-400"} />
                <text x={scale.px(count)} y={scale.py(worth(count)) - 10} textAnchor="middle" fontSize={12} className="fill-foreground tabular-nums">{signed(worth(count))}</text>
              </g>
            ))}
          </>
        )}
      </Plot>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={running || laps === MOST} onClick={go}>Dar una vuelta</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={!laps && !running} onClick={() => { stop(); setMove(0); setLaps(0) }}>Sin vueltas</Button>
      </div>
      <Slider label={`Valor del arco c → a: ${signed(back)}`} value={back} range={[-6, 0]} step={1} onChange={setBack} />
      <Readout items={[{ label: "Cada vuelta suma:", value: signed(lap), tone: sign }, { label: "Vueltas:", value: laps }, { label: "Hasta s:", value: signed(worth(laps)), tone: "moving" }]} />
      <StepNotes
        index={lap < 0 ? 0 : lap === 0 ? 1 : 2}
        steps={[
          { title: "El circuito vale menos que cero", note: "Cada vuelta abarata el camino. Con otra más siempre sale mejor, así que el menor no existe." },
          { title: "El circuito vale cero", note: "Dar vueltas ni suma ni resta. Hay un menor, aunque lo consigan muchos caminos a la vez." },
          { title: "El circuito vale más que cero", note: "Dar una vuelta solo encarece. El mejor camino no repite vértices." },
        ]}
      />
    </AnimationFrame>
  )
}
