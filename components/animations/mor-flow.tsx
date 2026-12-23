"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { cutOf, DETOUR, detourFlow, flowValue, hop, hopsOf, longestAugmenting, PIPES, push, reachable, slackOf, type Net, type PipesId } from "@/lib/animations/networks"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Head, NetPlot, Track, trackOf, Vertex, Weight } from "./mor-net"
import { Choices, format, Readout, Slider, type Scale } from "./plot"

const PLAIN = "fill-muted stroke-foreground/45"
const INSIDE = "fill-blue-500/30 stroke-blue-600 dark:stroke-blue-400"
const nice = (value: number) => (Number.isInteger(value) ? String(value) : format(value, 1)).replace("-", "−")

type Mark = "path" | "back" | "cut" | "return" | "bad"
const MARKS: Record<Mark, { stroke: string; fill: string; text: string }> = {
  path: { stroke: "stroke-orange-500/45", fill: "fill-orange-500", text: "fill-orange-700 dark:fill-orange-400" },
  back: { stroke: "stroke-violet-500/50", fill: "fill-violet-500", text: "fill-violet-700 dark:fill-violet-400" },
  cut: { stroke: "stroke-emerald-500/60", fill: "fill-emerald-500", text: "fill-emerald-700 dark:fill-emerald-400" },
  return: { stroke: "stroke-foreground/25", fill: "fill-violet-500", text: "fill-violet-700 dark:fill-violet-400" },
  bad: { stroke: "stroke-red-500/60", fill: "fill-red-500", text: "fill-red-700 dark:fill-red-400" },
}
// Los arcos como tuberías: el ancho es la capacidad y el agua de dentro, el flujo. Los números, «flujo | capacidad».
function Pipes({ scale, network, flow, marks = {} }: { scale: Scale; network: Net; flow: number[]; marks?: Record<number, Mark> }) {
  const unit = 16 / Math.max(...network.links.map(({ weight }) => weight))
  return network.links.map((link, i) => {
    const points = trackOf(scale, network, i)
    const wide = Math.max(link.weight * unit, 3.5)
    const water = flow[i] > 0 ? Math.max(flow[i] * unit, 2.5) : 0
    const mark = marks[i] && MARKS[marks[i]]
    return (
      <g key={i}>
        {mark && <Track points={points} width={wide + 9} className={mark.stroke} />}
        <Track points={points} width={wide + 2} className="stroke-muted-foreground/60" />
        <Track points={points} width={wide} className="stroke-background" />
        <Track points={points} width={water} className="stroke-blue-500" />
        {water > 0 && <Track points={points} width={Math.min(water, 3)} dash="7 11" className="stroke-white/70 motion-safe:animate-[water_0.9s_linear_infinite]" />}
        <Head points={points} wide={Math.max(wide / 2 + 2, 5)} className={mark ? mark.fill : "fill-muted-foreground"} />
        <Weight points={points} aside={wide / 2 + 12} text={`${nice(flow[i])} | ${link.weight}`} className={mark?.text} />
      </g>
    )
  })
}

const LIMIT = 2
// F → 1 ← 2 → S: por el arco que va al revés pasa menos agua, y a S llega más.
export function SendBack() {
  const [delta, setDelta] = useState(0)
  const flow = detourFlow(delta).map((value) => Math.round(value * 10) / 10)
  const over = delta > LIMIT
  return (
    <AnimationFrame title="Mandar más por un tubo que va al revés">
      <NetPlot ratio={0.44} min={215} max={300} label={`Llegan ${nice(flow[3] + flow[4])} unidades a S`}>
        {(scale) => (
          <>
            <Pipes scale={scale} network={DETOUR.net} flow={flow} marks={{ 0: "path", 2: over ? "bad" : "back", 4: "path" }} />
            {DETOUR.net.at.map((at, v) => <Vertex key={v} scale={scale} at={at} text={DETOUR.net.names[v]} className={v === 0 || v === 3 ? INSIDE : PLAIN} />)}
          </>
        )}
      </NetPlot>
      <Slider label={`Agua de más por F → 1: ${format(delta, 1)}`} value={delta} range={[0, 3]} step={0.1} onChange={setDelta} />
      <Readout items={[{ label: "Entra en 1:", value: `${format(flow[0], 1)} ${over ? "−" : "+"} ${format(Math.abs(flow[2]), 1)} = 4` }, { label: "Llega a S:", value: over ? "—" : format(7 + delta, 1), tone: over ? "bad" : "moving" }]} />
      <StepNotes
        index={over ? 3 : delta === LIMIT ? 2 : delta > 0 ? 1 : 0}
        steps={[
          { title: "El tubo de F a 2 va lleno: parece que no cabe más", note: "De F a 1 sí queda sitio, pero de 1 a S también va lleno. ¿Por dónde metes más agua?" },
          { title: "El 1 recibe más de F y le pide menos al 2", note: "Al 1 le siguen entrando 4. Lo que el 2 ya no manda hacia arriba se va directo a S." },
          { title: "Ya no queda nada que devolver", note: "El tubo de 2 a 1 está vacío y a S llegan 9. Es la holgura del cuasicamino: 2." },
          { title: "No se puede devolver más de lo que pasaba", note: "El tubo de 2 a 1 llevaría agua negativa. Por eso la holgura de un arco negativo es su flujo." },
        ]}
      />
    </AnimationFrame>
  )
}

