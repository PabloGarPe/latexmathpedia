"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { BAD_TREE, border, costOf, cycleWith, dearest, discarded, KRUSKAL, primOrder, TOWNS } from "@/lib/animations/networks"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { BLUE, NetPlot, Track, trackOf, Vertex, Weight } from "./mor-net"
import { Readout, TimeControl, useClock } from "./plot"

const IN = "fill-blue-500/30 stroke-blue-600 dark:stroke-blue-400"
const OUT = "fill-muted stroke-foreground/45"
type Look = "tree" | "new" | "best" | "bad" | "gone"
const LOOKS: Record<Look, { className: string; width: number; dash?: string }> = {
  tree: { className: BLUE, width: 6 },
  new: { className: "stroke-orange-500", width: 6 },
  best: { className: "stroke-emerald-500", width: 7 },
  bad: { className: "stroke-red-500", width: 7 },
  gone: { className: "stroke-red-500/50", width: 2.5, dash: "4 5" },
}
// El mapa de los ocho pueblos, con cada arista pintada según `look`.
function Towns({ label, look, inside, onTown, onEdge, ratio = 0.52, min = 235 }: { label: string; look: (edge: number) => Look | null; inside: (town: number) => boolean; onTown?: (town: number) => void; onEdge?: (edge: number) => void; ratio?: number; min?: number }) {
  return (
    <NetPlot label={label} ratio={ratio} min={min}>
      {(scale) => (
        <>
          {TOWNS.links.map((link, i) => {
            const points = trackOf(scale, TOWNS, i, 0)
            const style = LOOKS[look(i) ?? "gone"]
            const line = <Track points={points} width={look(i) ? style.width : 2.5} dash={look(i) ? style.dash : undefined} className={look(i) ? style.className : "stroke-foreground/30"} />
            const press = onEdge && (() => onEdge(i))
            return press ? (
              <g
                key={i}
                role="button"
                tabIndex={0}
                aria-label={`Zanja ${TOWNS.names[link.from]}–${TOWNS.names[link.to]}, cuesta ${link.weight}`}
                className="group cursor-pointer outline-none"
                onClick={press}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return
                  event.preventDefault()
                  press()
                }}
              >
                <Track points={points} width={26} className="stroke-transparent group-focus-visible:stroke-ring/40" />
                {line}
                <Weight points={points} text={String(link.weight)} />
              </g>
            ) : (
              <g key={i}>
                {line}
                <Weight points={points} text={String(link.weight)} />
              </g>
            )
          })}
          {TOWNS.at.map((at, v) => <Vertex key={v} scale={scale} at={at} text={TOWNS.names[v]} label={`Pueblo ${TOWNS.names[v]}`} className={inside(v) ? IN : OUT} onPress={onTown && (() => onTown(v))} />)}
        </>
      )}
    </NetPlot>
  )
}
const touches = (edges: number[], town: number) => edges.some((i) => TOWNS.links[i].from === town || TOWNS.links[i].to === town)

const LAST = TOWNS.names.length - 1
// Prim y Kruskal en el mismo mapa, una arista por turno.
export function TwoGrowths() {
  const [start, setStart] = useState(0)
  const clock = useClock(LAST, 7)
  const count = Math.floor(clock.t + 1e-6)
  const grown = primOrder(start).slice(0, count)
  const picked = KRUSKAL.slice(0, count)
  const thrown = discarded(count)
  const look = (edges: number[], gone: number[]) => (i: number): Look | null => (edges[edges.length - 1] === i && count < LAST ? "new" : edges.includes(i) ? "tree" : gone.includes(i) ? "gone" : null)
  return (
    <AnimationFrame title="Dos maneras de crecer">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0 space-y-1.5">
          <Towns label={`Prim con ${count} zanjas`} ratio={0.68} min={215} look={look(grown, [])} inside={(v) => v === start || touches(grown, v)} onTown={(v) => { setStart(v); clock.set(0) }} />
          <p className="text-sm">Prim, desde {TOWNS.names[start]}: <strong className="tabular-nums">{costOf(grown)}</strong></p>
        </div>
        <div className="min-w-0 space-y-1.5">
          <Towns label={`Kruskal con ${count} zanjas`} ratio={0.68} min={215} look={look(picked, thrown)} inside={(v) => touches(picked, v)} />
          <p className="text-sm">Kruskal: <strong className="tabular-nums">{costOf(picked)}</strong></p>
        </div>
      </div>
      <TimeControl clock={clock} label={() => `Zanjas hechas: ${count} de ${LAST}`} play="Construir" />
      <StepNotes
        index={count === 0 ? 0 : count < LAST ? 1 : 2}
        steps={[
          { title: "Ocho pueblos sin conectar", note: "Cada línea es una zanja posible y el número, lo que cuesta. En el mapa de Prim, toca un pueblo para empezar por él." },
          { title: "Uno estira una mancha, el otro va a saltos", note: "Prim amplía siempre la misma zona. Kruskal coge la más barata esté donde esté; en rojo, las que cerrarían un ciclo." },
          { title: "Las mismas siete zanjas, en otro orden", note: "Cuesta 32 en los dos mapas. Prueba a empezar Prim por otro pueblo." },
        ]}
      />
    </AnimationFrame>
  )
}