const PIPE_NAMES: { value: PipesId; text: string }[] = [{ value: "apuntes", text: "La de los apuntes" }, { value: "mil", text: "Tubos de 1000" }]
const empty = (id: PipesId) => PIPES[id].links.map(() => 0)
// Se marca un cuasicamino vértice a vértice y se manda por él todo lo que quepa.
export function PipeGame() {
  const [id, setId] = useState<PipesId>("apuntes")
  const [flow, setFlow] = useState(empty("apuntes"))
  const [path, setPath] = useState([0])
  const [sends, setSends] = useState(0)
  const [blocked, setBlocked] = useState<"full" | "dry" | "none" | null>(null)
  const network: Net = PIPES[id]
  const { names } = network
  const sink = names.length - 1
  const hops = hopsOf(network, flow, path)
  const arrived = path[path.length - 1] === sink
  const reach = reachable(network, flow)
  const full = !reach[sink]
  const cut = cutOf(network, flow, reach)
  const start = (next: PipesId) => {
    setId(next)
    setFlow(empty(next))
    setPath([0])
    setSends(0)
    setBlocked(null)
  }
  const press = (v: number) => {
    setBlocked(null)
    const seen = path.indexOf(v)
    if (seen >= 0) return setPath(path.slice(0, Math.max(seen === path.length - 1 ? seen : seen + 1, 1)))
    if (arrived) return
    const next = hop(network, flow, path[path.length - 1], v)
    if (!next) setBlocked("none")
    else if (!next.slack) setBlocked(next.forward ? "full" : "dry")
    else setPath([...path, v])
  }
  const send = () => {
    setFlow(push(flow, hops))
    setSends(sends + 1)
    setPath([0])
  }
  const marks: Record<number, Mark> = full ? Object.fromEntries(cut.out.map((i) => [i, "cut"])) : Object.fromEntries(hops.map(({ link, forward }) => [link, forward ? "path" : "back"]))
  return (
    <AnimationFrame title="Llena la red">
      <Choices<PipesId> label="Red" options={PIPE_NAMES} value={id} onChange={start} />
      <NetPlot ratio={0.5} min={235} max={330} label={`Flujo de valor ${flowValue(network, flow)}`}>
        {(scale) => (
          <>
            <Pipes scale={scale} network={network} flow={flow} marks={marks} />
            {network.at.map((at, v) => (
              <Vertex key={v} scale={scale} at={at} text={names[v]} label={`Vértice ${names[v]}${path.includes(v) ? ", en el camino" : ""}`} className={full ? (reach[v] ? INSIDE : PLAIN) : path.includes(v) ? "fill-orange-500/40 stroke-orange-500" : PLAIN} onPress={() => !full && press(v)} />
            ))}
          </>
        )}
      </NetPlot>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={!arrived} onClick={send}>Enviar</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={full || arrived} onClick={() => { setBlocked(null); setPath(longestAugmenting(network, flow) ?? [0]) }}>Busca uno por mí</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={!sends && path.length === 1} onClick={() => start(id)}>Vaciar</Button>
      </div>
      <Readout items={[{ label: "Flujo:", value: flowValue(network, flow), tone: full ? "ok" : "exact" }, { label: "Envíos:", value: sends }, { label: "Holgura:", value: hops.length ? slackOf(hops) : "—", tone: "moving" }]} />
      <StepNotes
        index={full ? 7 : blocked === "full" ? 3 : blocked === "dry" ? 4 : blocked === "none" ? 5 : arrived ? (hops.some(({ forward }) => !forward) ? 6 : 2) : path.length > 1 ? 1 : 0}
        steps={[
          { title: "Traza un camino de F a S", note: "Toca un vértice unido a F y ve siguiendo. También vale ir contra la flecha de un tubo con agua." },
          { title: "Sigue hasta S", note: "Toca el siguiente vértice. Si te equivocas, toca uno anterior para volver a él." },
          { title: "Has llegado: pulsa «Enviar»", note: "Se manda la holgura: lo que cabe por el tubo más justo del camino." },
          { title: "Por ahí no: ese tubo está saturado", note: "Ya lleva todo lo que cabe. Prueba por otro lado." },
          { title: "Por ahí no: vas contra la flecha y no lleva agua", note: "En sentido contrario solo se puede devolver, y no hay nada que devolver." },
          { title: "Esos dos vértices no están unidos", note: "Toca uno que tenga un tubo con el último que has marcado." },
          { title: "Has llegado devolviendo agua: pulsa «Enviar»", note: "Por el tubo morado pasará menos, y esa agua se va por el sitio nuevo." },
          { title: "Ya no hay camino: es el flujo máximo", note: "En azul, hasta donde se llega desde F. Los tubos verdes son la única salida y van todos llenos." },
        ]}
      />
    </AnimationFrame>
  )
}

const FULL_FLOW = [2, 1, 2, 1, 1, 1]
const CUTS = 8
// Se elige qué vértices quedan del lado de F y se mira cuánto cabe por los arcos que salen de ahí.
export function CutFinder() {
  const network: Net = PIPES.apuntes
  const [inside, setInside] = useState([true, false, false, false, false])
  const [tried, setTried] = useState<string[]>(["true,false,false,false,false"])
  const { out, back, capacity, net } = cutOf(network, FULL_FLOW, inside)
  const least = capacity === net
  const toggle = (v: number) => {
    const next = inside.map((on, i) => (i === v ? !on : on))
    setInside(next)
    if (!tried.includes(String(next))) setTried([...tried, String(next)])
  }
  const sum = (list: number[]) => list.reduce((total, i) => total + FULL_FLOW[i], 0)
  return (
    <AnimationFrame title="Separar F de S por el sitio más estrecho">
      <NetPlot ratio={0.5} min={235} max={330} label={`Corte de capacidad ${capacity}`}>
        {(scale) => (
          <>
            {network.at.map(([x, y], v) => inside[v] && <circle key={v} cx={scale.px(x)} cy={scale.py(y)} r={34} className="fill-blue-500/15" />)}
            <Pipes scale={scale} network={network} flow={FULL_FLOW} marks={{ ...Object.fromEntries(out.map((i) => [i, least ? "cut" : "path"])), ...Object.fromEntries(back.map((i) => [i, "back"])) }} />
            {network.at.map((at, v) => (
              <Vertex key={v} scale={scale} at={at} text={network.names[v]} label={`${network.names[v]}, ${inside[v] ? "del lado de F" : "del lado de S"}`} className={inside[v] ? INSIDE : PLAIN} onPress={v === 0 || v === network.names.length - 1 ? undefined : () => toggle(v)} />
            ))}
          </>
        )}
      </NetPlot>
      <Readout items={[{ label: "Cabe:", value: capacity, tone: least ? "ok" : "moving" }, { label: "Pasa:", value: `${sum(out)} − ${sum(back)} = ${net}`, tone: "exact" }, { label: "Probados:", value: `${tried.length} de ${CUTS}` }]} />
      <StepNotes
        index={least ? 2 : back.length ? 1 : 0}
        steps={[
          { title: "Toca 1, 2 y 3 para pasarlos de lado", note: "Los tubos naranjas salen de la zona azul. Por ellos cabe de sobra: todavía no es el cuello de botella." },
          { title: "Hay agua que vuelve a la zona azul", note: "El tubo morado entra, así que se resta. La cuenta de lo que pasa da siempre 3." },
          { title: "Aquí está el cuello de botella", note: "Cabe justo lo que pasa. Ningún flujo puede ser mayor que 3, porque todo tiene que cruzar por aquí." },
        ]}
      />
    </AnimationFrame>
  )
}