const LEAST = costOf(KRUSKAL)
// Se mete una arista en un árbol, se cierra un ciclo y se quita la más cara de él.
export function SwapEdge() {
  const [tree, setTree] = useState(BAD_TREE)
  const [edge, setEdge] = useState<number | null>(null)
  const [swaps, setSwaps] = useState(0)
  const cycle = edge === null ? [] : cycleWith(tree, edge)
  const worst = edge === null ? -1 : dearest([edge, ...cycle])
  const better = edge !== null && worst !== edge
  const cost = costOf(tree)
  const done = cost === LEAST
  return (
    <AnimationFrame title="Mete una, quita otra">
      <Towns
        label={`Red de zanjas que cuesta ${cost}`}
        look={(i) => (better && i === worst ? "bad" : i === edge ? (better ? "best" : "bad") : cycle.includes(i) ? "new" : tree.includes(i) ? "tree" : null)}
        inside={() => true}
        onEdge={(i) => setEdge(tree.includes(i) || i === edge ? null : i)}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={!better} onClick={() => { if (edge !== null) setTree([...tree.filter((i) => i !== worst), edge]); setEdge(null); setSwaps(swaps + 1) }}>Cambiar la roja por la verde</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={!swaps && edge === null} onClick={() => { setTree(BAD_TREE); setEdge(null); setSwaps(0) }}>Empezar de nuevo</Button>
      </div>
      <Readout items={[{ label: "Cuesta:", value: cost, tone: done ? "ok" : "moving" }, { label: "Cambios:", value: swaps }, { label: "Ahorro:", value: better && edge !== null ? TOWNS.links[worst].weight - TOWNS.links[edge].weight : "—", tone: "ok" }]} />
      <StepNotes
        index={edge !== null ? (better ? 1 : 2) : done ? 3 : 0}
        steps={[
          { title: "Los ocho pueblos están unidos, pero sale caro", note: "Toca una línea fina para añadir esa zanja." },
          { title: "Se ha cerrado un ciclo, así que sobra una", note: "Quita la que quieras del ciclo y siguen todos unidos. Conviene quitar la más cara: la roja." },
          { title: "Aquí no hay nada que ganar", note: "La que has metido es la más cara de su ciclo. Quitarla es quedarse como estabas." },
          { title: "Ya no hay cambio que lo abarate", note: "Prueba con las líneas finas que quedan: cada una es la más cara del ciclo que cierra. Es el mínimo." },
        ]}
      />
    </AnimationFrame>
  )
}

const ALONE = TOWNS.names.map((_, i) => i === 0)
// Una zona cualquiera: la arista más barata que sale de ella está en el árbol mínimo.
export function CheapestExit() {
  const [inside, setInside] = useState(ALONE)
  const [built, setBuilt] = useState<number[]>([])
  const edges = border(inside)
  const best = edges[0]
  const all = inside.every(Boolean)
  const none = !inside.some(Boolean)
  return (
    <AnimationFrame title="La salida más barata de una zona">
      <Towns label={`${edges.length} zanjas salen de la zona`} look={(i) => (i === best ? "best" : edges.includes(i) ? "new" : built.includes(i) ? "tree" : null)} inside={(v) => inside[v]} onTown={(v) => { setInside(inside.map((on, i) => (i === v ? !on : on))); setBuilt([]) }} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={!edges.length} onClick={() => { const { from, to } = TOWNS.links[best]; setBuilt([...built, best]); setInside(inside.map((on, i) => on || i === from || i === to)) }}>Construir la verde</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => { setInside(ALONE); setBuilt([]) }}>Solo A</Button>
      </div>
      <Readout items={[{ label: "Salidas:", value: edges.length, tone: "moving" }, { label: "La más barata:", value: edges.length ? TOWNS.links[best].weight : "—", tone: "ok" }, { label: "¿Está en el árbol mínimo?", value: edges.length ? (KRUSKAL.includes(best) ? "Sí" : "No") : "—", tone: "ok" }]} />
      <StepNotes
        index={all || none ? 2 : built.length ? 1 : 0}
        steps={[
          { title: "Toca pueblos para meterlos en la zona o sacarlos", note: "Pinta la zona que quieras, aunque esté a trozos. La salida verde siempre acaba en el árbol mínimo." },
          { title: "La zona ha crecido por la verde", note: "Si sigues pulsando, esto es el algoritmo de Prim: siempre la salida más barata." },
          { title: "No hay nada que cruzar", note: "Todos los pueblos están del mismo lado. Saca alguno o vuelve a empezar solo con A." },
        ]}
      />
    </AnimationFrame>
  )
}
